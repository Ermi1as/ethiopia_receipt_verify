"use strict";
// Small JSON-file database with atomic writes. Good for one server instance.
const fs = require("fs");
const path = require("path");

function createStore(dir) {
  const file = path.join(dir, "db.json");
  fs.mkdirSync(dir, { recursive: true });
  let db = { users: {}, logs: [] };
  if (fs.existsSync(file)) db = JSON.parse(fs.readFileSync(file, "utf8")); // fail loudly, never wipe
  return {
    db,
    save() {
      fs.writeFileSync(file + ".tmp", JSON.stringify(db), { mode: 0o600 });
      fs.renameSync(file + ".tmp", file);
    }
  };
}

module.exports = { createStore };
