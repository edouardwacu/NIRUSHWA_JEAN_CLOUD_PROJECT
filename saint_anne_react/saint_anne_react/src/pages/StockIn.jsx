import { useState, useEffect } from 'react';
import { stockInApi, productsApi } from '../api';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';

const today = () => new Date().toISOString().split('T')[0];
function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

const EMPTY = { Product_Id: '', Date: today(), Quantity: '', Unit_Price: '' };

export default function StockIn() {
  const toast = useToast();
  const [rows,     setRows]     = useState(null);
  const [products, setProducts] = useState([]);
  const [modal,    setModal]    = useState(null); // null | 'add' | rowObj
  const [form,     setForm]     = useState(EMPTY);
  const [saving,   setSaving]   = useState(false);
  const [usedHint, setUsedHint] = useState('');

  const load = async () => {
    const [si, pr] = await Promise.all([stockInApi.getAll(), productsApi.getAll()]);
    setRows(si.data || []);
    setProducts(pr.data || []);
  };
  useEffect(() => { load(); }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const totalPrice = () => {
    const q = parseFloat(form.Quantity) || 0;
    const p = parseFloat(form.Unit_Price) || 0;
    return q && p ? (q * p).toLocaleString() + ' RWF' : '';
  };

  const openAdd = () => {
    setModal('add');
    setForm(EMPTY);
    setUsedHint('');
  };

  const openEdit = (r) => {
    setModal(r);
    setForm({ Product_Id: r.ProductId, Date: r.Date?.split('T')[0] ?? today(), Quantity: r.Quantity, Unit_Price: r.Unit_Price });
    const used = parseFloat((parseFloat(r.Quantity) - parseFloat(r.remaining_qty)).toFixed(2));
    setUsedHint(used > 0 ? `⚠ ${used} kg already consumed from this batch. Minimum quantity: ${used} kg.` : '');
  };

  const closeModal = () => setModal(null);

  const save = async () => {
    const { Product_Id, Date: d, Quantity, Unit_Price } = form;
    if (!Product_Id || !d || !Quantity || !Unit_Price) return toast('All fields are required.', 'error');
    setSaving(true);
    const body = { Product_Id: parseInt(Product_Id), Date: d, Quantity: parseFloat(Quantity), Unit_Price: parseFloat(Unit_Price) };
    const data = modal === 'add'
      ? await stockInApi.create(body)
      : await stockInApi.update(modal.id, body);
    setSaving(false);
    if (data.success) { toast(modal === 'add' ? `${Quantity} kg added to stock.` : 'Record updated.'); closeModal(); load(); }
    else toast(data.message || 'Error', 'error');
  };

  const remove = async (r) => {
    const qty  = parseFloat(r.Quantity);
    const rem  = parseFloat(r.remaining_qty);
    const used = parseFloat((qty - rem).toFixed(2));
    if (used > 0) return toast(`Cannot delete — ${used} kg already consumed. Delete related stock-out records first.`, 'error');
    if (!window.confirm('Delete this stock-in record?')) return;
    const data = await stockInApi.remove(r.id);
    if (data.success) { toast('Record deleted.'); load(); }
    else toast(data.message || 'Error', 'error');
  };

  return (
    <div className="page">
      <div className="page-header">
        <div><h2>Stock In</h2><p>Record products bought and received</p></div>
        <button className="btn btn-primary" onClick={openAdd}>+ Record Purchase</button>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar"><h3>Stock-In Records</h3></div>
        {!rows ? (
          <div className="loading-center"><span className="spinner dark" /></div>
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <svg viewBox="0 0 24 24"><polyline points="8 17 12 21 16 17"/><line x1="12" y1="12" x2="12" y2="21"/></svg>
            <p>No purchases recorded yet.</p>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr><th>#</th><th>Product</th><th>Date</th><th>Bought (kg)</th><th>Remaining</th><th>Used (kg)</th><th>Unit Price</th><th>Total</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {rows.map(r => {
                const qty  = parseFloat(r.Quantity);
                const rem  = parseFloat(r.remaining_qty);
                const used = parseFloat((qty - rem).toFixed(2));
                const pct  = qty > 0 ? Math.round((rem / qty) * 100) : 0;
                const color = pct === 0 ? 'var(--red)' : pct < 30 ? 'var(--gold)' : 'var(--green)';
                return (
                  <tr key={r.id}>
                    <td className="mono" style={{ color: 'var(--ink3)' }}>{r.id}</td>
                    <td><strong>{r.Product_Name}</strong></td>
                    <td>{fmtDate(r.Date)}</td>
                    <td className="mono">{qty} kg</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem' }}>
                        <span className="mono" style={{ color, fontWeight: 600, minWidth: '3rem' }}>{rem} kg</span>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
                        </div>
                        <span style={{ fontSize: '.68rem', color: 'var(--ink3)', minWidth: '2.5rem' }}>{pct}%</span>
                      </div>
                    </td>
                    <td className="mono" style={{ color: 'var(--ink3)' }}>{used} kg</td>
                    <td className="mono">{Number(r.Unit_Price).toLocaleString()} RWF</td>
                    <td className="mono"><strong>{Number(r.Total_Price).toLocaleString()} RWF</strong></td>
                    <td>
                      <div className="actions">
                        <button className="btn btn-success btn-sm" onClick={() => openEdit(r)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => remove(r)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <Modal
          title={modal === 'add' ? 'Record Purchase' : 'Edit Purchase'}
          onClose={closeModal}
          actions={
            <>
              <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>
                {saving ? <span className="spinner" /> : 'Save'}
              </button>
            </>
          }
        >
          {usedHint && <div className="alert alert-warning">{usedHint}</div>}
          <div className="form-group">
            <label>Product</label>
            <select className="form-control" value={form.Product_Id} onChange={e => set('Product_Id', e.target.value)}>
              <option value="">Select product…</option>
              {products.map(p => <option key={p.ProductId} value={p.ProductId}>{p.Product_Name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Date</label>
            <input className="form-control" type="date" value={form.Date} onChange={e => set('Date', e.target.value)} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Quantity (kg)</label>
              <input className="form-control" type="number" min="0" step="0.01" placeholder="0" value={form.Quantity} onChange={e => set('Quantity', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Unit Price (RWF)</label>
              <input className="form-control" type="number" min="0" step="1" placeholder="0" value={form.Unit_Price} onChange={e => set('Unit_Price', e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label>Total Price</label>
            <input className="form-control" readOnly value={totalPrice()} placeholder="Auto-calculated" />
          </div>
        </Modal>
      )}
    </div>
  );
}
