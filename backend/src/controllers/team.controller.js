const teamService = require("../services/team.service");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/ApiResponse");

const getDashboard = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || "20", 10)));
  const dashboard = await teamService.getTeamDashboard(req.user._id, {
    page,
    limit,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: "Team & commission dashboard fetched",
    data: dashboard,
  });
});

module.exports = { getDashboard };
