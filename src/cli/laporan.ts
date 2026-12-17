import { importCsv } from '../services/importer';
import { aggregate } from '../services/aggregator';
import { initSchema } from '../db/schema';
import fs from 'fs';

function main(): void {
  const inputCsv = process.argv[2];
  const outputCsv = process.argv[3];

  if (!inputCsv || !outputCsv) {
    console.error('Usage: npm run laporan <input.csv> <output.csv>');
    process.exit(1);
  }

  initSchema();

  importCsv(inputCsv)
    .then((result) => {
      const rows = aggregate();
      const outDir = pathDirname(outputCsv);
      if (outDir && !fs.existsSync(outDir)) {
        fs.mkdirSync(outDir, { recursive: true });
      }
      const lines = ['minggu_mulai, mesin, pemakaian_ton'];
      for (const row of rows) {
        lines.push(`${row.minggu_mulai}, ${row.mesin}, ${row.pemakaian_ton}`);
      }
      fs.writeFileSync(outputCsv, lines.join('\n') + '\n', 'utf-8');
      console.log(`Laporan ditulis ke ${outputCsv} (${rows.length} baris, disimpan ${result.inserted}/${result.total})`);
    })
    .catch((err: Error) => {
      console.error(err.message);
      process.exit(1);
    });
}

function pathDirname(filePath: string): string {
  const parts = filePath.split(/[\\/]/);
  parts.pop();
  return parts.join('/');
}

main();
