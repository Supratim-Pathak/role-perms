const mongoose = require("mongoose");

const assertValidId = (id, label = "ID") => {
  if (!id || !mongoose.isValidObjectId(id)) {
    throw new Error(`Invalid ${label}`);
  }
};

const assertNonEmptyString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${fieldName} is required and must be a non-empty string`);
  }
  return value.trim();
};

const escapeRegex = (value) => {
  if (typeof value !== "string") return "";
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const parsePagination = (page = 1, limit = 5) => {
  const parsedPage = Number.parseInt(page, 10);
  const parsedLimit = Number.parseInt(limit, 10);

  return {
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
    limit:
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 100)
        : 5,
  };
};

module.exports = {
  assertValidId,
  assertNonEmptyString,
  escapeRegex,
  parsePagination,
};
