const prisma = require("../lib/prisma");
const supabase = require("../lib/supabase");
const { sendSuccess, sendError } = require("../utils/response");

// ── SIGNUP ────────────────────────────────────────
const signup = async (req, res) => {
  const { email, password, role, name } = req.body;

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { role },
        emailRedirectTo: `${process.env.CLIENT_URL}/verify-email`,
      },
    });

    if (error) return sendError(res, 400, error.message);

    const supabaseUserId = data.user.id;

    try {
      await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            id: supabaseUserId,
            email,
            role,
          },
        });

        if (role === "DOCTOR") {
          await tx.doctor.create({
            data: {
              userId: user.id,
              name,
              specialization: req.body.specialization || "General",
              qualification: req.body.qualification || "MBBS",
              experience: parseInt(req.body.experience) || 0,
            },
          });
        } else if (role === "PATIENT") {
          await tx.patient.create({
            data: {
              userId: user.id,
              name,
              dob: req.body.dob ? new Date(req.body.dob) : new Date(),
              gender: req.body.gender || "OTHER",
            },
          });
        }
      });
    } catch (dbError) {
      // Rollback Supabase user if Prisma fails (requires SUPABASE_SERVICE_ROLE_KEY to work properly)
      await supabase.auth.admin.deleteUser(supabaseUserId).catch(console.error);
      throw dbError; // Let the outer catch handle it
    }

    return sendSuccess(res, 201, "Account created successfully. Please check your email to verify your account.");
  } catch (err) {
    console.error(err);
    return sendError(res, 500, "Something went wrong during signup.");
  }
};

// ── LOGIN ─────────────────────────────────────────
const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error?.code === "email_not_confirmed" || (!error && data?.user && !data.user.email_confirmed_at)) {
      return res.status(403).json({
        success: false, code: "email_not_confirmed",
        message: "Please verify your email before logging in.",
      });
    }
    if (error?.status === 429) return sendError(res, 429, "Too many sign-in attempts. Please wait and try again.");
    if (error && (!error.status || error.status >= 500)) {
      return sendError(res, 503, "The sign-in service is unavailable. Please try again shortly.");
    }
    if (error || !data?.session?.access_token || !data.user) {
      return sendError(res, 401, "The email or password is incorrect. Please try again.");
    }

    const { user, session } = data;
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        doctor: true,
        patient: true,
      },
    });

    if (!dbUser) {
      return sendError(res, 409, "Your account is verified but your MediCare profile is missing. Please contact support.");
    }

    res.set("Cache-Control", "no-store");
    return sendSuccess(res, 200, "Login successful.", {
      token: session.access_token,
      user: dbUser,
    });
  } catch (err) {
    console.error(err);
    return sendError(res, 500, "Something went wrong during login.");
  }
};

// ── LOGOUT ────────────────────────────────────────
const logout = async (req, res) => {
  // JWT is stateless on the server side, so we just return success
  return sendSuccess(res, 200, "Logged out successfully.");
};

// ── RESEND VERIFICATION ───────────────────────────
const resendVerification = async (req, res) => {
  const { email } = req.body;

  if (!email) return sendError(res, 400, "Email is required.");

  try {
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${process.env.CLIENT_URL}/verify-email`,
      },
    });

    if (error) return sendError(res, 400, error.message);

    return sendSuccess(res, 200, "Verification email resent successfully.");
  } catch (err) {
    return sendError(res, 500, "Something went wrong.");
  }
};

module.exports = { signup, login, logout, resendVerification };