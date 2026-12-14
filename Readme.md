# max-rbac

[![npm version](https://img.shields.io/npm/v/max-rbac.svg)](https://www.npmjs.com/package/max-rbac)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A **Role-Based Access Control (RBAC)** package for Node.js applications using **MongoDB** and **Mongoose**. Manage users, roles, and permissions with built-in input validation, password hashing, and pagination.

---

## Features

- Manage **Users**, **Roles**, and **Permissions** with Mongoose schemas and `mongoose-paginate-v2`.
- Automatic **bcrypt** password hashing with `password` excluded from queries and JSON serialization by default.
- Input validation (ObjectIds, emails, required fields) and regex-safe search.
- Reference cleanup when deleting roles or permissions.
- Simple permission check helper (`User.can(userId, permissionName)`).

---

## Installation

```bash
npm install max-rbac mongoose
```

> `mongoose` (`^8.9.5`) is a peer dependency so the package shares your application's Mongoose connection and model registry.

---

## Quick Start (Express + MongoDB)

```javascript
const express = require("express");
const { init, User, Role, Permission } = require("max-rbac");

const app = express();
const port = 3000;

async function start() {
  await init("mongodb://127.0.0.1:27017/my_app");

  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
}

start().catch(console.error);
```

> If your app already calls `mongoose.connect(...)`, you don't need to call `init()` again—`init()` is also safe to call when already connected.

---

## API Reference

All modules are exported from `max-rbac`:

```javascript
const { User, Role, Permission, init } = require("max-rbac");
```

### User (`User.*`)

- `User.createUser(first_name, last_name, email, password)` or `User.createUser({ first_name, last_name, email, password, role })`
- `User.updateUser(id, updatesObject)` or `User.updateUser(id, first_name, last_name, email, password)`
- `User.deleteUser(id)`
- `User.getAllUser(page = 1, limit = 5)` — paginated, populates `role` and `role.permissions`
- `User.getOneUser(id)` — populates `role` and `role.permissions`
- `User.searchUser(q, page = 1, limit = 5)` — searches `first_name`, `last_name`, and `email`
- `User.can(userId, permissionName)` — returns `Promise<boolean>`

```javascript
const user = await User.createUser("John", "Doe", "john@example.com", "securepassword");
const allowed = await User.can(user._id, "read_users"); // false until a role with that permission is assigned
```

### Role (`Role.*`)

- `Role.createRole(name, permissions = [])` or `Role.createRole({ name, permissions })`
- `Role.updateRole(id, name, permissions)` or `Role.updateRole(id, { name, permissions })`
- `Role.deleteRole(id)` — deletes the role and unassigns it from users
- `Role.getAllRole(page = 1, limit = 5)`
- `Role.getOneRole(id)`
- `Role.rolesPermission(id)` — returns the role's populated permissions array
- `Role.assignRole(userId, roleId)`
- `Role.revokeRole(userId)`
- `Role.searchRole(q, page = 1, limit = 5)`

```javascript
const adminRole = await Role.createRole("Admin", [perm._id]);
await Role.assignRole(user._id, adminRole._id);
```

### Permission (`Permission.*`)

- `Permission.createPermission(name, module)` or `Permission.createPermission(name, description, module)` or `Permission.createPermission({ name, description, module })`
- `Permission.updatePermission(id, name, description, module)` or `Permission.updatePermission(id, { name, description, module })`
- `Permission.deletePermission(id)` — deletes the permission and pulls it from any roles
- `Permission.getAllPermission(page = 1, limit = 5)`
- `Permission.getOnePermission(id)`
- `Permission.searchPermission(q, page = 1, limit = 5)` — searches `name`, `description`, and `module`
- `Permission.assignPermission(roleId, permissionId)`
- `Permission.revokePermission(roleId, permissionId)`

```javascript
const perm = await Permission.createPermission("read_users", "Can read user data", "User Management");
```

---

## Testing

```bash
npm test
```

---

## License

[MIT](LICENSE)
