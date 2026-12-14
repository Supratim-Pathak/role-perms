const { assertNonEmptyString, assertValidId } = require("../utils/helpers");

const validatePermissionsList = (permissions) => {
  if (!Array.isArray(permissions)) {
    throw new Error("Permissions must be an array of permission IDs");
  }
  for (const permId of permissions) {
    assertValidId(permId, "permission ID");
  }
  return permissions;
};

const validateCreateRole = ({ name, permissions = [] }) => {
  return {
    name: assertNonEmptyString(name, "Role name"),
    permissions: validatePermissionsList(permissions),
  };
};

const validateUpdateRole = ({ name, permissions }) => {
  const payload = {};

  if (name !== undefined) {
    payload.name = assertNonEmptyString(name, "Role name");
  }
  if (permissions !== undefined) {
    payload.permissions = validatePermissionsList(permissions);
  }

  if (Object.keys(payload).length === 0) {
    throw new Error("At least one field must be provided to update role");
  }

  return payload;
};

module.exports = {
  validateCreateRole,
  validateUpdateRole,
};
