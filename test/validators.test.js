const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const {
  assertValidId,
  assertNonEmptyString,
  escapeRegex,
  parsePagination,
} = require("../src/utils/helpers");
const {
  validateCreatePermission,
  validateUpdatePermission,
} = require("../src/Validator/Permissions");
const {
  validateCreateRole,
  validateUpdateRole,
} = require("../src/Validator/RoleValidator");
const {
  validateCreateUser,
  validateUpdateUser,
} = require("../src/Validator/UserValidator");

const VALID_ID = new mongoose.Types.ObjectId().toString();

describe("Helpers & Validators", () => {
  it("validates ObjectIds and throws on invalid IDs", () => {
    assert.doesNotThrow(() => assertValidId(VALID_ID, "user ID"));
    assert.throws(() => assertValidId("bad-id", "user ID"), /Invalid user ID/);
    assert.throws(() => assertValidId("", "role ID"), /Invalid role ID/);
  });

  it("escapes special regex characters safely", () => {
    assert.equal(escapeRegex("john.doe+(admin)?"), "john\\.doe\\+\\(admin\\)\\?");
    assert.equal(escapeRegex(null), "");
  });

  it("normalizes pagination defaults and bounds", () => {
    assert.deepEqual(parsePagination(), { page: 1, limit: 5 });
    assert.deepEqual(parsePagination(-3, 500), { page: 1, limit: 100 });
    assert.deepEqual(parsePagination("2", "20"), { page: 2, limit: 20 });
  });

  it("requires non-empty strings", () => {
    assert.equal(assertNonEmptyString("  admin  ", "Name"), "admin");
    assert.throws(() => assertNonEmptyString("   ", "Name"), /Name is required/);
  });

  it("validates permission payloads", () => {
    assert.deepEqual(
      validateCreatePermission({
        name: " read_users ",
        description: " Can read ",
        module: " Users ",
      }),
      { name: "read_users", description: "Can read", module: "Users" }
    );
    assert.throws(
      () => validateUpdatePermission({}),
      /At least one field must be provided/
    );
  });

  it("validates role payloads", () => {
    assert.deepEqual(
      validateCreateRole({ name: " Admin ", permissions: [VALID_ID] }),
      { name: "Admin", permissions: [VALID_ID] }
    );
    assert.throws(
      () => validateCreateRole({ name: "Admin", permissions: ["invalid"] }),
      /Invalid permission ID/
    );
    assert.throws(
      () => validateUpdateRole({}),
      /At least one field must be provided/
    );
  });

  it("validates user payloads and email format", () => {
    assert.deepEqual(
      validateCreateUser({
        first_name: " John ",
        last_name: " Doe ",
        email: " JOHN@EXAMPLE.COM ",
        password: "secret",
      }),
      {
        first_name: "John",
        last_name: "Doe",
        email: "john@example.com",
        password: "secret",
      }
    );
    assert.throws(
      () => validateCreateUser({ email: "not-an-email", password: "secret" }),
      /Invalid email format/
    );
    assert.throws(
      () => validateUpdateUser({}),
      /At least one field must be provided/
    );
  });
});
