const { z } = require("zod");

const createAppointmentSchema = z.object({
  doctorId: z.string().uuid("Invalid doctor ID"),
  date: z.string().min(1, "Date is required"),
  time: z.string().min(1, "Time is required"),
  reason: z.string().optional(),
});

const updateAppointmentSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "RESCHEDULED"]),
  notes: z.string().optional(),
});

module.exports = { createAppointmentSchema, updateAppointmentSchema };
