const { z } = require("zod");

const createPrescriptionSchema = z.object({
  patientId: z.string().uuid("Invalid patient ID"),
  appointmentId: z.string().uuid("Invalid appointment ID").optional(),
  medications: z.array(z.object({
    name: z.string().min(1, "Medication name is required"),
    dosage: z.string().min(1, "Dosage is required"),
    frequency: z.string().min(1, "Frequency is required"),
    duration: z.string().min(1, "Duration is required"),
    instructions: z.string().optional(),
  })).min(1, "At least one medication is required"),
  instructions: z.string().optional(),
});

module.exports = { createPrescriptionSchema };
