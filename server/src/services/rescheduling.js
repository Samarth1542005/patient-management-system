const { bookable, slotOverlap, withDoctorLock } = require("./availability");
const { acceptSlotSchema } = require("../validators/appointment.validator");

const conflict = message => ({ status: 409, message });
const changed = () => conflict("This appointment has changed. Check the latest times and try again.");

// Old free-text suggestions have no reliable time zone. Only offer explicit
// timestamps, and let the doctor replace any unusable suggestions.
function validTimes(suggestion) {
  return [...new Set(suggestion.suggestedSlots
    .filter(date => acceptSlotSchema.safeParse({ date }).success && bookable(new Date(date)))
    .map(date => new Date(date).toISOString()))].sort();
}

async function markAvailableSuggestions(db, appointments) {
  const options = [];
  for (const visit of appointments) {
    if (visit.status !== "RESCHEDULED" || !visit.slotSuggestion) continue;
    visit.slotSuggestion.availableSlots = [];
    for (const date of validTimes(visit.slotSuggestion)) {
      options.push({ visit, date, where: slotOverlap(visit.doctorId, new Date(date)) });
    }
  }
  if (!options.length) return;
  const taken = await db.appointment.findMany({
    where: { OR: options.map(option => option.where) }, select: { doctorId: true, date: true },
  });
  for (const { visit, date, where } of options) {
    if (!taken.some(a => a.doctorId === visit.doctorId && a.date > where.date.gt && a.date < where.date.lt)) {
      visit.slotSuggestion.availableSlots.push(date);
    }
  }
}

async function changeSlots(db, id, userId, input) {
  const accepting = input.date !== undefined;
  const current = await db.appointment.findUnique({
    where: { id },
    include: {
      doctor: { select: { userId: true, name: true } },
      patient: { select: { userId: true, name: true, phone: true, user: { select: { email: true } } } },
      slotSuggestion: true,
    },
  });
  if (!current) return { status: 404, message: "Appointment not found." };
  if ((accepting ? current.patient : current.doctor).userId !== userId) {
    return { status: 403, message: "You can only change your own appointments." };
  }

  const dates = (accepting ? [input.date] : input.suggestedSlots).map(value => new Date(value));
  if (dates.some(date => !bookable(date))) {
    return conflict("Choose an upcoming time from the clinic calendar.");
  }
  const suggestedSlots = [...new Set(dates.map(date => date.toISOString()))].sort();
  if (accepting) {
    if (current.status !== "RESCHEDULED" || !current.slotSuggestion ||
        !validTimes(current.slotSuggestion).includes(suggestedSlots[0])) return changed();
  } else {
    if (!["PENDING", "RESCHEDULED"].includes(current.status)) return changed();
    if (suggestedSlots.length !== dates.length || dates.some(date => +date === +current.date)) {
      return { status: 400, message: "Choose distinct alternatives to the original time." };
    }
  }

  // Both actions use the same lock as a new booking. Suggestions are offers,
  // not reservations. Only acceptance claims a time.
  return withDoctorLock(db, current.doctorId, async tx => {
    const existing = await tx.appointment.findFirst({
      where: { OR: dates.map(date => slotOverlap(current.doctorId, date)) },
      select: { id: true },
    });
    if (existing || dates.some(date => !bookable(date))) {
      return conflict("A selected time is no longer available. Choose another time.");
    }

    const { status, updatedAt } = current;
    const appointment = await tx.appointment.update({
      where: { id, status, updatedAt },
      data: accepting ? { date: dates[0], status: "CONFIRMED" } : { status: "RESCHEDULED" },
    });
    if (accepting) {
      await tx.slotSuggestion.delete({ where: { appointmentId: id } });
      return { appointment };
    }

    const data = { suggestedSlots, doctorMessage: input.doctorMessage || null, sentAt: new Date() };
    const slotSuggestion = await tx.slotSuggestion.upsert({
      where: { appointmentId: id }, create: { appointmentId: id, ...data }, update: data,
    });
    return {
      appointment, slotSuggestion,
      notification: {
        patientName: current.patient.name, doctorName: current.doctor.name,
        toEmail: current.patient.user.email, toPhone: current.patient.phone, ...data,
      },
    };
  });
}

module.exports = { changeSlots, markAvailableSuggestions };
