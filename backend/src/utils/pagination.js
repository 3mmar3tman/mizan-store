const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

const toPositiveInteger = (value, fallback) => {
  // Query parameters can arrive as arrays (e.g. ?page=1&page=2).
  const candidate = Array.isArray(value) ? value[0] : value;

  if (typeof candidate !== "string" && typeof candidate !== "number") {
    return fallback;
  }

  const parsed = Number(candidate);

  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  const integer = Math.trunc(parsed);

  return integer >= 1 ? integer : fallback;
};

const parsePagination = (query = {}) => {
  const page = toPositiveInteger(query.page, DEFAULT_PAGE);
  const limit = Math.min(
    MAX_LIMIT,
    toPositiveInteger(query.limit, DEFAULT_LIMIT)
  );

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

module.exports = {
  parsePagination,
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  MAX_LIMIT,
};
