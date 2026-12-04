const express = require("express");
const withdrawalController = require("../controllers/withdrawal.controller");
const { protect, authorize } = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");
const {
  createWithdrawalSchema,
  listWithdrawalsSchema,
  updateWithdrawalStatusSchema,
} = require("../validators/withdrawal.validator");

const router = express.Router();

router.use(protect);

router.get(
  "/",
  validate(listWithdrawalsSchema),
  withdrawalController.getMyWithdrawals
);

router.post(
  "/",
  validate(createWithdrawalSchema),
  withdrawalController.submitWithdrawal
);

router.patch(
  "/:id/status",
  authorize("admin"),
  validate(updateWithdrawalStatusSchema),
  withdrawalController.adminUpdateWithdrawal
);

module.exports = router;
