const test = require("node:test");
const assert = require("node:assert/strict");

const {
  createEmptyStats,
  summarizeOrders,
  summarizeOrdersByCustomer,
} = require("../src/utils/customerStats");

test("returns empty stats when there are no orders", () => {
  assert.deepEqual(summarizeOrders([]), createEmptyStats());
});

test("counts every order but only recognizes delivered spending", () => {
  const summary = summarizeOrders([
    { status: "pending", total: 100 },
    { status: "confirmed", total: 200 },
    { status: "shipped", total: 300 },
    { status: "delivered", total: 400 },
    { status: "delivered", total: 500 },
    { status: "cancelled", total: 600 },
  ]);

  assert.equal(summary.ordersCount, 6);
  assert.equal(summary.deliveredOrders, 2);
  assert.equal(summary.totalSpent, 900);
});

test("keeps the most recent order date across statuses", () => {
  const summary = summarizeOrders([
    { status: "delivered", total: 10, createdAt: "2026-01-05T10:00:00.000Z" },
    { status: "cancelled", total: 20, createdAt: "2026-03-01T10:00:00.000Z" },
    { status: "pending", total: 30, createdAt: "2026-02-01T10:00:00.000Z" },
  ]);

  assert.equal(summary.lastOrderAt, "2026-03-01T10:00:00.000Z");
});

test("groups and summarizes orders per customer", () => {
  const summaries = summarizeOrdersByCustomer([
    { user: "customer-a", status: "delivered", total: 100, createdAt: "2026-01-01" },
    { user: "customer-a", status: "pending", total: 50, createdAt: "2026-02-01" },
    { user: "customer-b", status: "delivered", total: 300, createdAt: "2026-03-01" },
  ]);

  assert.equal(summaries.size, 2);
  assert.deepEqual(summaries.get("customer-a"), {
    ordersCount: 2,
    deliveredOrders: 1,
    totalSpent: 100,
    lastOrderAt: "2026-02-01",
  });
  assert.deepEqual(summaries.get("customer-b"), {
    ordersCount: 1,
    deliveredOrders: 1,
    totalSpent: 300,
    lastOrderAt: "2026-03-01",
  });
});

test("ignores orders without a customer reference", () => {
  const summaries = summarizeOrdersByCustomer([
    { user: null, status: "delivered", total: 100 },
    { status: "delivered", total: 200 },
    { user: "customer-a", status: "delivered", total: 300 },
  ]);

  assert.deepEqual([...summaries.keys()], ["customer-a"]);
  assert.equal(summaries.get("customer-a").totalSpent, 300);
});
