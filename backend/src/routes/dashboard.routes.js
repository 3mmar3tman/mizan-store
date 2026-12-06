  
const express = require("express");
const router = express.Router();

const { getDashboardStats } = require("../controllers/dashboard.controller");
const { protect } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");

router.get("/", protect, authorize("admin"), getDashboardStats);

module.exports = router;
