const ORDER_STATUSES = Object.freeze([
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]);

// Admin status updates are forward-only. Cancellation is intentionally
// excluded so it can only happen through the dedicated cancel endpoint,
// which is responsible for restoring stock.
const ADMIN_TRANSITIONS = Object.freeze({
  pending: Object.freeze(["confirmed"]),
  confirmed: Object.freeze(["processing"]),
  processing: Object.freeze(["shipped"]),
  shipped: Object.freeze(["delivered"]),
  delivered: Object.freeze([]),
  cancelled: Object.freeze([]),
});

const isOrderStatus = (status) => ORDER_STATUSES.includes(status);

const getAllowedNextStatuses = (status) =>
  ADMIN_TRANSITIONS[status] || [];

const canTransition = (from, to) =>
  getAllowedNextStatuses(from).includes(to);

module.exports = {
  ORDER_STATUSES,
  ADMIN_TRANSITIONS,
  isOrderStatus,
  getAllowedNextStatuses,
  canTransition,
};
