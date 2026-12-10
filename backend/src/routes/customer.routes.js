const express = require("express");
const router = express.Router();

const {
  getAllCustomers,
  getCustomerById,
} = require("../controllers/customer.controller");
const { protect } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");

// Every customer-management route is admin-only.
router.use(protect);
router.use(authorize("admin"));

router.get("/", getAllCustomers);
router.get("/:id", getCustomerById);

module.exports = router;
