const { z } = require("zod");

const updatePatientProfileSchema = z.object({
  name: z.string().optional(),
  dob: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  bloodGroup: z.string().optional(),
});

module.exports = { updatePatientProfileSchema };
