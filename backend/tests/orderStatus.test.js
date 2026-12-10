const test = require("node:test");
const assert = require("node:assert/strict");

const {
  ORDER_STATUSES,
  isOrderStatus,
  getAllowedNextStatuses,
  canTransition,
} = require("../src/utils/orderStatus");

test("exposes exactly the six supported order statuses", () => {
  assert.deepEqual(ORDER_STATUSES, [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ]);

  for (const status of ORDER_STATUSES) {
    assert.equal(isOrderStatus(status), true);
  }

  assert.equal(isOrderStatus("refunded"), false);
});

test("allows only the forward admin transitions", () => {
  assert.equal(canTransition("pending", "confirmed"), true);
  assert.equal(canTransition("confirmed", "processing"), true);
  assert.equal(canTransition("processing", "shipped"), true);
  assert.equal(canTransition("shipped", "delivered"), true);
});

test("never allows cancelling or moving back to pending via admin transitions", () => {
  for (const from of ORDER_STATUSES) {
    assert.equal(canTransition(from, "cancelled"), false);
    assert.equal(canTransition(from, "pending"), false);

    const allowed = getAllowedNextStatuses(from);

    assert.equal(allowed.includes("cancelled"), false);
    assert.equal(allowed.includes("pending"), false);
  }
});

test("rejects skipped, reversed, and same-state transitions", () => {
  assert.equal(canTransition("pending", "processing"), false);
  assert.equal(canTransition("confirmed", "pending"), false);
  assert.equal(canTransition("pending", "pending"), false);
  assert.equal(canTransition("delivered", "delivered"), false);
  assert.equal(canTransition("cancelled", "confirmed"), false);
});

test("terminal and unknown statuses have no forward transitions", () => {
  assert.deepEqual(getAllowedNextStatuses("delivered"), []);
  assert.deepEqual(getAllowedNextStatuses("cancelled"), []);
  assert.deepEqual(getAllowedNextStatuses("unknown"), []);

  assert.equal(canTransition("delivered", "confirmed"), false);
  assert.equal(canTransition("unknown", "confirmed"), false);
});
