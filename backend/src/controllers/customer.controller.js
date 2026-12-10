const User = require("../models/user.model");
const Order = require("../models/order.model");
const AppError = require("../utils/AppError");
const { parsePagination } = require("../utils/pagination");
const {
  createEmptyStats,
  summarizeOrders,
  summarizeOrdersByCustomer,
} = require("../utils/customerStats");

// Explicit safe projection: never expose password, tokens, or account secrets.
const CUSTOMER_FIELDS = "name email isVerified profilePicture createdAt";

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildCustomerSearch = (search) => {
  if (search === undefined) {
    return null;
  }

  if (
    typeof search !== "string" ||
    search.trim().length === 0 ||
    search.length > 100
  ) {
    throw new AppError("Invalid search value", 400);
  }

  const escapedSearch = escapeRegex(search.trim());

  return {
    $or: [
      { name: { $regex: escapedSearch, $options: "i" } },
      { email: { $regex: escapedSearch, $options: "i" } },
    ],
  };
};

const toCustomerResponse = (user, stats = createEmptyStats()) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  isVerified: user.isVerified,
  profilePicture: user.profilePicture,
  createdAt: user.createdAt,
  ...stats,
});

const getAllCustomers = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const filter = { role: "customer" };
    const searchFilter = buildCustomerSearch(req.query.search);

    if (searchFilter) {
      Object.assign(filter, searchFilter);
    }

    const [users, totalCustomers] = await Promise.all([
      User.find(filter)
        .select(CUSTOMER_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      User.countDocuments(filter),
    ]);

    const userIds = users.map((user) => user._id);

    // One extra query for the whole page instead of one query per customer.
    const orders = userIds.length
      ? await Order.find({ user: { $in: userIds } })
          .select("user status total createdAt")
          .lean()
      : [];

    const statsByUser = summarizeOrdersByCustomer(orders);

    const customers = users.map((user) =>
      toCustomerResponse(
        user,
        statsByUser.get(user._id.toString()) || createEmptyStats()
      )
    );

    res.status(200).json({
      success: true,
      results: customers.length,
      pagination: {
        currentPage: page,
        limit,
        totalCustomers,
        totalPages: Math.ceil(totalCustomers / limit),
      },
      customers,
    });
  } catch (error) {
    next(error);
  }
};

const getCustomerById = async (req, res, next) => {
  try {
    const user = await User.findOne({
      _id: req.params.id,
      role: "customer",
    }).select(CUSTOMER_FIELDS);

    if (!user) {
      return next(new AppError("Customer not found", 404));
    }

    const orders = await Order.find({ user: user._id })
      .select("status total createdAt")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      customer: toCustomerResponse(user, summarizeOrders(orders)),
      orders,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllCustomers,
  getCustomerById,
};
