// The clinic uses IST year-round. Keep the calendar and POST validation on the
// same schedule, independent of the API host's or patient's local timezone.
const clinic = {
  timeZone: "Asia/Kolkata",
  offsetMinutes: 330,
  opens: 9 * 60,
  closes: 18 * 60,
  durationMinutes: 30,
  closedDays: [0],
};
const minute = 60_000;
const day = 1440 * minute;
const duration = clinic.durationMinutes * minute;
const blocking = ["PENDING", "CONFIRMED", "COMPLETED"];

function clinicDay(date) {
  return new Date(+date + clinic.offsetMinutes * minute).toISOString().slice(0, 10);
}

function midnight(date) {
  return Date.parse(date + "T00:00:00Z") - clinic.offsetMinutes * minute;
}

function startsForDay(date) {
  if (clinic.closedDays.includes(new Date(date + "T00:00:00Z").getUTCDay())) return [];
  const first = midnight(date);
  const slots = [];
  for (let m = clinic.opens; m + clinic.durationMinutes <= clinic.closes; m += clinic.durationMinutes) {
    slots.push(first + m * minute);
  }
  return slots;
}

function bookable(date, now = Date.now()) {
  return +date > +now && startsForDay(clinicDay(date)).includes(+date);
}

// Older bookings could start between two slots. Check both sides of the
// requested interval, leaving back-to-back appointments available.
function overlap(doctorId, start, end) {
  return {
    doctorId, status: { in: blocking },
    date: { gt: new Date(start - duration), lt: new Date(end) },
  };
}

async function weeklyAvailability(db, doctorId, start, now = Date.now()) {
  const today = clinicDay(now);
  const first = midnight(start || today);
  const appointments = await db.appointment.findMany({
    where: overlap(doctorId, first, first + 7 * day),
    select: { date: true },
  });
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = clinicDay(first + i * day);
    const slots = startsForDay(date).map(time => {
      const occupied = appointments.some(a => Math.abs(+a.date - time) < duration);
      const status = time <= now ? "past" : occupied ? "occupied" : "free";
      return { start: new Date(time).toISOString(), status };
    });
    return { date, slots };
  });
  return { today, timeZone: clinic.timeZone, durationMinutes: clinic.durationMinutes, days };
}

async function withDoctorLock(db, doctorId, work) {
  return db.$transaction(async tx => {
    // Serialize bookings for this doctor across API processes. The availability
    // read after the lock sees the previous transaction's committed reservation.
    const doctors = await tx.$queryRaw`SELECT id FROM "Doctor" WHERE id = ${doctorId} FOR UPDATE`;
    if (!doctors.length) return { status: 404, message: "Doctor not found." };
    return work(tx);
  }, { isolationLevel: "ReadCommitted" });
}

function slotOverlap(doctorId, start) {
  return overlap(doctorId, +start, +start + duration);
}

async function reserve(db, patientId, { doctorId, date, reason }) {
  const start = new Date(date);
  if (!bookable(start)) return { status: 400, message: "Choose a future time from the doctor’s calendar." };
  return withDoctorLock(db, doctorId, async tx => {
    const existing = await tx.appointment.findFirst({
      where: slotOverlap(doctorId, start), select: { id: true },
    });
    if (existing || !bookable(start)) {
      return { status: 409, message: "This time is no longer available. Choose another slot." };
    }
    const appointment = await tx.appointment.create({
      data: { patientId, doctorId, date: start, reason },
      include: { doctor: true, patient: true },
    });
    return { appointment };
  });
}

module.exports = { weeklyAvailability, reserve, bookable, blocking, withDoctorLock, slotOverlap };
