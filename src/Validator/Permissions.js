const { assertNonEmptyString } = require("../utils/helpers");

const validateCreatePermission = ({ name, description, module }) => {
  const payload = {
    name: assertNonEmptyString(name, "Permission name"),
    module: assertNonEmptyString(module, "Module"),
  };

  if (description !== undefined) {
    if (typeof description !== "string") {
      throw new Error("Description must be a string");
    }
    payload.description = description.trim();
  }

  return payload;
};

const validateUpdatePermission = ({ name, description, module }) => {
  const payload = {};

  if (name !== undefined) {
    payload.name = assertNonEmptyString(name, "Permission name");
  }
  if (description !== undefined) {
    if (typeof description !== "string") {
      throw new Error("Description must be a string");
    }
    payload.description = description.trim();
  }
  if (module !== undefined) {
    payload.module = assertNonEmptyString(module, "Module");
  }

  if (Object.keys(payload).length === 0) {
    throw new Error("At least one field must be provided to update permission");
  }

  return payload;
};

module.exports = {
  validateCreatePermission,
  validateUpdatePermission,
};
