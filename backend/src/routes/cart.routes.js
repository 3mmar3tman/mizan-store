
const express = require("express");
const router = express.Router();

const {
  addToCart,
  getCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} = require("../controllers/cart.controller");

const { protect } = require("../middlewares/auth.middleware");
const { validate } = require("../middlewares/validate.middleware");

const {
  addToCartSchema,
  updateCartItemSchema,
  removeFromCartSchema,
} = require("../utils/cart.validation");

// Get user's cart
router.get("/", protect, getCart);

// Add product
router.post(
  "/",
  protect,
  validate(addToCartSchema),
  addToCart
);

// Update quantity
router.patch(
  "/update",
  protect,
  validate(updateCartItemSchema),
  updateCartItem
);

// Remove product
router.delete(
  "/remove",
  protect,
  validate(removeFromCartSchema),
  removeFromCart
);

// Clear cart
router.delete("/clear", protect, clearCart);

module.exports = router;
