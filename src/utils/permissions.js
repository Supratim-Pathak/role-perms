const Permissions = require("../models/permissions");
const Role = require("../models/roles");
const {
  assertValidId,
  escapeRegex,
  parsePagination,
} = require("./helpers");
const {
  validateCreatePermission,
  validateUpdatePermission,
} = require("../Validator/Permissions");

const normalizeCreateInput = (nameOrData, descriptionOrModule, maybeModule) => {
  if (nameOrData && typeof nameOrData === "object") {
    return nameOrData;
  }
  if (maybeModule !== undefined) {
    return {
      name: nameOrData,
      description: descriptionOrModule,
      module: maybeModule,
    };
  }
  return {
    name: nameOrData,
    module: descriptionOrModule,
  };
};

const normalizeUpdateInput = (nameOrUpdates, description, module) => {
  if (nameOrUpdates && typeof nameOrUpdates === "object") {
    return nameOrUpdates;
  }
  return {
    name: nameOrUpdates,
    description,
    module,
  };
};

/**
 * Creates a new permission.
 * Supports `(name, module)`, `(name, description, module)`, or `({ name, description, module })`.
 */
const createPermission = async (nameOrData, descriptionOrModule, maybeModule) => {
  const input = normalizeCreateInput(nameOrData, descriptionOrModule, maybeModule);
  const payload = validateCreatePermission(input);
  const permData = new Permissions(payload);
  return await permData.save();
};

/**
 * Deletes a permission by ID and removes it from any roles.
 * @param {string} id - The ID of the permission.
 */
const deletePermission = async (id) => {
  assertValidId(id, "permission ID");
  const deleted = await Permissions.findByIdAndDelete(id);
  if (deleted) {
    await Role.updateMany(
      { permissions: id },
      { $pull: { permissions: id } }
    );
  }
  return deleted;
};

/**
 * Updates a permission by ID.
 * Supports `(id, name)`, `(id, name, description, module)`, or `(id, { name, description, module })`.
 */
const updatePermission = async (id, nameOrUpdates, description, module) => {
  assertValidId(id, "permission ID");
  const payload = validateUpdatePermission(
    normalizeUpdateInput(nameOrUpdates, description, module)
  );
  return await Permissions.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
};

/**
 * Retrieves all permissions with pagination.
 * @param {number} [page=1] - Current page number for pagination.
 * @param {number} [limit=5] - Limit for number of records.
 */
const getAllPermission = async (page = 1, limit = 5) => {
  const pagination = parsePagination(page, limit);
  return await Permissions.paginate({}, {
    ...pagination,
    sort: { createdAt: -1 },
  });
};

/**
 * Searches permissions by name, description, or module.
 * @param {string} q - Query string for lookup.
 * @param {number} [page=1] - Current page number for pagination.
 * @param {number} [limit=5] - Limit for number of records.
 */
const searchPermission = async (q = "", page = 1, limit = 5) => {
  const pagination = parsePagination(page, limit);
  const safeQuery = escapeRegex(q);
  const regex = { $regex: safeQuery, $options: "i" };

  return await Permissions.paginate(
    { $or: [{ name: regex }, { description: regex }, { module: regex }] },
    {
      ...pagination,
      sort: { createdAt: -1 },
    }
  );
};

/**
 * Retrieves a single permission by ID.
 * @param {string} id - The ID of the permission.
 */
const getOnePermission = async (id) => {
  assertValidId(id, "permission ID");
  return await Permissions.findById(id);
};

/**
 * Assigns a permission to a role.
 * @param {string} roleId - The ID of the role.
 * @param {string} permissionId - The ID of the permission.
 */
const assignPermission = async (roleId, permissionId) => {
  assertValidId(roleId, "role ID");
  assertValidId(permissionId, "permission ID");

  const [role, permission] = await Promise.all([
    Role.findById(roleId),
    Permissions.findById(permissionId),
  ]);

  if (!role) throw new Error("Role not found");
  if (!permission) throw new Error("Permission not found");

  const alreadyAssigned = role.permissions.some(
    (perm) => perm.toString() === String(permissionId)
  );
  if (!alreadyAssigned) {
    role.permissions.push(permissionId);
    await role.save();
  }
  return role;
};

/**
 * Revokes a permission from a role.
 * @param {string} roleId - The ID of the role.
 * @param {string} permissionId - The ID of the permission.
 */
const revokePermission = async (roleId, permissionId) => {
  assertValidId(roleId, "role ID");
  assertValidId(permissionId, "permission ID");

  const role = await Role.findById(roleId);
  if (!role) throw new Error("Role not found");

  role.permissions = role.permissions.filter(
    (perm) => perm.toString() !== String(permissionId)
  );
  await role.save();
  return role;
};

module.exports = {
  createPermission,
  deletePermission,
  updatePermission,
  getAllPermission,
  getOnePermission,
  assignPermission,
  revokePermission,
  searchPermission,
};
