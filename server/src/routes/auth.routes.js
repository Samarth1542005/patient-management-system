const express = require("express");
const router = express.Router();
const { signup, login, logout, resendVerification } = require("../controllers/auth.controller");
const verifyToken = require("../middlewares/verifyToken");
const validate = require("../middlewares/validate");
const { signupSchema, loginSchema } = require("../validators/auth.validator");

// Public routes
router.post("/signup", validate(signupSchema), signup);
router.post("/login", validate(loginSchema), login);
router.post("/resend-verification", resendVerification);

// Protected route
router.post("/logout", verifyToken, logout);

module.exports = router;