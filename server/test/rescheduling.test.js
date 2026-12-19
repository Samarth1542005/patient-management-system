const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const express = require("express");
const { changeSlots, markAvailableSuggestions } = require("../src/services/rescheduling");
const { suggestSlotsSchema, updateAppointmentSchema } = require("../src/validators/appointment.validator");
const { notifyByEmail } = require("../src/services/emailService");

const time = clock => new Date("2099-12-21T" + clock + ":00+05:30").toISOString();
const original = time("09:00");
const early = time("10:00");
const late = time("11:30");
const offer = { suggestedSlots: [late, early], doctorMessage: "Please choose one." };

function fixture() {
  const visit = {
    id: "visit", doctorId: "doctor", patientId: "patient", status: "PENDING",
    updatedAt: new Date(), date: new Date(original), reason: "Synthetic test",
    patient: { userId: "p", name: "Test", user: { email: "patient@example.org" } },
    doctor: { userId: "d", name: "Test" }, slotSuggestion: null,
  };
  const busy = [];
  const events = [];
  const db = {
    $transaction: async (work, options) => {
      assert.equal(options.isolationLevel, "ReadCommitted");
      return work(db);
    },
    $queryRaw: async (_, id) => {
      assert.equal(id, visit.doctorId);
      events.push("lock");
      return [{ id }];
    },
    appointment: {
      findUnique: async () => structuredClone(visit),
      findMany: async () => busy,
      findFirst: async ({ where }) => {
        events.push("check");
        return busy.find(a => where.OR.some(w => w.doctorId === a.doctorId &&
          a.date > w.date.gt && a.date < w.date.lt && w.status.in.includes(a.status)));
      },
      update: async ({ where, data }) => {
        assert.deepEqual(where, { id: visit.id, status: visit.status, updatedAt: visit.updatedAt });
        events.push("update");
        Object.assign(visit, data);
        return { id: visit.id, status: visit.status, date: visit.date };
      },
    },
    slotSuggestion: {
      upsert: async ({ create, update }) => {
        visit.slotSuggestion = visit.slotSuggestion ? { ...visit.slotSuggestion, ...update } : create;
        return visit.slotSuggestion;
      },
      delete: async ({ where }) => {
        assert.equal(where.appointmentId, visit.id);
        visit.slotSuggestion = null;
      },
    },
  };
  return { db, visit, busy, events };
}

test("a doctor can replace offers and the patient confirms the same appointment exactly once", async () => {
  const { db, visit, events } = fixture();
  const saved = await changeSlots(db, "visit", "d", offer);
  assert.equal(saved.notification.toEmail, "patient@example.org");
  assert.equal(visit.status, "RESCHEDULED");
  assert.deepEqual(visit.slotSuggestion.suggestedSlots, [early, late]);
  assert.deepEqual(events, ["lock", "check", "update"]);
  await changeSlots(db, "visit", "d", { suggestedSlots: [late] });
  assert.equal((await changeSlots(db, "visit", "p", { date: early })).status, 409);
  const result = await changeSlots(db, "visit", "p", { date: late });
  assert.equal(result.appointment.id, "visit");
  assert.equal(visit.status, "CONFIRMED");
  assert.equal(visit.date.toISOString(), late);
  assert.equal(visit.reason, "Synthetic test");
  assert.equal(visit.slotSuggestion, null);
  assert.equal((await changeSlots(db, "visit", "p", { date: late })).status, 409);
});

test("rejects wrong owners, duplicate, original, free-text, off-grid, past and cancelled requests", async () => {
  const { db, visit, events } = fixture();
  assert.equal((await changeSlots(db, "visit", "other", offer)).status, 403);
  assert.equal((await changeSlots(db, "visit", "other", { date: late })).status, 403);
  assert.equal(updateAppointmentSchema.safeParse({ status: "RESCHEDULED" }).success, false);
  for (const suggestedSlots of [[], ["Monday"], Array(7).fill(late), ["2099-12-21T11:30"]]) {
    assert.equal(suggestSlotsSchema.safeParse({ suggestedSlots }).success, false);
  }
  for (const suggestedSlots of [[original], [early, early], [time("09:15")], ["2000-01-01T05:30:00Z"]]) {
    assert.ok((await changeSlots(db, "visit", "d", { suggestedSlots })).status >= 400);
  }
  visit.status = "CANCELLED";
  assert.equal((await changeSlots(db, "visit", "d", offer)).status, 409);
  assert.equal((await changeSlots(db, "visit", "p", { date: late })).status, 409);
  assert.deepEqual(events, []);
});

