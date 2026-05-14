import { useState, useEffect } from 'react';
import { stockOutApi, productsApi } from '../api';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';

const today = () => new Date().toISOString().split('T')[0];
function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
const EMPTY = { Product_Id: '', Date: today(), Quantity: '' };

export default function StockOut() {
  const toast = useToast();
  const [rows,      setRows]      = useState(null);
  const [products,  setProducts]  = useState([]);
  const [balMap,    setBalMap]    = useState({});
  const [modal,     setModal]     = useState(null);
  const [form,      setForm]      = useState(EMPTY);
  const [balance,   setBalance]   = useState(null);  // live balance for selected product
  const [balLoading,setBalLoading]= useState(false);
  const [saving,    setSaving]    = useState(false);

  const load = async () => {
    const [so, pr] = await Promise.all([stockOutApi.getAll(), productsApi.getAll()]);
    setRows(so.data || []);
    setProducts(pr.data || []);
    // Fetch balance for each unique product in the list
    const uids = [...new Set((so.data || []).map(r => r.ProductId))];
    const entries = await Promise.all(uids.map(async pid => {
      const b = await stockOutApi.balance(pid);
      return [pid, b?.success ? b.balance : null];
    }));
    setBalMap(Object.fromEntries(entries));
  };
  useEffect(() => { load(); }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const fetchLiveBalance = async (productId) => {
    if (!productId) { setBalance(null); return; }
    setBalLoading(true);
    const data = await stockOutApi.balance(productId);
    setBalLoading(false);
    setBalance(data?.success ? data : null);
  };

  const handleProductChange = (pid) => {
    set('Product_Id', pid);
    fetchLiveBalance(pid);
  };

  const openAdd = () => {
    setModal('add'); setForm(EMPTY); setBalance(null);
  };
  const openEdit = (r) => {
    setModal(r);
    setForm({ Product_Id: r.ProductId, Date: r.Date?.split('T')[0] ?? today(), Quantity: r.Quantity });
    fetchLiveBalance(r.ProductId);
  };
  const closeModal = () => { setModal(null); setBalance(null); };

  const qtyExceedsBalance = () => {
    if (!balance || !form.Quantity) return false;
    return parseFloat(form.Quantity) > balance.balance;
  };

  const save = async () => {
    const { Product_Id, Date: d, Quantity } = form;
    if (!Product_Id || !d || !Quantity) return toast('All fields are required.', 'error');
    if (qtyExceedsBalance()) return toast(`Only ${balance.balance} kg available.`, 'error');
    setSaving(true);
    const body = { Product_Id: parseInt(Product_Id), Date: d, Quantity: parseFloat(Quantity) };
    const data = modal === 'add'
      ? await stockOutApi.create(body)
      : await stockOutApi.update(modal.id, body);
    setSaving(false);
    if (data.success) {
      const msg = modal === 'add'
        ? `${Quantity} kg recorded. Remaining: ${data.remaining_balance} kg`
        : `Updated. Remaining: ${data.remaining_balance} kg`;
      toast(msg);
      closeModal();
      load();
    } else {
      toast(data.message || 'Error', 'error');
    }
  };

  const remove = async (r) => {
    if (!window.confirm(`Delete this record?\n${r.Quantity} kg will be restored back to "${r.Product_Name}" stock.`)) return;
    const data = await stockOutApi.remove(r.id);
    if (data.success) { toast(`Deleted. ${data.qty_restored} kg restored to stock.`); load(); }
    else toast(data.message || 'Error', 'error');
  };

  return (
    <div className="page">
      <div className="page-header">
        <div><h2>Stock Out</h2><p>Record products used in the kitchen</p></div>
        <button className="btn btn-primary" onClick={openAdd}>+ Record Usage</button>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar"><h3>Stock-Out Records</h3></div>
        {!rows ? (
          <div className="loading-center"><span className="spinner dark" /></div>
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <svg viewBox="0 0 24 24"><polyline points="8 7 12 3 16 7"/><line x1="12" y1="21" x2="12" y2="3"/></svg>
            <p>No usage recorded yet.</p>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr><th>#</th><th>Product</th><th>Date</th><th>Qty Used (kg)</th><th>Current Balance</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {rows.map(r => {
                const bal = balMap[r.ProductId];
                return (
                  <tr key={r.id}>
                    <td className="mono" style={{ color: 'var(--ink3)' }}>{r.id}</td>
                    <td><strong>{r.Product_Name}</strong></td>
                    <td>{fmtDate(r.Date)}</td>
                    <td className="mono">{r.Quantity} kg</td>
                    <td>
                      {bal != null
                        ? <span className="mono" style={{ color: bal > 0 ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>{bal} kg</span>
                        : <span style={{ color: 'var(--ink3)' }}>—</span>}
                    </td>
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
          title={modal === 'add' ? 'Record Usage' : 'Edit Usage'}
          onClose={closeModal}
          actions={
            <>
              <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={saving || qtyExceedsBalance()}>
                {saving ? <span className="spinner" /> : 'Save'}
              </button>
            </>
          }
        >
          <div className="form-group">
            <label>Product</label>
            <select className="form-control" value={form.Product_Id} onChange={e => handleProductChange(e.target.value)}>
              <option value="">Select product…</option>
              {products.map(p => <option key={p.ProductId} value={p.ProductId}>{p.Product_Name}</option>)}
            </select>
          </div>

          {/* Live balance panel */}
          {form.Product_Id && (
            <div className="balance-box">
              {balLoading ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', color: 'var(--ink3)', fontSize: '.82rem' }}>
                  <span className="spinner dark" style={{ width: 14, height: 14 }} /> Loading balance…
                </div>
              ) : balance ? (
                <div className="balance-grid">
                  <div className="balance-item">
                    <label>Available Balance</label>
                    <span className="val" style={{ color: balance.balance > 0 ? 'var(--green)' : 'var(--red)' }}>
                      {balance.balance} kg
                    </span>
                  </div>
                  <div className="balance-item">
                    <label>Total Bought</label>
                    <span className="val" style={{ color: 'var(--ink2)' }}>{balance.total_in} kg</span>
                  </div>
                  <div className="balance-item">
                    <label>Total Used</label>
                    <span className="val" style={{ color: 'var(--ink2)' }}>{balance.total_used} kg</span>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: '.82rem', color: 'var(--ink3)' }}>No stock found for this product.</div>
              )}
            </div>
          )}

          <div className="form-group">
            <label>Date</label>
            <input className="form-control" type="date" value={form.Date} onChange={e => set('Date', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Quantity Used (kg)</label>
            <input
              className="form-control"
              type="number" min="0" step="0.01" placeholder="0"
              value={form.Quantity}
              onChange={e => set('Quantity', e.target.value)}
              style={{ borderColor: qtyExceedsBalance() ? 'var(--red)' : undefined }}
            />
          </div>
          {qtyExceedsBalance() && (
            <div className="alert alert-error">
              ⚠ Only <strong>{balance?.balance} kg</strong> available, but you entered <strong>{form.Quantity} kg</strong>. Please reduce the quantity.
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
