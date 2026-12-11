import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/**
 * Database Configuration & Connection
 * --------------------------------------------------------------------------
 * Local SQLite file path can be customized via DB_PATH in your .env file.
 * Defaults to ./database/campus_complaints.db inside the project root.
 *
 * Note for local MySQL migration:
 * If adapting for MySQL (mysql2/promise), configure DB_HOST, DB_USER,
 * DB_PASSWORD, and DB_NAME in .env and replace DatabaseSync with a mysql2 pool.
 */
const configuredPath = process.env.DB_PATH?.trim() || './database/campus_complaints.db';
const resolvedDbPath = path.resolve(process.cwd(), configuredPath);
const dbDir = path.dirname(resolvedDbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new DatabaseSync(resolvedDbPath);

export function initializeDatabase(): void {
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  const schemaPath = path.resolve(process.cwd(), 'database', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  db.exec(schemaSql);

  // Sync configured ADMIN_EMAIL if provided via environment variables
  const envAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (envAdminEmail) {
    db.prepare(
      "UPDATE users SET email = ? WHERE id = 1 AND role = 'admin'"
    ).run(envAdminEmail);
  }
}
