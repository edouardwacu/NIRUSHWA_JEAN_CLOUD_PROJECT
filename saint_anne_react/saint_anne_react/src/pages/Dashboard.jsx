import { useState, useEffect } from 'react';
import { productsApi, stockInApi, stockOutApi, reportsApi } from '../api';

function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function Dashboard() {
  const [stats,  setStats]  = useState({ products: '—', in: '—', out: '—', spent: '—', month: '' });
  const [recent, setRecent] = useState(null);

  useEffect(() => {
    (async () => {
      const [prods, ins, outs] = await Promise.all([
        productsApi.getAll(), stockInApi.getAll(), stockOutApi.getAll(),
      ]);
      setStats(s => ({ ...s, products: prods.data?.length ?? 0, in: ins.data?.length ?? 0, out: outs.data?.length ?? 0 }));

      // Recent combined
      const allIns  = (ins.data  || []).map(r => ({ ...r, _type: 'in' }));
      const allOuts = (outs.data || []).map(r => ({ ...r, _type: 'out' }));
      const combined = [...allIns, ...allOuts].sort((a,b) => new Date(b.Date) - new Date(a.Date)).slice(0, 8);
      setRecent(combined);

      // Monthly spend
      const now = new Date();
      const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const to   = now.toISOString().split('T')[0];
      const rep  = await reportsApi.stockStatus(from, to);
      if (rep?.success) {
        const spent = Number(rep.total_amount_spent).toLocaleString();
        setStats(s => ({ ...s, spent: `${spent} RWF`, month: now.toLocaleString('default', { month: 'long', year: 'numeric' }) }));
      }
    })();
  }, []);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Dashboard</h2>
          <p>Stock overview for Ecole Primaire Sainte Anne</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Products</div>
          <div className="stat-value">{stats.products}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Stock-In Records</div>
          <div className="stat-value green">{stats.in}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Stock-Out Records</div>
          <div className="stat-value">{stats.out}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">This Month Spent</div>
          <div className="stat-value gold" style={{ fontSize: '1.2rem' }}>{stats.spent}</div>
          <div className="stat-sub">{stats.month}</div>
        </div>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar"><h3>Recent Stock Activity</h3></div>
        {!recent ? (
          <div className="loading-center"><span className="spinner dark" /></div>
        ) : recent.length === 0 ? (
          <div className="empty-state">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <p>No records yet. Start by adding stock-in entries.</p>
          </div>
        ) : (
          <table className="tbl">
            <thead><tr><th>Product</th><th>Type</th><th>Date</th><th>Quantity</th><th>Amount</th></tr></thead>
            <tbody>
              {recent.map((r, i) => (
                <tr key={i}>
                  <td>{r.Product_Name}</td>
                  <td><span className={`badge ${r._type === 'in' ? 'badge-green' : 'badge-gold'}`}>{r._type === 'in' ? 'Stock In' : 'Stock Out'}</span></td>
                  <td>{fmtDate(r.Date)}</td>
                  <td className="mono">{r.Quantity} kg</td>
                  <td className="mono">{r.Total_Price ? `${Number(r.Total_Price).toLocaleString()} RWF` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
