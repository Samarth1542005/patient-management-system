const { sendError } = require("../utils/response");

const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (err) {
    if (err.errors) {
      const messages = err.errors.map((e) => `${e.path.join(".")}: ${e.message}`);
      return sendError(res, 400, "Validation Error: " + messages.join(", "));
    }
    return sendError(res, 400, "Invalid request data.");
  }
};

module.exports = validate;
