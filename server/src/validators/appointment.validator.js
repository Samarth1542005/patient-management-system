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
  status: z.enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"]),
  notes: z.string().optional(),
});

const acceptSlotSchema = z.object({ date: z.iso.datetime({ offset: true }) });
const suggestSlotsSchema = z.object({
  suggestedSlots: z.array(z.iso.datetime({ offset: true })).min(1).max(6),
  doctorMessage: z.string().trim().max(500).optional(),
});

module.exports = { acceptSlotSchema, suggestSlotsSchema, availabilityQuery, createAppointmentSchema, updateAppointmentSchema };
