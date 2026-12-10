const test = require("node:test");
const assert = require("node:assert/strict");

const {
  parsePagination,
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  MAX_LIMIT,
} = require("../src/utils/pagination");

test("uses safe defaults when no query is provided", () => {
  assert.deepEqual(parsePagination(), {
    page: DEFAULT_PAGE,
    limit: DEFAULT_LIMIT,
    skip: 0,
  });
});

test("parses valid page and limit values", () => {
  assert.deepEqual(parsePagination({ page: "3", limit: "20" }), {
    page: 3,
    limit: 20,
    skip: 40,
  });

  assert.deepEqual(parsePagination({ page: 2, limit: 5 }), {
    page: 2,
    limit: 5,
    skip: 5,
  });
});

test("falls back to defaults for invalid or non-positive values", () => {
  for (const page of ["abc", "", "0", "-5", null, undefined, NaN, {}]) {
    assert.equal(parsePagination({ page }).page, DEFAULT_PAGE);
  }

  for (const limit of ["abc", "", "0", "-5", null, undefined, NaN, {}]) {
    assert.equal(parsePagination({ limit }).limit, DEFAULT_LIMIT);
  }
});

test("clamps limit to the maximum and never below the default floor", () => {
  assert.equal(parsePagination({ limit: "999" }).limit, MAX_LIMIT);
  assert.equal(parsePagination({ limit: "50" }).limit, MAX_LIMIT);
  assert.equal(parsePagination({ limit: "1" }).limit, 1);
});

test("truncates decimal values and uses the first array entry", () => {
  assert.equal(parsePagination({ page: "2.9" }).page, 2);
  assert.equal(parsePagination({ page: ["2", "3"] }).page, 2);
  assert.equal(parsePagination({ limit: ["7", "9"] }).limit, 7);
});
