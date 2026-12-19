const router = require("express").Router();
const prisma = require("../lib/prisma");
const verifyToken = require("../middlewares/verifyToken");
const checkRole = require("../middlewares/checkRole");
const validate = require("../middlewares/validate");
const { acceptSlotSchema, suggestSlotsSchema } = require("../validators/appointment.validator");
const { changeSlots, markAvailableSuggestions } = require("../services/rescheduling");
const { notifyByEmail } = require("../services/emailService");
const { sendSlotSuggestionWhatsApp } = require("../services/smsService");
const { sendSuccess, sendError } = require("../utils/response");

async function notifyByPhone(details) {
  const suggestedSlots = details.suggestedSlots.map(date => new Date(date).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true,
  }) + " IST");
  await sendSlotSuggestionWhatsApp({ ...details, suggestedSlots });
}

async function resendEmail(req, res) {
  try {
    const visit = await prisma.appointment.findUnique({
      where: { id: req.params.id },
      include: {
        patient: { select: { user: { select: { email: true } } } },
        doctor: { select: { userId: true } }, slotSuggestion: true,
      },
    });
    if (!visit) return sendError(res, 404, "Appointment not found.");
    if (visit.doctor.userId !== req.user.id) return sendError(res, 403, "This is not your appointment.");
    await markAvailableSuggestions(prisma, [visit]);
    if (!visit.slotSuggestion?.availableSlots?.length) {
      return sendError(res, 409, "No suggestions remain available. Refresh and check this appointment.");
    }
    const emailStatus = await notifyByEmail({ toEmail: visit.patient.user.email });
    return sendSuccess(res, 200, "Email request processed.", { emailStatus });
  } catch {
    return sendError(res, 500, "Could not resend the email. Please try again.");
  }
}

async function reschedule(req, res) {
  try {
    const result = await changeSlots(prisma, req.params.id, req.user.id, req.body);
    if (!result.appointment) return sendError(res, result.status, result.message);
    const { appointment, slotSuggestion, notification } = result;
    if (notification?.toPhone) {
      notifyByPhone(notification).catch(() => console.warn("Rescheduling WhatsApp notification failed."));
    }
    // Delivery is independent of the committed proposal. A failed email can be retried.
    const emailStatus = notification ? await notifyByEmail(notification) : undefined;
    return sendSuccess(res, 200, notification ? "New times saved." : "Appointment confirmed.",
      { appointment, slotSuggestion, emailStatus });
  } catch (err) {
    if (err.code === "P2025") return sendError(res, 409, "Appointment changed. Refresh and try again.");
    return sendError(res, 500, "Could not change the appointment. Please try again.");
  }
}

router.post("/:id/suggest-slots", verifyToken, checkRole("DOCTOR"), validate(suggestSlotsSchema), reschedule);
router.post("/:id/resend-suggestions", verifyToken, checkRole("DOCTOR"), resendEmail);
router.patch("/:id/accept-slot", verifyToken, checkRole("PATIENT"), validate(acceptSlotSchema), reschedule);

module.exports = router;
