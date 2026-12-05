
const Cart = require("../models/cart.model");
const Product = require("../models/product.model");
const AppError = require("../utils/AppError");

// @desc    Add product to cart
// @route   POST /api/cart
// @access  Private
const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;

    // 1. Validate quantity
    if (!Number.isInteger(quantity) || quantity < 1) {
      return next(
        new AppError("Quantity must be a positive integer", 400)
      );
    }

    // 2. Find product
    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    });

    if (!product) {
      return next(new AppError("Product not found", 404));
    }

    // 3. Check stock
    if (product.stock < quantity) {
      return next(new AppError("Insufficient stock", 400));
    }

    // 4. Find user's cart or create a new one
    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      cart = await Cart.create({
        user: req.user._id,
        items: [],
      });
    }

    // 5. Check if product already exists in cart
    const existingItem = cart.items.find(
      (item) => item.product.toString() === productId
    );

    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity;

      if (newQuantity > product.stock) {
        return next(
          new AppError("Requested quantity exceeds available stock", 400)
        );
      }

      existingItem.quantity = newQuantity;
    } else {
      cart.items.push({
        product: productId,
        quantity,
      });
    }

    // 6. Save cart
    await cart.save();

    // 7. Return populated cart
    await cart.populate("items.product");

    res.status(200).json({
      success: true,
      message: "Product added to cart successfully",
      cart,
    });
  } catch (error) {
    next(error);
  }
};


const getCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({
      user: req.user._id,
    }).populate("items.product");

    if (!cart) {
      return res.status(200).json({
        success: true,
        cart: {
          items: [],
          totalItems: 0,
          subtotal: 0,
        },
      });
    }

    // Calculate total quantity and subtotal
    const totalItems = cart.items.reduce(
      (total, item) => total + item.quantity,
      0
    );

    const subtotal = cart.items.reduce(
      (total, item) =>
        total + item.product.price * item.quantity,
      0
    );

    res.status(200).json({
      success: true,
      totalItems,
      subtotal,
      cart,
    });
  } catch (error) {
    next(error);
  }
};


const updateCartItem = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;

    // Validate quantity
    if (!Number.isInteger(quantity) || quantity < 1) {
      return next(
        new AppError("Quantity must be a positive integer", 400)
      );
    }

    // Find product
    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    });

    if (!product) {
      return next(new AppError("Product not found", 404));
    }

    // Check stock
    if (quantity > product.stock) {
      return next(new AppError("Insufficient stock", 400));
    }

    // Find user's cart
    const cart = await Cart.findOne({
      user: req.user._id,
    });

    if (!cart) {
      return next(new AppError("Cart not found", 404));
    }

    // Find cart item
    const item = cart.items.find(
      (item) => item.product.toString() === productId
    );

    if (!item) {
      return next(new AppError("Product not found in cart", 404));
    }

    // Update quantity
    item.quantity = quantity;

    await cart.save();
    await cart.populate("items.product");

    res.status(200).json({
      success: true,
      message: "Cart updated successfully",
      cart,
    });
  } catch (error) {
    next(error);
  }
};


const removeFromCart = async (req, res, next) => {
  try {
    const { productId } = req.body;

    const cart = await Cart.findOne({
      user: req.user._id,
    });

    if (!cart) {
      return next(new AppError("Cart not found", 404));
    }

    const itemIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId
    );

    if (itemIndex === -1) {
      return next(
        new AppError("Product not found in cart", 404)
      );
    }

    // Remove item from cart
    cart.items.splice(itemIndex, 1);

    await cart.save();
    await cart.populate("items.product");

    res.status(200).json({
      success: true,
      message: "Product removed from cart successfully",
      cart,
    });
  } catch (error) {
    next(error);
  }
};


const clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({
      user: req.user._id,
    });

    if (!cart) {
      return next(new AppError("Cart not found", 404));
    }

    // Remove all items from cart
    cart.items = [];

    await cart.save();

    res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      cart,
    });
  } catch (error) {
    next(error);
  }
};





module.exports = {
  addToCart,
  getCart,
  updateCartItem,
  removeFromCart,
  clearCart,
};
