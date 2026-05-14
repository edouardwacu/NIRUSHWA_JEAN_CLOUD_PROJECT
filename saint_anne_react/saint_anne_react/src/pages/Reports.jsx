import { useState } from 'react';
import { reportsApi } from '../api';
import { useToast } from '../hooks/useToast';

function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

const firstOfMonth = () => {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), 1).toISOString().split('T')[0];
};
const todayStr = () => new Date().toISOString().split('T')[0];

export default function Reports() {
  const toast = useToast();
  const [from, setFrom] = useState(firstOfMonth());
  const [to,   setTo]   = useState(todayStr());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    if (!from || !to) return toast('Please select both dates.', 'error');
    setLoading(true);
    const data = await reportsApi.stockStatus(from, to);
    setLoading(false);
    if (!data?.success) return toast(data?.message || 'Error generating report.', 'error');
    setReport(data);
  };

  return (
    <div className="page">
      <div className="page-header">
        <div><h2>Reports</h2><p>Stock status and spending for any period</p></div>
      </div>

      <div className="report-filters">
        <div className="form-group">
          <label>From Date</label>
          <input className="form-control" type="date" value={from} onChange={e => setFrom(e.target.value)} />
        </div>
        <div className="form-group">
          <label>To Date</label>
          <input className="form-control" type="date" value={to} onChange={e => setTo(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={generate} disabled={loading} style={{ alignSelf: 'flex-end', whiteSpace: 'nowrap' }}>
          {loading ? <span className="spinner" /> : 'Generate Report'}
        </button>
      </div>

      {report && (
        <>
          <div className="report-summary">
            <div className="card" style={{ padding: '1.25rem 1.5rem' }}>
              <div className="stat-label">Period</div>
              <div style={{ fontSize: '1rem', fontWeight: 600, fontFamily: 'Syne, sans-serif', marginTop: '.3rem' }}>
                {fmtDate(report.period?.from)} → {fmtDate(report.period?.to)}
              </div>
            </div>
            <div className="card" style={{ padding: '1.25rem 1.5rem' }}>
              <div className="stat-label">Total Amount Spent</div>
              <div className="stat-value gold" style={{ marginTop: '.3rem' }}>
                {Number(report.total_amount_spent).toLocaleString()} RWF
              </div>
            </div>
            <div className="card" style={{ padding: '1.25rem 1.5rem' }}>
              <div className="stat-label">Products Tracked</div>
              <div className="stat-value" style={{ marginTop: '.3rem' }}>{report.data?.length ?? 0}</div>
            </div>
          </div>

          <div className="table-wrap">
            <div className="table-toolbar"><h3>Stock Status by Product</h3></div>
            {report.data?.length === 0 ? (
              <div className="empty-state">
                <svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                <p>No data for this period.</p>
              </div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr><th>Product</th><th>Qty Bought (kg)</th><th>Amount Spent</th><th>Qty Used (kg)</th><th>Balance (kg)</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {report.data.map(r => {
                    const balance = parseFloat(r.balance_qty);
                    const badgeCls = balance > 0 ? 'badge-green' : balance === 0 ? 'badge-gold' : 'badge-red';
                    const label    = balance > 0 ? 'Available' : balance === 0 ? 'Empty' : 'Deficit';
                    return (
                      <tr key={r.ProductId}>
                        <td><strong>{r.Product_Name}</strong></td>
                        <td className="mono">{parseFloat(r.total_in_qty).toFixed(2)}</td>
                        <td className="mono">{Number(r.total_in_amount).toLocaleString()} RWF</td>
                        <td className="mono">{parseFloat(r.total_out_qty).toFixed(2)}</td>
                        <td className="mono"><strong style={{ color: balance > 0 ? 'var(--green)' : 'var(--red)' }}>{balance.toFixed(2)}</strong></td>
                        <td><span className={`badge ${badgeCls}`}>{label}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
