const createEmptyStats = () => ({
  ordersCount: 0,
  deliveredOrders: 0,
  totalSpent: 0,
  lastOrderAt: null,
});

// Orders are paid cash on delivery, so spending is only recognized for
// delivered orders (matching the dashboard revenue semantics). The order
// count still reflects every order the customer placed.
const summarizeOrders = (orders = []) => {
  return orders.reduce((summary, order) => {
    summary.ordersCount += 1;

    if (order.status === "delivered") {
      summary.deliveredOrders += 1;
      summary.totalSpent += order.total;
    }

    if (
      order.createdAt &&
      (!summary.lastOrderAt ||
        new Date(order.createdAt) > new Date(summary.lastOrderAt))
    ) {
      summary.lastOrderAt = order.createdAt;
    }

    return summary;
  }, createEmptyStats());
};

const getOrderUserId = (order) => {
  const user = order.user?._id ?? order.user;

  return user ? user.toString() : null;
};

const summarizeOrdersByCustomer = (orders = []) => {
  const grouped = new Map();

  for (const order of orders) {
    const userId = getOrderUserId(order);

    if (!userId) continue;

    const customerOrders = grouped.get(userId) || [];
    customerOrders.push(order);
    grouped.set(userId, customerOrders);
  }

  const summaries = new Map();

  for (const [userId, customerOrders] of grouped) {
    summaries.set(userId, summarizeOrders(customerOrders));
  }

  return summaries;
};

module.exports = {
  createEmptyStats,
  summarizeOrders,
  summarizeOrdersByCustomer,
};
