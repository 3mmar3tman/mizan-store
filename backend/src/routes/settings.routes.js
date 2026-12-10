const express = require("express");
const router = express.Router();

const {
  getSettings,
  updateSettings,
  getPublicSettings,
} = require("../controllers/settings.controller");
const { protect } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");
const { validate } = require("../middlewares/validate.middleware");
const {
  updateSettingsSchema,
} = require("../utils/settings.validation");

// Public display settings (no account or operational data).
router.get("/public", getPublicSettings);

// Admin-only settings management.
router.get("/", protect, authorize("admin"), getSettings);
router.put(
  "/",
  protect,
  authorize("admin"),
  validate(updateSettingsSchema),
  updateSettings
);

module.exports = router;
