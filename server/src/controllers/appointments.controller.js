const prisma = require("../lib/prisma");
const { sendSuccess, sendError } = require("../utils/response");

const { availabilityQuery } = require("../validators/appointment.validator");
const { weeklyAvailability, reserve, blocking } = require("../services/availability");

const { markAvailableSuggestions } = require("../services/rescheduling");

const getAvailability = async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  const query = availabilityQuery.safeParse(req.query);
  if (!query.success) return sendError(res, 400, "Select a valid doctor and calendar date.");
  const { doctorId, start } = query.data;
  try {
    const doctor = await prisma.doctor.findUnique({ where: { id: doctorId }, select: { id: true, userId: true } });
    if (!doctor) return sendError(res, 404, "Doctor not found.");
    if (req.user.user_metadata.role === "DOCTOR" && doctor.userId !== req.user.id) {
      return sendError(res, 403, "Choose your own calendar.");
    }
    const week = await weeklyAvailability(prisma, doctorId, start);
    return sendSuccess(res, 200, "Appointment availability", week);
  } catch {
    return sendError(res, 500, "Could not load the calendar. Try again.");
  }
};

const bookAppointment = async (req, res) => {
  try {
    const patient = await prisma.patient.findUnique({
      where: { userId: req.user.id }, select: { id: true },
    });
    if (!patient) return sendError(res, 404, "Patient profile not found.");
    const result = await reserve(prisma, patient.id, req.body);
    if (!result.appointment) return sendError(res, result.status, result.message);
    return sendSuccess(res, 201, "Appointment requested.", result.appointment);
  } catch {
    return sendError(res, 500, "Could not book the appointment. Try again.");
  }
};

// ── GET MY APPOINTMENTS (Patient) ─────────────────
const getMyAppointments = async (req, res) => {
  try {
    const patient = await prisma.patient.findUnique({
      where: { userId: req.user.id },
    });

    if (!patient) return sendError(res, 404, "Patient profile not found.");

    const appointments = await prisma.appointment.findMany({
      where: { patientId: patient.id },
      orderBy: { date: "desc" },
      include: { doctor: true, slotSuggestion: true },
    });
    await markAvailableSuggestions(prisma, appointments);

    return sendSuccess(res, 200, "Appointments fetched successfully.", appointments);
  } catch (err) {
    console.error(err);
    return sendError(res, 500, "Something went wrong.");
  }
};

// ── GET DOCTOR'S APPOINTMENTS (Doctor only) ────────
const getDoctorAppointments = async (req, res) => {
  try {
    const doctor = await prisma.doctor.findUnique({
      where: { userId: req.user.id },
    });

    if (!doctor) return sendError(res, 404, "Doctor profile not found.");

    const { status } = req.query;

    const appointments = await prisma.appointment.findMany({
      where: {
        doctorId: doctor.id,
        ...(status && { status }),
      },
      orderBy: { date: "desc" },
      include: { patient: true, slotSuggestion: true },
    });
    await markAvailableSuggestions(prisma, appointments);

    return sendSuccess(res, 200, "Appointments fetched successfully.", appointments);
  } catch (err) {
    console.error(err);
    return sendError(res, 500, "Something went wrong.");
  }
};

// ── UPDATE APPOINTMENT STATUS (Doctor only) ────────
const updateAppointmentStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;

    const doctor = await prisma.doctor.findUnique({ where: { userId: req.user.id } });
    if (!doctor) return sendError(res, 404, "Doctor profile not found.");

    const appointment = await prisma.appointment.findUnique({
      where: { id: req.params.id },
      include: { patient: true, doctor: true },
    });

    if (!appointment) return sendError(res, 404, "Appointment not found.");

    if (appointment.doctorId !== doctor.id) {
      return sendError(res, 403, "Forbidden. You can only update your own appointments.");
    }

    // Released slots may already belong to a different booking.
    if (!blocking.includes(appointment.status) && blocking.includes(status)) {
      return sendError(res, 409, "This appointment was released. Request a new slot.");
    }
    const updated = await prisma.appointment.update({
      where: { id: req.params.id, status: appointment.status, updatedAt: appointment.updatedAt },
      data: { status, notes },
      include: { patient: true, doctor: true },
    });

    return sendSuccess(res, 200, "Appointment updated successfully.", updated);
  } catch (err) {
    if (err.code === "P2025") return sendError(res, 409, "Appointment changed. Refresh and try again.");
    console.error(err);
    return sendError(res, 500, "Something went wrong.");
  }
};

// ── CANCEL APPOINTMENT (Patient only) ─────────────
const cancelAppointment = async (req, res) => {
  try {
    const patient = await prisma.patient.findUnique({
      where: { userId: req.user.id },
    });

    if (!patient) return sendError(res, 404, "Patient profile not found.");

    const appointment = await prisma.appointment.findUnique({
      where: { id: req.params.id },
    });

    if (!appointment) return sendError(res, 404, "Appointment not found.");

    if (appointment.patientId !== patient.id)
      return sendError(res, 403, "You can only cancel your own appointments.");

    if (!["PENDING", "CONFIRMED", "RESCHEDULED"].includes(appointment.status)) {
      return sendError(res, 409, "This appointment can no longer be cancelled.");
    }
    const updated = await prisma.appointment.update({
      where: { id: req.params.id, status: appointment.status, updatedAt: appointment.updatedAt },
      data: { status: "CANCELLED" },
    });

    return sendSuccess(res, 200, "Appointment cancelled successfully.", updated);
  } catch (err) {
    if (err.code === "P2025") return sendError(res, 409, "Appointment changed. Refresh and try again.");
    console.error(err);
    return sendError(res, 500, "Something went wrong.");
  }
};

module.exports = {
  getAvailability,
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  cancelAppointment,
};