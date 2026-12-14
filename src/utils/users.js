const User = require("../models/users");
const {
  assertValidId,
  assertNonEmptyString,
  escapeRegex,
  parsePagination,
} = require("./helpers");
const {
  validateCreateUser,
  validateUpdateUser,
} = require("../Validator/UserValidator");

/**
 * Creates a new user.
 * Supports `(first_name, last_name, email, password)` or `({ first_name, last_name, email, password, role })`.
 */
const createUser = async (firstNameOrData, last_name, email, password) => {
  const input =
    firstNameOrData && typeof firstNameOrData === "object"
      ? firstNameOrData
      : { first_name: firstNameOrData, last_name, email, password };

  const payload = validateCreateUser(input);
  const userData = new User(payload);
  return await userData.save();
};

/**
 * Deletes a user by ID.
 * @param {string} id - The ID of the user.
 */
const deleteUser = async (id) => {
  assertValidId(id, "user ID");
  return await User.findByIdAndDelete(id);
};

/**
 * Updates a user by ID via `.save()` so password hashing and schema hooks execute.
 * Supports `(id, first_name, last_name, email, password)` or `(id, updatesObject)`.
 */
const updateUser = async (
  id,
  firstNameOrUpdates,
  last_name,
  email,
  password
) => {
  assertValidId(id, "user ID");
  const input =
    firstNameOrUpdates && typeof firstNameOrUpdates === "object"
      ? firstNameOrUpdates
      : { first_name: firstNameOrUpdates, last_name, email, password };

  const payload = validateUpdateUser(input);
  const user = await User.findById(id);
  if (!user) return null;

  Object.assign(user, payload);
  return await user.save();
};

/**
 * Retrieves all users with pagination and populated role/permissions.
 * @param {number} [page=1] - Current page number for pagination.
 * @param {number} [limit=5] - Limit for number of records.
 */
const getAllUser = async (page = 1, limit = 5) => {
  const pagination = parsePagination(page, limit);
  return await User.paginate({}, {
    ...pagination,
    populate: {
      path: "role",
      populate: { path: "permissions" },
    },
    sort: { createdAt: -1 },
  });
};

/**
 * Retrieves a single user by ID.
 * @param {string} id - The ID of the user.
 */
const getOneUser = async (id) => {
  assertValidId(id, "user ID");
  return await User.findById(id).populate({
    path: "role",
    populate: { path: "permissions" },
  });
};

/**
 * Checks whether a user has a specific permission by name.
 * @param {string} id - The ID of the user.
 * @param {string} permission - The name of the permission.
 * @returns {Promise<boolean>}
 */
const can = async (id, permission) => {
  assertValidId(id, "user ID");
  const permName = assertNonEmptyString(permission, "Permission");

  const user = await User.findById(id).populate({
    path: "role",
    populate: {
      path: "permissions",
      select: "name",
    },
  });

  if (!user || !user.role || !Array.isArray(user.role.permissions)) {
    return false;
  }

  return user.role.permissions.some(
    (data) => data && data.name === permName
  );
};

/**
 * Searches users by first_name, last_name, or email.
 * @param {string} q - Query string for lookup.
 * @param {number} [page=1] - Current page number for pagination.
 * @param {number} [limit=5] - Limit for number of records.
 */
const searchUser = async (q = "", page = 1, limit = 5) => {
  const pagination = parsePagination(page, limit);
  const safeQuery = escapeRegex(q);
  const regex = { $regex: safeQuery, $options: "i" };

  return await User.paginate(
    {
      $or: [{ first_name: regex }, { last_name: regex }, { email: regex }],
    },
    {
      ...pagination,
      populate: {
        path: "role",
        populate: { path: "permissions" },
      },
      sort: { createdAt: -1 },
    }
  );
};

module.exports = {
  createUser,
  deleteUser,
  updateUser,
  getAllUser,
  getOneUser,
  can,
  searchUser,
};
