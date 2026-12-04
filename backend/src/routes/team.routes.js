const express = require("express");
const teamController = require("../controllers/team.controller");
const { protect } = require("../middlewares/auth.middleware");

const router = express.Router();

router.use(protect);

router.get("/dashboard", teamController.getDashboard);

module.exports = router;
