const express = require("express");
const router = express.Router();
const prisma = require("../lib/prisma");
const verifyToken = require("../middlewares/verifyToken");
const { sendSlotSuggestionEmail } = require("../services/emailService");
const { sendSlotSuggestionWhatsApp } = require("../services/smsService");
const { sendSuccess, sendError } = require("../utils/response");

// POST /api/appointments/:id/suggest-slots
router.post("/:id/suggest-slots", verifyToken, async (req, res) => {
  const { id } = req.params;
  const { suggestedSlots, doctorMessage } = req.body;

  if (!suggestedSlots || !Array.isArray(suggestedSlots) || suggestedSlots.length === 0) {
    return sendError(res, 400, "Please provide at least one suggested slot.");
  }

  try {
    // Fetch appointment with patient + doctor info
    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: true,
        doctor: true,
      },
    });

    if (!appointment) {
      return sendError(res, 404, "Appointment not found.");
    }

    // Only the doctor of this appointment can suggest slots
    if (appointment.doctor.userId !== req.user.id) {
      return sendError(res, 403, "Forbidden. You can only suggest slots for your own appointments.");
    }

    if (appointment.status !== "PENDING") {
      return sendError(res, 400, "Only PENDING appointments can be declined.");
    }

    // Update appointment status + create SlotSuggestion in a transaction
    const [updatedAppointment, slotSuggestion] = await prisma.$transaction([
      prisma.appointment.update({
        where: { id },
        data: { status: "RESCHEDULED" },
      }),
      prisma.slotSuggestion.create({
        data: {
          appointmentId: id,
          suggestedSlots,
          doctorMessage: doctorMessage || null,
        },
      }),
    ]);

    const patientName = appointment.patient.name;
    const doctorName = appointment.doctor.name;
    const patientEmail = appointment.patient.user?.email;
    const patientPhone = appointment.patient.phone;

    // Need patient email — fetch user separately
    const patientUser = await prisma.user.findUnique({
      where: { id: appointment.patient.userId },
    });

    // Send Email
    try {
      await sendSlotSuggestionEmail({
        toEmail: patientUser.email,
        patientName,
        doctorName,
        suggestedSlots,
        doctorMessage,
      });
    } catch (emailErr) {
      console.error("Email send failed:", emailErr.message);
    }

    // Send WhatsApp (if phone available)
    if (patientPhone) {
      try {
        await sendSlotSuggestionWhatsApp({
          toPhone: patientPhone,
          patientName,
          doctorName,
          suggestedSlots,
        });
      } catch (whatsappErr) {
        console.error("WhatsApp send failed:", whatsappErr.message);
      }
    }

    return sendSuccess(res, 200, "Appointment declined and suggested slots sent to patient.", {
      appointment: updatedAppointment,
      slotSuggestion,
    });
  } catch (err) {
    console.error("suggest-slots error:", err);
    return sendError(res, 500, "Internal server error.");
  }
});

module.exports = router;