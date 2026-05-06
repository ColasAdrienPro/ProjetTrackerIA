import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

let db: Database.Database | null = null;

function getDbPath() {
  const dir = path.join(process.cwd(), ".data");
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, "devtrack.sqlite");
}

function loadSchemaSql(): string {
  const schemaPath = path.join(process.cwd(), "..", "server", "schema.sql");
  return fs.readFileSync(schemaPath, "utf8");
}

export function getDb() {
  if (!db) {
    db = new Database(getDbPath());
    db.pragma("journal_mode = WAL");
    db.exec(loadSchemaSql());
  }
  return db;
}

