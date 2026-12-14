const Role = require("../models/roles");
const User = require("../models/users");
const {
  assertValidId,
  escapeRegex,
  parsePagination,
} = require("./helpers");
const {
  validateCreateRole,
  validateUpdateRole,
} = require("../Validator/RoleValidator");

/**
 * Creates a new role with the given permissions.
 * Supports `(rolename, permissions)` or `({ name, permissions })`.
 */
const createRole = async (rolenameOrData, permissions = []) => {
  const input =
    rolenameOrData && typeof rolenameOrData === "object"
      ? rolenameOrData
      : { name: rolenameOrData, permissions };

  const payload = validateCreateRole(input);
  const roleData = new Role(payload);
  return await roleData.save();
};

/**
 * Deletes a role by ID and unassigns it from any users.
 * @param {string} id - The ID of the role.
 */
const deleteRole = async (id) => {
  assertValidId(id, "role ID");
  const deleted = await Role.findByIdAndDelete(id);
  if (deleted) {
    await User.updateMany({ role: id }, { $set: { role: null } });
  }
  return deleted;
};

/**
 * Updates a role by ID.
 * Supports `(id, rolename, permissions)` or `(id, { name, permissions })`.
 */
const updateRole = async (id, rolenameOrUpdates, permissions) => {
  assertValidId(id, "role ID");
  const input =
    rolenameOrUpdates && typeof rolenameOrUpdates === "object"
      ? rolenameOrUpdates
      : { name: rolenameOrUpdates, permissions };

  const payload = validateUpdateRole(input);
  return await Role.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
};

/**
 * Retrieves all roles with pagination.
 * @param {number} [page=1] - Current page number for pagination.
 * @param {number} [limit=5] - Limit for number of records.
 */
const getAllRole = async (page = 1, limit = 5) => {
  const pagination = parsePagination(page, limit);
  return await Role.paginate({}, {
    ...pagination,
    populate: "permissions",
    sort: { name: 1 },
  });
};

/**
 * Retrieves a single role by ID.
 * @param {string} id - The ID of the role.
 */
const getOneRole = async (id) => {
  assertValidId(id, "role ID");
  return await Role.findById(id).populate("permissions");
};

/**
 * Retrieves the permissions of a specific role.
 * @param {string} id - The ID of the role.
 */
const rolesPermission = async (id) => {
  assertValidId(id, "role ID");
  const role = await Role.findById(id).populate("permissions");
  if (!role) throw new Error("Role not found");
  return role.permissions;
};

/**
 * Assigns a role to a user.
 * @param {string} userId - The ID of the user.
 * @param {string} roleId - The ID of the role.
 */
const assignRole = async (userId, roleId) => {
  assertValidId(userId, "user ID");
  assertValidId(roleId, "role ID");

  const [user, role] = await Promise.all([
    User.findById(userId),
    Role.findById(roleId),
  ]);

  if (!user) throw new Error("User not found");
  if (!role) throw new Error("Role not found");

  user.role = roleId;
  await user.save();
  return user;
};

/**
 * Revokes a role from a user.
 * @param {string} userId - The ID of the user.
 */
const revokeRole = async (userId) => {
  assertValidId(userId, "user ID");
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  user.role = null;
  await user.save();
  return user;
};

/**
 * Searches roles by name.
 * @param {string} q - Query string for lookup.
 * @param {number} [page=1] - Current page number for pagination.
 * @param {number} [limit=5] - Limit for number of records.
 */
const searchRole = async (q = "", page = 1, limit = 5) => {
  const pagination = parsePagination(page, limit);
  const safeQuery = escapeRegex(q);

  return await Role.paginate(
    { name: { $regex: safeQuery, $options: "i" } },
    {
      ...pagination,
      populate: "permissions",
      sort: { createdAt: -1 },
    }
  );
};

module.exports = {
  createRole,
  deleteRole,
  updateRole,
  getAllRole,
  getOneRole,
  assignRole,
  revokeRole,
  rolesPermission,
  searchRole,
};
