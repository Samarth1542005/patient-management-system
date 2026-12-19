const express = require("express");
const router = express.Router();
const {
  getAvailability,
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  cancelAppointment,
} = require("../controllers/appointments.controller");
const verifyToken = require("../middlewares/verifyToken");
const checkRole = require("../middlewares/checkRole");
const validate = require("../middlewares/validate");
const { createAppointmentSchema, updateAppointmentSchema } = require("../validators/appointment.validator");

// ── Patient routes ────────────────────────────────
router.post("/", verifyToken, checkRole("PATIENT"), validate(createAppointmentSchema), bookAppointment);
router.get("/availability", verifyToken, checkRole("PATIENT", "DOCTOR"), getAvailability);
router.get("/my", verifyToken, checkRole("PATIENT"), getMyAppointments);
router.patch("/:id/cancel", verifyToken, checkRole("PATIENT"), cancelAppointment);

// ── Doctor routes ─────────────────────────────────
router.get("/", verifyToken, checkRole("DOCTOR"), getDoctorAppointments);
router.patch("/:id/status", verifyToken, checkRole("DOCTOR"), validate(updateAppointmentSchema), updateAppointmentStatus);

module.exports = router;