
const Order = require("../models/order.model");
const Product = require("../models/product.model");
const Settings = require("../models/settings.model");

const getDashboardStats = async (req, res, next) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const settings = await Settings.findOne({
      key: "store",
    }).lean();

    const lowStockThreshold = settings?.lowStockThreshold ?? 5;

    const [
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      totalRevenue,
      weeklyRevenue,
      recentOrders,
    ] = await Promise.all([
      Product.countDocuments({ isActive: true }),

      Product.countDocuments({
        isActive: true,
        stock: { $gt: 0, $lte: lowStockThreshold },
      }),

      Product.countDocuments({
        isActive: true,
        stock: 0,
      }),

      Order.countDocuments(),

      Order.countDocuments({ status: "pending" }),

      Order.countDocuments({ status: "delivered" }),

      Order.countDocuments({ status: "cancelled" }),

      Order.aggregate([
        { $match: { status: "delivered" } },
        {
          $group: {
            _id: null,
            revenue: { $sum: "$total" },
          },
        },
      ]),

      Order.aggregate([
        {
          $match: {
            status: "delivered",
            createdAt: { $gte: sevenDaysAgo },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
              },
            },
            revenue: { $sum: "$total" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Order.find()
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .limit(5)
        .select("user total status createdAt paymentMethod"),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalProducts,
        lowStockProducts,
        outOfStockProducts,
        totalOrders,
        pendingOrders,
        deliveredOrders,
        cancelledOrders,
        totalRevenue: totalRevenue[0]?.revenue || 0,
      },
      weeklyRevenue,
      recentOrders,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
};
