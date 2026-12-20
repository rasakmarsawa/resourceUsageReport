import { db } from '../db/connection';

export interface RecapRow {
  minggu_mulai: string;
  mesin: string;
  pemakaian_ton: string;
}

function mondayOf(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00Z');
  const day = d.getUTCDay();
  const offset = (day + 6) % 7;
  d.setUTCDate(d.getUTCDate() - offset);
  return d.toISOString().slice(0, 10);
}

export function aggregate(): RecapRow[] {
  const rows = db
    .prepare(
      `SELECT shift_business_date AS tanggal, mesin, jenis, jumlah
       FROM raw_data
       WHERE is_trial = 0`
    )
    .all() as {
      tanggal: string;
      mesin: string;
      jenis: string;
      jumlah: number;
    }[];

  const map = new Map<string, number>();
  for (const row of rows) {
    const net = row.jenis === 'RETUR' ? -row.jumlah : row.jumlah;
    const minggu = mondayOf(row.tanggal);
    const key = `${minggu}|${row.mesin}`;
    map.set(key, (map.get(key) ?? 0) + net);
  }

  const result: RecapRow[] = [];
  for (const [key, total] of map) {
    const [minggu, mesin] = key.split('|');
    result.push({
      minggu_mulai: minggu,
      mesin,
      pemakaian_ton: total.toFixed(3),
    });
  }

  result.sort((a, b) => {
    if (a.minggu_mulai !== b.minggu_mulai) {
      return a.minggu_mulai < b.minggu_mulai ? -1 : 1;
    }
    return a.mesin < b.mesin ? -1 : a.mesin > b.mesin ? 1 : 0;
  });

  return result;
}
