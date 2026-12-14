const { describe, it, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const { User, Role, Permission, init } = require("../index");
const UserModel = require("../src/models/users");
const RoleModel = require("../src/models/roles");
const PermissionModel = require("../src/models/permissions");

const makeId = () => new mongoose.Types.ObjectId();

describe("User Model & Security", () => {
  it("excludes password by default and strips it in JSON/object output", async () => {
    assert.equal(UserModel.schema.path("password").options.select, false);

    const userDoc = new UserModel({
      first_name: "Jane",
      last_name: "Doe",
      email: "JANE@Example.com",
      password: "plain-password",
    });

    // Run Mongoose pre-save hooks (hashes password, trims fields, lowercases email)
    await new Promise((resolve, reject) => {
      UserModel.schema.s.hooks.execPre("save", userDoc, (err) =>
        err ? reject(err) : resolve()
      );
    });

    assert.equal(userDoc.email, "jane@example.com");
    assert.notEqual(userDoc.password, "plain-password");
    assert.equal(await bcrypt.compare("plain-password", userDoc.password), true);
    assert.equal(userDoc.toJSON().password, undefined);
    assert.equal(userDoc.toObject().password, undefined);
  });
});

describe("RBAC Utilities", () => {
  const cleanups = [];
  const stub = (obj, method, impl) => {
    const original = obj[method];
    obj[method] = impl;
    cleanups.push(() => {
      obj[method] = original;
    });
  };

  afterEach(() => {
    while (cleanups.length) cleanups.pop()();
  });

  it("can() returns strict boolean false when user or role is missing", async () => {
    const userId = makeId().toString();

    stub(UserModel, "findById", () => ({
      populate: async () => null,
    }));
    assert.strictEqual(await User.can(userId, "edit_user"), false);

    stub(UserModel, "findById", () => ({
      populate: async () => ({ _id: userId, role: null }),
    }));
    assert.strictEqual(await User.can(userId, "edit_user"), false);

    stub(UserModel, "findById", () => ({
      populate: async () => ({
        _id: userId,
        role: { permissions: [{ name: "read_user" }, { name: "edit_user" }] },
      }),
    }));
    assert.strictEqual(await User.can(userId, "edit_user"), true);
    assert.strictEqual(await User.can(userId, "delete_user"), false);
  });

  it("getAllUser() populates role.permissions and sorts by createdAt", async () => {
    let capturedOptions;
    stub(UserModel, "paginate", async (_query, options) => {
      capturedOptions = options;
      return { docs: [] };
    });

    await User.getAllUser(2, 10);
    assert.deepEqual(capturedOptions.populate, {
      path: "role",
      populate: { path: "permissions" },
    });
    assert.deepEqual(capturedOptions.sort, { createdAt: -1 });
    assert.equal(capturedOptions.page, 2);
    assert.equal(capturedOptions.limit, 10);
  });

  it("searchUser() searches first_name, last_name, email and escapes regex", async () => {
    let capturedQuery;
    stub(UserModel, "paginate", async (query) => {
      capturedQuery = query;
      return { docs: [] };
    });

    await User.searchUser("a.b+c", 1, 5);
    assert.deepEqual(capturedQuery, {
      $or: [
        { first_name: { $regex: "a\\.b\\+c", $options: "i" } },
        { last_name: { $regex: "a\\.b\\+c", $options: "i" } },
        { email: { $regex: "a\\.b\\+c", $options: "i" } },
      ],
    });
  });

  it("updateUser() loads doc and calls save() instead of findByIdAndUpdate", async () => {
    const userId = makeId().toString();
    let saved = false;
    const fakeDoc = {
      _id: userId,
      first_name: "Old",
      save: async () => {
        saved = true;
        return fakeDoc;
      },
    };

    stub(UserModel, "findById", async () => fakeDoc);
    const updated = await User.updateUser(userId, {
      first_name: "New",
      password: "new-password",
    });

    assert.equal(saved, true);
    assert.equal(updated.first_name, "New");
    assert.equal(updated.password, "new-password");
  });

  it("createPermission and updatePermission support description and module", async () => {
    const permId = makeId().toString();
    stub(PermissionModel.prototype, "save", async function () {
      return this;
    });

    const created = await Permission.createPermission(
      "read_users",
      "Can read users",
      "Users"
    );
    assert.equal(created.name, "read_users");
    assert.equal(created.description, "Can read users");
    assert.equal(created.module, "Users");

    let updateArgs;
    stub(PermissionModel, "findByIdAndUpdate", async (id, payload, opts) => {
      updateArgs = { id, payload, opts };
      return { _id: id, ...payload };
    });

    await Permission.updatePermission(permId, "write_users", "Can write", "Users");
    assert.deepEqual(updateArgs.payload, {
      name: "write_users",
      description: "Can write",
      module: "Users",
    });
    assert.equal(updateArgs.opts.runValidators, true);
  });

  it("assignPermission & revokePermission handle ObjectIds and throw if missing", async () => {
    const roleId = makeId();
    const permId = makeId();
    const roleDoc = {
      _id: roleId,
      permissions: [],
      save: async () => roleDoc,
    };

    stub(RoleModel, "findById", async () => roleDoc);
    stub(PermissionModel, "findById", async () => ({ _id: permId }));

    await Permission.assignPermission(roleId, permId);
    assert.equal(roleDoc.permissions.length, 1);

    // Assigning again should not duplicate
    await Permission.assignPermission(roleId.toString(), permId.toString());
    assert.equal(roleDoc.permissions.length, 1);

    // Revoking with ObjectId should remove it
    await Permission.revokePermission(roleId, permId);
    assert.equal(roleDoc.permissions.length, 0);

    stub(PermissionModel, "findById", async () => null);
    await assert.rejects(
      () => Permission.assignPermission(roleId, permId),
      /Permission not found/
    );
  });

  it("deletePermission and deleteRole clean up dangling references", async () => {
    const permId = makeId().toString();
    const roleId = makeId().toString();
    let pulledFromRoles = false;
    let clearedFromUsers = false;

    stub(PermissionModel, "findByIdAndDelete", async () => ({ _id: permId }));
    stub(RoleModel, "updateMany", async (filter, update) => {
      assert.deepEqual(filter, { permissions: permId });
      assert.deepEqual(update, { $pull: { permissions: permId } });
      pulledFromRoles = true;
    });

    await Permission.deletePermission(permId);
    assert.equal(pulledFromRoles, true);

    stub(RoleModel, "findByIdAndDelete", async () => ({ _id: roleId }));
    stub(UserModel, "updateMany", async (filter, update) => {
      assert.deepEqual(filter, { role: roleId });
      assert.deepEqual(update, { $set: { role: null } });
      clearedFromUsers = true;
    });

    await Role.deleteRole(roleId);
    assert.equal(clearedFromUsers, true);
  });

  it("assignRole verifies both user and role exist", async () => {
    const userId = makeId().toString();
    const roleId = makeId().toString();

    stub(UserModel, "findById", async () => ({ _id: userId }));
    stub(RoleModel, "findById", async () => null);

    await assert.rejects(
      () => Role.assignRole(userId, roleId),
      /Role not found/
    );
  });

  it("init() validates URI and connects", async () => {
    await assert.rejects(() => init(""), /MONGO_URI is required/);

    let connectedUri = null;
    stub(mongoose, "connect", async (uri) => {
      connectedUri = uri;
      return mongoose;
    });

    await init("mongodb://127.0.0.1:27017/testdb");
    assert.equal(connectedUri, "mongodb://127.0.0.1:27017/testdb");
  });
});
