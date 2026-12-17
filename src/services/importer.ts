import { db } from '../db/connection';
import fs from 'fs';

export interface RawRow {
  no_bukti: string;
  tanggal: string;
  jam: string;
  mesin: string;
  jenis: string;
  jumlah: number;
  keterangan: string | null;
  is_trial: number;
  shift_name: string;
  shift_start_time: string;
  shift_end_time: string;
  shift_business_date: string;
}

const REQUIRED_COLUMNS = [
  'no_bukti',
  'tanggal',
  'jam',
  'mesin',
  'jenis',
  'jumlah',
  'keterangan',
];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

export interface ShiftRule {
  shift_name: string;
  start_time: string;
  end_time: string;
  is_yesterday: number;
}

function loadShiftRules(): ShiftRule[] {
  return db.prepare('SELECT * FROM shift_period').all() as ShiftRule[];
}

function isTrial(keterangan: string | null | undefined): number {
  if (!keterangan) return 0;
  return /trial/i.test(keterangan) ? 1 : 0;
}

function subtractDay(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function validateRow(row: Record<string, unknown>, lineNo: number): void {
  const requiredNonEmpty = REQUIRED_COLUMNS.filter((c) => c !== 'keterangan');
  for (const col of requiredNonEmpty) {
    if (!(col in row) || row[col] === undefined || row[col] === null || row[col] === '') {
      throw new Error(`Baris ke-${lineNo}: kolom wajib '${col}' kosong atau hilang`);
    }
  }
  if (!DATE_RE.test(String(row.tanggal))) {
    throw new Error(`Baris ke-${lineNo}: format tanggal '${row.tanggal}' tidak valid (YYYY-MM-DD)`);
  }
  if (!TIME_RE.test(String(row.jam))) {
    throw new Error(`Baris ke-${lineNo}: format jam '${row.jam}' tidak valid (HH:MM)`);
  }
  const jumlah = Number(row.jumlah);
  if (!Number.isFinite(jumlah)) {
    throw new Error(`Baris ke-${lineNo}: jumlah '${row.jumlah}' bukan angka valid`);
  }
}

function mapShift(
  jam: string,
  tanggal: string,
  rules: ShiftRule[]
): {
  shift_name: string;
  shift_start_time: string;
  shift_end_time: string;
  shift_business_date: string;
} {
  for (const rule of rules) {
    const isShift3 = rule.shift_name === 'Shift 3';
    let matched = false;
    if (isShift3) {
      matched = jam >= rule.start_time || jam < rule.end_time;
    } else {
      matched = jam >= rule.start_time && jam < rule.end_time;
    }
    if (!matched) continue;

    let businessDate = tanggal;
    if (rule.is_yesterday === 1 && jam < rule.end_time) {
      businessDate = subtractDay(tanggal);
    }

    return {
      shift_name: rule.shift_name,
      shift_start_time: rule.start_time,
      shift_end_time: rule.end_time,
      shift_business_date: businessDate,
    };
  }
  throw new Error(`Jam '${jam}' tidak cocok dengan shift manapun`);
}

function parseCsv(csvPath: string): RawRow[] {
  if (!fs.existsSync(csvPath)) {
    throw new Error(`File input tidak ditemukan: ${csvPath}`);
  }
  const text = fs.readFileSync(csvPath, 'utf-8');
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) {
    throw new Error('File CSV kosong');
  }
  const header = lines[0].split(',').map((h) => h.trim());
  for (const col of REQUIRED_COLUMNS) {
    if (!header.includes(col)) {
      throw new Error(`Header CSV tidak memiliki kolom wajib: ${col}`);
    }
  }
  const rules = loadShiftRules();
  const seen = new Set<string>();
  const rows: RawRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map((v) => v.trim());
    const row: Record<string, unknown> = {};
    for (let j = 0; j < header.length; j++) {
      row[header[j]] = values[j] !== undefined ? values[j] : '';
    }
    validateRow(row, i + 1);
    const noBukti = String(row.no_bukti);
    if (seen.has(noBukti)) continue;
    seen.add(noBukti);

    const jumlah = Number(row.jumlah);
    const keterangan: string | null =
      row.keterangan === undefined || row.keterangan === null || row.keterangan === ''
        ? null
        : String(row.keterangan);
    const mapped = mapShift(String(row.jam), String(row.tanggal), rules);

    rows.push({
      no_bukti: noBukti,
      tanggal: String(row.tanggal),
      jam: String(row.jam),
      mesin: String(row.mesin),
      jenis: String(row.jenis),
      jumlah,
      keterangan,
      is_trial: isTrial(keterangan),
      shift_name: mapped.shift_name,
      shift_start_time: mapped.shift_start_time,
      shift_end_time: mapped.shift_end_time,
      shift_business_date: mapped.shift_business_date,
    });
  }
  return rows;
}

export async function importCsv(csvPath: string): Promise<{ inserted: number; total: number }> {
  const rows = parseCsv(csvPath);

  const insert = db.prepare(
    `INSERT OR IGNORE INTO raw_data
      (no_bukti, tanggal, jam, mesin, jenis, jumlah, keterangan, is_trial, shift_name, shift_start_time, shift_end_time, shift_business_date)
      VALUES (@no_bukti, @tanggal, @jam, @mesin, @jenis, @jumlah, @keterangan, @is_trial, @shift_name, @shift_start_time, @shift_end_time, @shift_business_date)`
  );

  let inserted = 0;
  const tx = db.transaction((r: RawRow[]) => {
    for (const row of r) {
      const info = insert.run(row);
      if (info.changes > 0) inserted++;
    }
  });
  tx(rows);

  return { inserted, total: rows.length };
}
