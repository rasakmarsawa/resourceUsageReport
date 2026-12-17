import express from 'express';
import cors from 'cors';
import { initSchema } from '../db/schema';
import { aggregate } from '../services/aggregator';

initSchema();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());

app.get('/api/rekap', (_req, res) => {
  try {
    const data = aggregate();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal memuat rekap' });
  }
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});

export default app;
