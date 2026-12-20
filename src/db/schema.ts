import { db } from './connection';

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS shift_period (
      shift_name TEXT PRIMARY KEY,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      is_yesterday INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS raw_data (
      no_bukti TEXT PRIMARY KEY,
      tanggal TEXT NOT NULL,
      jam TEXT NOT NULL,
      mesin TEXT NOT NULL,
      jenis TEXT NOT NULL,
      jumlah REAL NOT NULL,
      keterangan TEXT,
      is_trial INTEGER NOT NULL,
      shift_name TEXT NOT NULL,
      shift_start_time TEXT NOT NULL,
      shift_end_time TEXT NOT NULL,
      shift_business_date TEXT NOT NULL
    );
  `);

  seedShiftPeriod();
}

function seedShiftPeriod(): void {
  const count = db
    .prepare('SELECT COUNT(*) AS cnt FROM shift_period')
    .get() as { cnt: number };

  if (count.cnt > 0) {
    return;
  }

  const insert = db.prepare(
    'INSERT OR IGNORE INTO shift_period (shift_name, start_time, end_time, is_yesterday) VALUES (?, ?, ?, ?)'
  );

  const shifts: [string, string, string, number][] = [
    ['Shift 1', '07:00', '15:00', 0],
    ['Shift 2', '15:00', '23:00', 0],
    ['Shift 3', '23:00', '07:00', 1],
  ];

  const tx = db.transaction((rows: [string, string, string, number][]) => {
    for (const row of rows) {
      insert.run(row[0], row[1], row[2], row[3]);
    }
  });

  tx(shifts);
}
