const express = require("express");
const router = express.Router();
const { analyzeSymptoms, analyzeReport } = require("../controllers/ai.controller");
const verifyToken = require("../middlewares/verifyToken");
const checkRole = require("../middlewares/checkRole");
const { sendError } = require("../utils/response");
const localOrigins = require("../lib/localOrigins");

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  const local = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress);
  const origin = req.get("Origin");
  if (!local || (origin && !localOrigins.includes(origin))) {
    return sendError(res, 403, "Open MediCare on this Mac at localhost:5173 or localhost:5174 to use local AI.");
  }
  if (process.env.MEDGEMMA_ENABLED !== "true") {
    return sendError(res, 503, "Local AI is switched off. Enable MEDGEMMA_ENABLED in server/.env and restart the API.");
  }
  next();
}, verifyToken, checkRole("PATIENT"));

router.post("/symptom-check", express.json({ limit: "16kb" }), analyzeSymptoms);
router.post("/analyze-report", express.json({ limit: "9mb" }), analyzeReport);

// Parser errors can include the original body. Keep them out of the global logs.
router.use((err, req, res, next) => {
  if (err.status === 413) return sendError(res, 413, "Upload is too large.");
  return sendError(res, 400, "Invalid analysis request.");
});

module.exports = router;
