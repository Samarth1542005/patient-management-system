const { z } = require("zod");

const createAppointmentSchema = z.object({
  doctorId: z.string().uuid("Invalid doctor ID"),
  date: z.iso.datetime({ offset: true }),
  reason: z.string().trim().min(1, "A reason is required"),
});

const availabilityQuery = z.object({
  doctorId: z.string().uuid(),
  start: z.iso.date().optional(),
});

const updateAppointmentSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "RESCHEDULED"]),
  notes: z.string().optional(),
});

module.exports = { availabilityQuery, createAppointmentSchema, updateAppointmentSchema };
