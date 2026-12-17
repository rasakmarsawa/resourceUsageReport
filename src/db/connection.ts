import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/database.sqlite');

export const db: InstanceType<typeof Database> = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
