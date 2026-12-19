const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const sharp = require("sharp");
const { once } = require("node:events");
const { analyze } = require("../src/services/medgemma");
const realFetch = global.fetch;

afterEach(() => { global.fetch = realFetch; });

const notes = { symptoms: "Sore throat since Monday." };
const summary = { summary: notes.symptoms, missingDetails: ["Duration"], questions: ["What should I track?"] };
const report = { type: "text", content: "Test panel\n\nGlucose 93 mg/dL (70–99)" };
const reply = value => Response.json({
  choices: [{ finish_reason: "stop", message: { content: JSON.stringify(value) } }],
});

test("only contacts the fixed loopback endpoint with structured output and redirects refused", async () => {
  let request;
  global.fetch = async (url, options) => {
    request = { url, ...options };
    return reply(summary);
  };
  assert.deepEqual(await analyze("symptoms", notes), summary);
  assert.equal(request.url, "http://127.0.0.1:9379/v1/chat/completions");
  assert.equal(request.redirect, "error");
  assert.equal(request.headers.Authorization, undefined);
  const body = JSON.parse(request.body);
  assert.equal(body.model, "medgemma-2-e4b");
  assert.equal(body.response_format.type, "json_schema");
  assert.equal(body.messages[0].content.includes(notes.symptoms), false);
});

test("rejects invalid, oversized, or unsupported inputs before inference", async () => {
  let calls = 0;
  global.fetch = () => { calls++; };
  for (const body of [{}, { symptoms: " " }, { symptoms: "a".repeat(1601) }, { ...notes, patientId: 1 }]) {
    await assert.rejects(analyze("symptoms", body), { status: 400 });
  }
  for (const body of [{ type: "text", content: "a".repeat(2601) }, { type: "url", content: "file" },
    { type: "image", mimeType: "image/png", content: "YWJjZA==" },
    { type: "image", mimeType: "image/jpeg", content: "a".repeat(8 * 1024 * 1024 + 1) }]) {
    await assert.rejects(analyze("report", body), { status: 400 });
  }
  assert.equal(calls, 0);
});

test("copies the original line, units and range without trusting generated numbers", async () => {
  global.fetch = async () => reply({ findings: [{ line: 2, explanation: "Glucose is a sugar in the blood." }] });
  const result = await analyze("report", report);
  assert.equal(result.findings[0].source, "Glucose 93 mg/dL (70–99)");
  for (const finding of [{ line: 3, explanation: "Missing line." }, { line: 1, explanation: "Glucose is 123." }]) {
    global.fetch = async () => reply({ findings: [finding] });
    await assert.rejects(analyze("report", report), { status: 422 });
  }
});

test("requires a readable transcription and checks the real image format", async () => {
  const content = (await sharp({ create: { width: 160, height: 90, channels: 3, background: "white" } })
    .png().toBuffer()).toString("base64");
  const data = { type: "image", mimeType: "image/png", content };
  await assert.rejects(analyze("report", { ...data, mimeType: "image/jpeg" }), { status: 400 });
  let outgoing;
  global.fetch = async (_, options) => {
    outgoing = JSON.parse(options.body).messages[1].content[1].image_url.url;
    return reply({ text: "Test panel" });
  };
  assert.deepEqual(await analyze("report", data), { transcription: "Test panel" });
  assert.match(outgoing, /^data:image\/jpeg;base64,/);
  global.fetch = async () => reply({ text: "" });
  await assert.rejects(analyze("report", data), { status: 422 });
});

