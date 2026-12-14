const { assertNonEmptyString, assertValidId } = require("../utils/helpers");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateEmail = (email) => {
  const normalized = assertNonEmptyString(email, "Email").toLowerCase();
  if (!EMAIL_REGEX.test(normalized)) {
    throw new Error("Invalid email format");
  }
  return normalized;
};

const validateCreateUser = ({
  first_name,
  last_name,
  email,
  password,
  role,
}) => {
  const payload = {
    email: validateEmail(email),
  };

  if (first_name !== undefined) {
    if (typeof first_name !== "string") {
      throw new Error("First name must be a string");
    }
    payload.first_name = first_name.trim();
  }

  if (last_name !== undefined) {
    if (typeof last_name !== "string") {
      throw new Error("Last name must be a string");
    }
    payload.last_name = last_name.trim();
  }

  if (password !== undefined) {
    payload.password = assertNonEmptyString(password, "Password");
  }

  if (role !== undefined && role !== null) {
    assertValidId(role, "role ID");
    payload.role = role;
  }

  return payload;
};

const validateUpdateUser = ({
  first_name,
  last_name,
  email,
  password,
  role,
}) => {
  const payload = {};

  if (first_name !== undefined) {
    if (typeof first_name !== "string") {
      throw new Error("First name must be a string");
    }
    payload.first_name = first_name.trim();
  }

  if (last_name !== undefined) {
    if (typeof last_name !== "string") {
      throw new Error("Last name must be a string");
    }
    payload.last_name = last_name.trim();
  }

  if (email !== undefined) {
    payload.email = validateEmail(email);
  }

  if (password !== undefined) {
    payload.password = assertNonEmptyString(password, "Password");
  }

  if (role !== undefined) {
    if (role !== null) {
      assertValidId(role, "role ID");
    }
    payload.role = role;
  }

  if (Object.keys(payload).length === 0) {
    throw new Error("At least one field must be provided to update user");
  }

  return payload;
};

module.exports = {
  validateCreateUser,
  validateUpdateUser,
};
