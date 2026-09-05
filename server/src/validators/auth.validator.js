const { z } = require("zod");

const signupSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(1, "Name is required"),
  role: z.enum(["PATIENT", "DOCTOR", "ADMIN"]),
  specialization: z.string().optional(),
  qualification: z.string().optional(),
  experience: z.union([z.string(), z.number()]).optional(),
  dob: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

module.exports = { signupSchema, loginSchema };
