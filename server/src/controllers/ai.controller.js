const { sendSuccess, sendError } = require("../utils/response");
const { analyze, AnalysisError } = require("../services/medgemma");

function handler(kind) {
  return async (req, res) => {
    try {
      const result = await analyze(kind, req.body);
      return sendSuccess(res, 200, "Local analysis complete.", result);
    } catch (error) {
      if (error instanceof AnalysisError) return sendError(res, error.status, error.message);
      return sendError(res, 500, "Local analysis failed. Please retry.");
    }
  };
}

module.exports = { analyzeSymptoms: handler("symptoms"), analyzeReport: handler("report") };