test("visual review sends an image and returns only supported observations", async () => {
  const content = (await sharp({ create: { width: 180, height: 120, channels: 3, background: "white" } })
    .jpeg().toBuffer()).toString("base64");
  const data = { type: "image", mode: "visual", mimeType: "image/jpeg", content };
  const review = { kind: "ECG tracing", features: ["Waveforms on a grid"], leadLabels: ["II"], limitations: [] };
  let sent;
  global.fetch = async (_, options) => {
    sent = JSON.parse(options.body);
    return reply({ ...review, leadLabels: ["II", "II"] });
  };
  assert.deepEqual(await analyze("report", data), { review });
  assert.equal(sent.messages[1].content[1].type, "image_url");
  global.fetch = async () => reply({ ...review, printedFindings: "100 Hz\n25 mm/s\n10 mm/mV" });
  assert.deepEqual(await analyze("report", data), { review });
  const transcription = "Interpretation: Abnormal ECG";
  global.fetch = async () => reply({ ...review, printedFindings: transcription });
  assert.deepEqual(await analyze("report", data), { review, transcription });
  for (const invalid of [{ ...review, diagnosis: "normal" }, { ...review, kind: "Unclear" }, { ...review, features: [] }]) {
    global.fetch = async () => reply(invalid);
    await assert.rejects(analyze("report", data), { status: 422 });
  }
  await assert.rejects(analyze("report", { ...data, mode: "unknown" }), { status: 400 });
});

test("rejects malformed, truncated and unsafe response shapes", async () => {
  for (const output of [reply({ ...summary, severity: "low" }), reply({ ...summary, summary: "Pain for 55 days" }),
    Response.json({ choices: [{ finish_reason: "length" }] }), new Response("invalid JSON")]) {
    global.fetch = async () => output;
    await assert.rejects(analyze("symptoms", notes), { status: 422 });
  }
});

test("limits concurrent requests and releases the lock after failure without retrying elsewhere", async () => {
  let finish;
  let calls = 0;
  global.fetch = () => new Promise(resolve => { calls++; finish = resolve; });
  const first = analyze("symptoms", notes);
  await assert.rejects(analyze("report", report), { status: 429 });
  finish(new Response("private model error", { status: 500 }));
  await assert.rejects(first, { status: 503 });
  assert.equal(calls, 1);
  global.fetch = async () => reply(summary);
  assert.deepEqual(await analyze("symptoms", notes), summary);
});

test("patient-only routes reject remote origins, missing credentials and bad JSON", async t => {
  process.env.SUPABASE_URL = "http://127.0.0.1:54321";
  process.env.SUPABASE_ANON_KEY = "test";
  process.env.MEDGEMMA_ENABLED = "true";
  const supabase = require("../src/lib/supabase");
  t.mock.method(supabase.auth, "getUser", async role => ({ data: { user: { user_metadata: { role } } } }));
  const app = express();
  app.use("/api/ai", require("../src/routes/ai.routes"));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const post = (role, body = JSON.stringify(notes), origin = "http://localhost:5173") =>
    realFetch("http://127.0.0.1:" + server.address().port + "/api/ai/symptom-check", {
      method: "POST", body, headers: { Origin: origin, "Content-Type": "application/json",
        ...(role && { Authorization: "Bearer " + role }) },
    });
  global.fetch = async () => reply(summary);
  assert.equal((await post()).status, 401);
  assert.equal((await post("DOCTOR")).status, 403);
  assert.equal((await post("PATIENT", undefined, "https://example.org")).status, 403);
  assert.equal((await post("PATIENT", undefined, "http://localhost:5174")).status, 200);
  assert.equal((await post("PATIENT", undefined, "http://127.0.0.1:5174")).status, 200);
  assert.equal((await post("PATIENT", undefined, "http://localhost:5175")).status, 403);
  const malformed = await post("PATIENT", "private invalid content");
  assert.equal(malformed.status, 400);
  assert.doesNotMatch(await malformed.text(), /private/);
  const ok = await post("PATIENT");
  assert.equal(ok.headers.get("cache-control"), "no-store");
  assert.deepEqual((await ok.json()).data, summary);
  process.env.MEDGEMMA_ENABLED = "false";
  assert.equal((await post("PATIENT")).status, 503);
});
