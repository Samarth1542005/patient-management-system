const supabase = require("../lib/supabase");
const { sendError } = require("../utils/response");

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer <token>

  if (!token) {
    return sendError(res, 401, "Access denied. No token provided.");
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);

    if (error && (!error.status || error.status >= 500 || error.status === 429)) {
      return sendError(res, 503, "Unable to verify the session right now. Please retry.");
    }
    if (error || !data?.user) {
      return sendError(res, 401, "Invalid or expired token.");
    }

    req.user = data.user;
    next();
  } catch (err) {
    return sendError(res, 503, "Unable to verify the session right now. Please retry.");
  }
};

module.exports = verifyToken;