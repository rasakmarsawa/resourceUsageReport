import { useEffect, useState, useCallback } from 'react';

interface RecapRow {
  minggu_mulai: string;
  mesin: string;
  pemakaian_ton: string;
}

const API_BASE = '/api';

const headerStyle: React.CSSProperties = { marginLeft: 0 };
const contentStyle: React.CSSProperties = { marginLeft: 0 };

export default function App() {
  const [data, setData] = useState<RecapRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/rekap`);
      if (!res.ok) throw new Error('Gagal memuat data rekap');
      const json: RecapRow[] = await res.json();
      setData(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const exportCsv = useCallback(() => {
    if (!data.length) return;
    const rows = ['minggu_mulai, mesin, pemakaian_ton'];
    for (const row of data) {
      rows.push(`${row.minggu_mulai}, ${row.mesin}, ${row.pemakaian_ton}`);
    }
    const csv = rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'rekap_pemakaian_bahan.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [data]);

  useEffect(() => {
    if (!data.length) return;
    const $ = (window as any).jQuery;
    const table = $('#rekapTable').DataTable({
      destroy: true,
      ordering: true,
      searching: true,
      paging: true,
      pageLength: 10,
      order: [[0, 'asc'], [1, 'asc']],
      columnDefs: [{ className: 'text-right', targets: [2] }],
    });
    return () => {
      try {
        table.destroy();
      } catch {}
    };
  }, [data]);

  return (
    <div className="wrapper">
      <nav className="main-header navbar navbar-expand navbar-white navbar-light" style={headerStyle}>
        <div className="container-fluid">
          <div className="navbar-brand">Rekap Pemakaian Bahan</div>
          <div className="navbar-nav ml-auto">
            <button
              className="btn btn-success btn-sm"
              onClick={exportCsv}
              disabled={!data.length || loading}
              style={{ marginRight: '1rem' }}
            >
              Export CSV
            </button>
          </div>
        </div>
      </nav>

      <div className="content-wrapper" style={contentStyle}>
        <div className="content-header">
          <div className="container-fluid">
            <div className="row mb-2">
              <div className="col-sm-6">
                <h1 className="m-0">Rekap Pemakaian Bahan Mingguan per Mesin</h1>
              </div>
            </div>
          </div>
        </div>

        <section className="content">
          <div className="container-fluid">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Data Rekap Mingguan per Mesin</h3>
              </div>
              <div className="card-body">
                {error && <div className="alert alert-danger">{error}</div>}
                {loading && !error && <div className="alert alert-info">Memuat data...</div>}
                {!loading && !error && (
                  <>
                    <table
                      id="rekapTable"
                      className="table table-bordered table-striped dataTable"
                      width="100%"
                    >
                      <thead>
                        <tr>
                          <th>Minggu Mulai</th>
                          <th>Mesin</th>
                          <th>Pemakaian (ton)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.map((row) => (
                          <tr key={`${row.minggu_mulai}-${row.mesin}`}>
                            <td>{row.minggu_mulai}</td>
                            <td>{row.mesin}</td>
                            <td className="text-right">{row.pemakaian_ton}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