test("conflicting offers and late collisions never claim the slot, including legacy off-grid visits", async () => {
  const { db, visit, busy, events } = fixture();
  busy.push({ doctorId: "doctor", status: "CONFIRMED", date: new Date(time("10:15")) });
  assert.equal((await changeSlots(db, "visit", "d", offer)).status, 409);
  assert.equal(visit.status, "PENDING");
  busy.length = 0;
  await changeSlots(db, "visit", "d", offer);
  busy.push({ doctorId: "doctor", status: "PENDING", date: new Date(early) });
  visit.slotSuggestion.suggestedSlots.push("next Friday", "2020-01-01T05:30:00Z");
  await markAvailableSuggestions(db, [visit]);
  assert.deepEqual(visit.slotSuggestion.availableSlots, [late]);
  assert.equal((await changeSlots(db, "visit", "p", { date: early })).status, 409);
  assert.deepEqual(events.slice(-2), ["lock", "check"]);
  assert.equal(visit.status, "RESCHEDULED");
  assert.equal(visit.date.toISOString(), original);
});

test("SendGrid sends a private portal link only and reports provider acceptance or rejection", async t => {
  process.env.SENDGRID_API_KEY = "fixture";
  process.env.SENDGRID_FROM_EMAIL = "clinic@example.org";
  process.env.CLIENT_URL = "https://portal.example.org/";
  const send = t.mock.method(global, "fetch", async () => new Response(null, { status: 202 }));
  const message = { toEmail: "patient@example.org", doctorMessage: "private text" };
  assert.equal(await notifyByEmail(message), "accepted");
  const [url, options] = send.mock.calls[0].arguments;
  assert.equal(url, "https://api.sendgrid.com/v3/mail/send");
  assert.equal(JSON.parse(options.body).personalizations[0].to[0].email, message.toEmail);
  assert.match(options.body, /portal.example.org\/patient\/appointments\?status=RESCHEDULED/);
  assert.doesNotMatch(options.body, /private text/);
  send.mock.mockImplementation(async () => new Response(null, { status: 403 }));
  assert.equal(await notifyByEmail(message), "auth_failed");
  send.mock.mockImplementation(async () => { throw new DOMException("timeout", "TimeoutError"); });
  assert.equal(await notifyByEmail(message), "timeout");
  delete process.env.SENDGRID_API_KEY;
  delete process.env.SENDGRID_FROM_EMAIL;
});

test("routes enforce role, save despite Gmail failure, retry only email and accept without notifying twice", async t => {
  process.env.SUPABASE_URL = "http://127.0.0.1:54321";
  process.env.SUPABASE_ANON_KEY = "test";
  process.env.GMAIL_USER = "clinic@example.org";
  process.env.GMAIL_APP_PASSWORD = "test";
  delete process.env.SENDGRID_API_KEY;
  const { db, visit } = fixture();
  const prisma = require("../src/lib/prisma");
  const supabase = require("../src/lib/supabase");
  t.mock.method(supabase.auth, "getUser", async role => ({
    data: { user: { id: role === "DOCTOR" ? "d" : "p", user_metadata: { role } } },
  }));
  const mail = t.mock.fn(async () => { throw Object.assign(new Error(), { code: "EAUTH" }); });
  t.mock.method(require("nodemailer"), "createTransport", () => ({ sendMail: mail }));
  const prismaPath = require.resolve("../src/lib/prisma");
  require.cache[prismaPath].exports = db;
  t.after(() => { require.cache[prismaPath].exports = prisma; });
  const app = express();
  app.use(express.json());
  app.use("/api/appointments", require("../src/routes/slotSuggestion"));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const request = (action, role, payload) => fetch("http://127.0.0.1:" + server.address().port + "/api/appointments/visit/" + action, {
    method: action === "accept-slot" ? "PATCH" : "POST", body: JSON.stringify(payload),
    headers: { Authorization: "Bearer " + role, "Content-Type": "application/json" },
  });
  assert.equal((await request("suggest-slots", "PATIENT", offer)).status, 403);
  assert.equal((await request("accept-slot", "DOCTOR", { date: late })).status, 403);
  assert.equal((await request("suggest-slots", "DOCTOR", { suggestedSlots: ["soon"] })).status, 400);
  const response = await (await request("suggest-slots", "DOCTOR", offer)).json();
  assert.equal(response.data.emailStatus, "auth_failed");
  assert.doesNotMatch(JSON.stringify(response), /patient@example.org/);
  assert.equal(visit.status, "RESCHEDULED");
  mail.mock.mockImplementation(async () => ({ accepted: ["patient@example.org"] }));
  assert.equal((await (await request("resend-suggestions", "DOCTOR")).json()).data.emailStatus, "accepted");
  assert.equal((await request("accept-slot", "PATIENT", { date: early })).status, 200);
  assert.equal((await request("resend-suggestions", "DOCTOR")).status, 409);
  assert.equal(mail.mock.callCount(), 2);
});
