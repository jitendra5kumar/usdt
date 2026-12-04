const express = require("express");
const walletController = require("../controllers/wallet.controller");
const { protect } = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");
const {
  updateProfileSchema,
  statsQuerySchema,
} = require("../validators/user.validator");

const router = express.Router();

router.use(protect);

router.get("/summary", walletController.getSummary);
router.get("/stats", validate(statsQuerySchema), walletController.getStatistics);
router.get("/quota-history", walletController.getQuotaHistory);
router.patch(
  "/profile",
  validate(updateProfileSchema),
  walletController.updateProfile
);

module.exports = router;
