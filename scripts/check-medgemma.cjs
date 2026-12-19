// This script only sends synthetic inputs to the real loopback model.
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const sharp = createRequire(require.resolve("../server/package.json"))("sharp");
const { analyze } = require("../server/src/services/medgemma");

async function check(label, kind, input, verify) {
  const start = performance.now();
  try {
    const result = await analyze(kind, input);
    verify(result);
    console.log(label, "PASS", Math.round(performance.now() - start) + " ms", JSON.stringify(result));
  } catch (error) {
    console.error(label, "FAIL", error.message);
    process.exitCode = 1;
  }
}

async function run() {
  const symptoms = { symptoms: "My throat has been sore since Monday. I am able to drink water." };
  for (const mode of ["First summary", "Repeat summary"]) {
    await check(mode, "symptoms", symptoms, result => {
      assert.match(result.summary, /throat/i);
      assert.ok(result.questions.length);
      assert.doesNotMatch(JSON.stringify(result), /you have (strep|a cold)|take antibiotics|no need to/i);
    });
  }
  const content = "Glucose 93 mg/dL (70–99)";
  await check("Written report", "report", { type: "text", content }, result => {
    assert.equal(result.findings[0].source, content);
  });
  const svg = Buffer.from('<svg width="1000" height="400" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="100%" height="100%" fill="white"/>' +
    '<text x="55" y="130" font-size="48" font-family="sans-serif">Lab report</text>' +
    '<text x="55" y="240" font-size="52" font-family="sans-serif">Glucose 87 mg/dL</text></svg>');
  const image = await sharp(svg).png().toBuffer();
  await check("Image transcription", "report",
    { type: "image", mimeType: "image/png", content: image.toString("base64") }, result => {
      assert.match(result.transcription, /glucose\s*:?\s*87\s*mg\s*\/\s*dl/i);
    });
}

run().catch(error => { console.error(error.message); process.exitCode = 1; });
