const express = require("express");
const bonusController = require("../controllers/bonus.controller");
const { protect } = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");
const { dailyBonusClaimSchema } = require("../validators/user.validator");

const router = express.Router();

router.use(protect);

router.get("/newbie", bonusController.getNewbieStatus);
router.post("/newbie/claim", bonusController.claimNewbie);
router.get("/daily", bonusController.getDailyStatus);
router.post(
  "/daily/claim",
  validate(dailyBonusClaimSchema),
  bonusController.claimDaily
);

module.exports = router;
