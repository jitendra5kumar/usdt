const express = require("express");
const bankController = require("../controllers/bank.controller");
const { protect } = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");
const { createBankAccountSchema } = require("../validators/bank.validator");

const router = express.Router();

router.use(protect);

router.get("/", bankController.getMyBankAccounts);
router.post("/", validate(createBankAccountSchema), bankController.addBankAccount);
router.patch("/:id/primary", bankController.setPrimaryBankAccount);
router.delete("/:id", bankController.deleteBankAccount);

module.exports = router;
