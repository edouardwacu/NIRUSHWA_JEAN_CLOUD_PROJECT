import { useState, useEffect } from 'react';
import { productsApi } from '../api';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';

function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function Products() {
  const toast = useToast();
  const [products, setProducts] = useState(null);
  const [modal, setModal]       = useState(null); // null | 'add' | { id, name }
  const [name, setName]         = useState('');
  const [saving, setSaving]     = useState(false);

  const load = async () => {
    const data = await productsApi.getAll();
    setProducts(data.data || []);
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => { setModal('add'); setName(''); };
  const openEdit = (p) => { setModal(p); setName(p.Product_Name); };
  const closeModal = () => setModal(null);

  const save = async () => {
    if (!name.trim()) return toast('Product name is required.', 'error');
    setSaving(true);
    const isEdit = modal !== 'add';
    const data = isEdit
      ? await productsApi.update(modal.ProductId, { Product_Name: name })
      : await productsApi.create({ Product_Name: name });
    setSaving(false);
    if (data.success) { toast(isEdit ? 'Product updated.' : 'Product added.'); closeModal(); load(); }
    else toast(data.message || 'Error', 'error');
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.Product_Name}"? This cannot be undone.`)) return;
    const data = await productsApi.remove(p.ProductId);
    if (data.success) { toast('Product deleted.'); load(); }
    else toast(data.message || 'Cannot delete — product has stock records.', 'error');
  };

  return (
    <div className="page">
      <div className="page-header">
        <div><h2>Products</h2><p>Manage food products tracked in the system</p></div>
        <button className="btn btn-primary" onClick={openAdd}>+ Add Product</button>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar"><h3>All Products</h3></div>
        {!products ? (
          <div className="loading-center"><span className="spinner dark" /></div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <svg viewBox="0 0 24 24"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/></svg>
            <p>No products yet. Add your first product.</p>
          </div>
        ) : (
          <table className="tbl">
            <thead><tr><th>#</th><th>Product Name</th><th>Added On</th><th>Actions</th></tr></thead>
            <tbody>
              {products.map(p => (
                <tr key={p.ProductId}>
                  <td className="mono" style={{ color: 'var(--ink3)' }}>{p.ProductId}</td>
                  <td><strong>{p.Product_Name}</strong></td>
                  <td>{fmtDate(p.created_at)}</td>
                  <td>
                    <div className="actions">
                      <button className="btn btn-success btn-sm" onClick={() => openEdit(p)}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => remove(p)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <Modal
          title={modal === 'add' ? 'Add Product' : 'Edit Product'}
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
          <div className="form-group">
            <label>Product Name</label>
            <input className="form-control" placeholder="e.g. Potatoes, Rice…" value={name} onChange={e => setName(e.target.value)} autoFocus onKeyDown={e => e.key === 'Enter' && save()} />
          </div>
        </Modal>
      )}
    </div>
  );
}
