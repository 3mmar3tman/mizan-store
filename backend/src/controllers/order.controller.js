
const Cart = require("../models/cart.model");
const Product = require("../models/product.model");
const Order = require("../models/order.model");
const AppError = require("../utils/AppError");
const {
  isOrderStatus,
  canTransition,
} = require("../utils/orderStatus");
const { parsePagination } = require("../utils/pagination");

const checkout = async (req, res, next) => {
  const updatedProducts = [];
  let createdOrder = null;

  try {
    // 1. Get user's cart
    const cart = await Cart.findOne({
      user: req.user._id,
    }).populate("items.product");

    if (!cart || cart.items.length === 0) {
      return next(new AppError("Your cart is empty", 400));
    }

    // 2. Validate shipping address
    const { fullName, phone, city, street } = req.body;

    if (!fullName || !phone || !city || !street) {
      return next(
        new AppError("Complete shipping address is required", 400)
      );
    }

    // 3. Prepare order items and calculate subtotal
    let subtotal = 0;

    const orderItems = cart.items.map((item) => {
      const product = item.product;

      if (!product || !product.isActive) {
        throw new AppError("A product in your cart is unavailable", 400);
      }

      if (product.stock < item.quantity) {
        throw new AppError(
          `Insufficient stock for ${product.name}`,
          400
        );
      }

      subtotal += product.price * item.quantity;

      return {
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
      };
    });

    // 4. Shipping fee (free for now)
    const shippingFee = 0;
    const total = subtotal + shippingFee;

    // 5. Decrease stock safely
    for (const item of cart.items) {
      const productId = item.product._id;

      const result = await Product.updateOne(
        {
          _id: productId,
          isActive: true,
          stock: { $gte: item.quantity },
        },
        {
          $inc: { stock: -item.quantity },
        }
      );

      if (result.modifiedCount !== 1) {
        throw new AppError(
          `Insufficient stock for ${item.product.name}`,
          400
        );
      }

      // Remember successful stock updates for rollback
      updatedProducts.push({
        productId,
        quantity: item.quantity,
      });
    }

    // 6. Create order
    createdOrder = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress: {
        fullName,
        phone,
        city,
        street,
      },
      subtotal,
      shippingFee,
      total,
      paymentMethod: "cash_on_delivery",
    });

    // 7. Clear cart after successful order creation
    cart.items = [];
    await cart.save();

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      order: createdOrder,
    });
  } catch (error) {
    // Rollback if checkout fails
    if (createdOrder) {
      await Order.deleteOne({ _id: createdOrder._id });
    }

    for (const item of updatedProducts) {
      await Product.updateOne(
        { _id: item.productId },
        { $inc: { stock: item.quantity } }
      );
    }

    next(error);
  }
};


const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      results: orders.length,
      orders,
    });
  } catch (error) {
    next(error);
  }
};


const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate(
      "user",
      "name email"
    );

    if (!order) {
      return next(new AppError("Order not found", 404));
    }

    // Customer can only access their own order. `user` is populated for
    // admin detail views, so compare the referenced id, not toString().
    const orderUserId = order.user?._id ?? order.user;

    if (
      req.user.role !== "admin" &&
      orderUserId?.toString() !== req.user._id.toString()
    ) {
      return next(
        new AppError("You are not allowed to access this order", 403)
      );
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    next(error);
  }
};
const getAllOrders = async (req, res, next) => {
  try {
    const { status, search } = req.query;

    const { page, limit, skip } = parsePagination(req.query);

    const filter = {};

    // Filter by order status
    if (status) {
      if (!isOrderStatus(status)) {
        return next(new AppError("Invalid order status", 400));
      }

      filter.status = status;
    }

    // Search by Order ID
    if (search) {
      if (
        typeof search !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(search)
      ) {
        return next(new AppError("Invalid Order ID", 400));
      }

      filter._id = search;
    }

    const [orders, totalOrders] = await Promise.all([
      Order.find(filter)
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      results: orders.length,
      pagination: {
        currentPage: page,
        limit,
        totalOrders,
        totalPages: Math.ceil(totalOrders / limit),
      },
      orders,
    });
  } catch (error) {
    next(error);
  }
};


const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    // Cancellation is intentionally excluded from generic status updates:
    // only the dedicated cancel endpoint may restore stock.
    if (status === "cancelled") {
      return next(
        new AppError(
          "Orders cannot be cancelled through the status endpoint",
          400
        )
      );
    }

    if (status === "pending") {
      return next(
        new AppError(
          "Order status cannot be changed back to pending",
          400
        )
      );
    }

    if (!isOrderStatus(status)) {
      return next(new AppError("Invalid order status", 400));
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return next(new AppError("Order not found", 404));
    }

    if (!canTransition(order.status, status)) {
      return next(
        new AppError(
          `Cannot change order status from ${order.status} to ${status}`,
          400
        )
      );
    }

    // Only apply the change if the status is still the one we read, so a
    // concurrent update cannot be overwritten by a stale request.
    const updatedOrder = await Order.findOneAndUpdate(
      { _id: order._id, status: order.status },
      { $set: { status } },
      { new: true, runValidators: true }
    );

    if (!updatedOrder) {
      return next(
        new AppError(
          "Order status changed by another request. Please refresh and try again.",
          409
        )
      );
    }

    res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

const cancelOrder = async (req, res, next) => {
  try {
    // Atomically change order status only if it is cancellable
    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        status: {
          $in: ["pending", "confirmed", "processing", "shipped"],
        },
      },
      {
        $set: { status: "cancelled" },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!order) {
      const existingOrder = await Order.findById(req.params.id);

      if (!existingOrder) {
        return next(new AppError("Order not found", 404));
      }

      if (existingOrder.status === "cancelled") {
        return next(
          new AppError("Order is already cancelled", 400)
        );
      }

      if (existingOrder.status === "delivered") {
        return next(
          new AppError("Delivered orders cannot be cancelled", 400)
        );
      }

      return next(
        new AppError("Order cannot be cancelled", 400)
      );
    }

    // Restore stock after successful status transition
    for (const item of order.items) {
      await Product.updateOne(
        { _id: item.product },
        { $inc: { stock: item.quantity } }
      );
    }

    res.status(200).json({
      success: true,
      message: "Order cancelled and stock restored successfully",
      order,
    });
  } catch (error) {
    next(error);
  }
};
module.exports = {
  checkout,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelOrder,
  
};
