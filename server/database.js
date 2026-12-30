const fs = require("fs");
const path = require("path");
const initSqlJs = require("sql.js");
const { openPostgres } = require("./pg-database");

function resolveDataDir() {
  return process.env.DATA_DIR || path.join(__dirname, "..", "data");
}

function storageMode() {
  return process.env.DATABASE_URL ? "postgres" : "ephemeral-sqlite";
}

async function openSqlite() {
  const DATA_DIR = resolveDataDir();
  const DB_FILE = path.join(DATA_DIR, "gantryvane.sqlite");
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const SQL = await initSqlJs();

  const db = fs.existsSync(DB_FILE)
    ? new SQL.Database(fs.readFileSync(DB_FILE))
    : new SQL.Database();

  db.run("PRAGMA foreign_keys = ON");

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      workspace TEXT NOT NULL,
      department TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS company_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      company TEXT NOT NULL,
      representative TEXT NOT NULL,
      email TEXT NOT NULL,
      position TEXT,
      authorization_contact TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      details TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  const userColumns = db.exec("PRAGMA table_info(users)");
  const columnNames = userColumns.length
    ? userColumns[0].values.map(row => row[1])
    : [];

  if (columnNames.includes("portal") && !columnNames.includes("workspace")) {
    db.run("ALTER TABLE users RENAME COLUMN portal TO workspace");
  }

  function save() {
    const tempFile = DB_FILE + ".tmp";
    fs.writeFileSync(tempFile, Buffer.from(db.export()));
    fs.renameSync(tempFile, DB_FILE);
  }

  save();
  db.engine = "sqlite";

  return { db, save, storage: "ephemeral-sqlite" };
}

async function openDatabase() {
  if (!process.env.DATABASE_URL) {
    if (process.env.RENDER || process.env.NODE_ENV === "production") {
      console.warn("DATABASE_URL is not set. Using ephemeral sql.js storage. Render free tier wipes local files on restart, so accounts and AI World data will not survive a redeploy.");
    }
    return openSqlite();
  }

  const db = await openPostgres(process.env.DATABASE_URL);
  db.engine = "postgres";
  db.run("PRAGMA foreign_keys = ON");
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      workspace TEXT NOT NULL,
      department TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS company_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      company TEXT NOT NULL,
      representative TEXT NOT NULL,
      email TEXT NOT NULL,
      position TEXT,
      authorization_contact TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      details TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  const userColumns = db.exec("PRAGMA table_info(users)");
  const columnNames = userColumns.length
    ? userColumns[0].values.map(row => row[1])
    : [];

  if (columnNames.includes("portal") && !columnNames.includes("workspace")) {
    db.run("ALTER TABLE users RENAME COLUMN portal TO workspace");
  }

  return {
    db,
    save() {},
    storage: "postgres"
  };
}

module.exports = { openDatabase, storageMode };
