const express = require("express");
const router = express.Router();

const {
  checkout,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelOrder,
} = require("../controllers/order.controller");
const { protect } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");
const { validate } = require("../middlewares/validate.middleware");

const {
  updateOrderStatusSchema,
  checkoutSchema,
} = require("../utils/order.validation");
// All routes require login
router.use(protect);

// Customer routes
router.post("/checkout",validate(checkoutSchema), checkout);
router.get("/my-orders", getMyOrders);

// Admin routes
router.get("/", authorize("admin"), getAllOrders);

// Must stay after the admin listing so "/" is not matched as an ID.
router.get("/:id", getOrderById);

router.patch(
  "/:id/status",
  authorize("admin"),
  validate(updateOrderStatusSchema),
  updateOrderStatus
);

router.patch(
  "/:id/cancel",
  authorize("admin"),
  cancelOrder
);

module.exports = router;