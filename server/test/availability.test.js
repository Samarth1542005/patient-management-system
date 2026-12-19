const { test } = require("node:test");
const assert = require("node:assert/strict");
const { weeklyAvailability, reserve, bookable } = require("../src/services/availability");
const { availabilityQuery, createAppointmentSchema } = require("../src/validators/appointment.validator");

const doctorId = "4b981e32-13e8-4ddb-9210-e8e4a7ee5ebf";
const monday = "2026-12-21";
const time = clock => new Date(monday + "T" + clock + ":00+05:30");

test("a week starts on the clinic date, even before UTC midnight, and closes Sunday", async () => {
  const db = { appointment: { findMany: async () => [] } };
  const week = await weeklyAvailability(db, doctorId, undefined, time("00:01"));
  assert.equal(week.today, monday);
  assert.equal(week.days.length, 7);
  for (const day of week.days.slice(0, 6)) assert.equal(day.slots.length, 18);
  assert.equal(week.days[6].slots.length, 0);
  assert.equal(week.days[0].slots[0].start, time("09:00").toISOString());
  assert.equal(week.days[0].slots.at(-1).start, time("17:30").toISOString());
});

test("the calendar only requests dates and marks both slots overlapping an older off-grid visit", async () => {
  const db = { appointment: { findMany: async ({ where, select }) => {
    assert.equal(where.doctorId, doctorId);
    assert.deepEqual(select, { date: true });
    assert.deepEqual(where.status.in, ["PENDING", "CONFIRMED", "COMPLETED"]);
    return [{ date: time("10:15"), reason: "private" }, { date: time("11:30") }];
  } } };
  const result = await weeklyAvailability(db, doctorId, monday, time("09:01"));
  assert.deepEqual(result.days[0].slots.slice(0,7).map(s => s.status),
    ["past", "free", "occupied", "occupied", "free", "occupied", "free"]);
  assert.doesNotMatch(JSON.stringify(result), /private|reason|patient|doctorId/);
});

test("booking accepts exact future start times within hours in India", () => {
  const now = time("09:00");
  for (const clock of ["08:30", "09:00", "10:01", "18:00"]) assert.equal(bookable(time(clock), now), false);
  for (const clock of ["09:30", "17:30"]) assert.equal(bookable(time(clock), now), true);
  assert.equal(bookable(new Date("2026-12-27T09:00:00+05:30"), now), false);
});

test("calendar and booking validate identifiers, dates and timezone offsets", () => {
  assert.ok(availabilityQuery.safeParse({ doctorId }).success);
  assert.ok(!availabilityQuery.safeParse({ doctorId, start:"2026-02-30" }).success);
  assert.ok(!availabilityQuery.safeParse({ doctorId:"bad-id" }).success);
  const body = { doctorId, date:time("11:00").toISOString(), reason:"Routine visit" };
  assert.ok(createAppointmentSchema.safeParse(body).success);
  assert.ok(!createAppointmentSchema.safeParse({ ...body, date:monday+"T11:00" }).success);
  assert.ok(!createAppointmentSchema.safeParse({ ...body, reason:" " }).success);
});

test("a reservation checks again after locking the doctor and never writes a conflicting visit", async () => {
  const events = [];
  const tx = {
    $queryRaw: async (_, id) => { assert.equal(id, doctorId); events.push("lock"); return [{ id }]; },
    appointment: {
      findFirst: async () => { events.push("check"); return { id:"existing" }; },
      create: async () => assert.fail("unexpected insert"),
    },
  };
  const db = { $transaction: async (run, options) => {
    assert.equal(options.isolationLevel, "ReadCommitted");
    return run(tx);
  } };
  const request = { doctorId, date:"2099-12-21T09:00:00+05:30", reason:"Test" };
  const result = await reserve(db, "test", request);
  assert.equal(result.status, 409);
  assert.deepEqual(events, ["lock","check"]);
});
