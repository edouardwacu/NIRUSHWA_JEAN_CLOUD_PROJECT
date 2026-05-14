const db = require('../config/db');

/**
 * HOW THE LOGIC WORKS
 * ═══════════════════════════════════════════════════════════
 *
 * stock_in has a new column: remaining_qty
 *   → Starts equal to Quantity when a purchase is recorded
 *   → Decreases when stock-out uses from that batch (FIFO)
 *   → Increases back when a stock-out is deleted or edited down
 *
 * stock_out_deductions tracks which stock_in rows were touched:
 *   → Created during POST /stock-out
 *   → Reversed during DELETE /stock-out or PUT /stock-out
 *
 * FIFO = oldest stock_in batch is consumed first
 *
 * Example:
 *   stock_in: [Batch A: 20kg remaining] [Batch B: 30kg remaining]
 *   stock_out: use 25kg
 *   → Batch A: 0kg remaining  (used all 20kg)
 *   → Batch B: 25kg remaining (used 5kg from it)
 *   → deductions: [{A, 20}, {B, 5}]
 */

// ── FIFO deduction ──────────────────────────────────────────
async function fifoDeduct(conn, productId, stockOutId, qtyNeeded) {
  const [batches] = await conn.query(
    `SELECT id, remaining_qty FROM stock_in
     WHERE Product_Id = ? AND remaining_qty > 0
     ORDER BY Date ASC, id ASC`,
    [productId]
  );

  let toDeduct = parseFloat(qtyNeeded);
  const deductions = [];

  for (const batch of batches) {
    if (toDeduct <= 0) break;
    const available = parseFloat(batch.remaining_qty);
    const take      = Math.min(available, toDeduct);

    await conn.query(
      'UPDATE stock_in SET remaining_qty = remaining_qty - ? WHERE id = ?',
      [take, batch.id]
    );
    await conn.query(
      'INSERT INTO stock_out_deductions (stock_out_id, stock_in_id, deducted_qty) VALUES (?,?,?)',
      [stockOutId, batch.id, take]
    );

    deductions.push({ stock_in_id: batch.id, deducted_qty: take });
    toDeduct = parseFloat((toDeduct - take).toFixed(4));
  }

  if (toDeduct > 0) throw new Error('INSUFFICIENT_STOCK');
  return deductions;
}

// ── Reverse deductions (restore stock_in) ──────────────────
async function reverseDeductions(conn, stockOutId) {
  const [deductions] = await conn.query(
    'SELECT stock_in_id, deducted_qty FROM stock_out_deductions WHERE stock_out_id = ?',
    [stockOutId]
  );
  for (const d of deductions) {
    await conn.query(
      'UPDATE stock_in SET remaining_qty = remaining_qty + ? WHERE id = ?',
      [d.deducted_qty, d.stock_in_id]
    );
  }
  await conn.query('DELETE FROM stock_out_deductions WHERE stock_out_id = ?', [stockOutId]);
  return deductions;
}

// ── Get total available balance ─────────────────────────────
async function getAvailableBalance(productId) {
  const [row] = await db.query(
    'SELECT COALESCE(SUM(remaining_qty), 0) AS balance FROM stock_in WHERE Product_Id = ?',
    [productId]
  );
  return parseFloat(parseFloat(row[0].balance).toFixed(2));
}

// ───────────────────────────────────────────────────────────
// GET /api/stock-out
// ───────────────────────────────────────────────────────────
exports.getAll = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT so.id, p.ProductId, p.Product_Name, so.Date, so.Quantity, so.created_at
      FROM stock_out so
      JOIN products p ON so.Product_Id = p.ProductId
      ORDER BY so.Date DESC, so.id DESC
    `);
    return res.json({ success: true, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ───────────────────────────────────────────────────────────
// GET /api/stock-out/:id
// ───────────────────────────────────────────────────────────
exports.getOne = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT so.id, p.ProductId, p.Product_Name, so.Date, so.Quantity
      FROM stock_out so JOIN products p ON so.Product_Id = p.ProductId
      WHERE so.id = ?
    `, [req.params.id]);
    if (rows.length === 0)
      return res.status(404).json({ success: false, message: 'Record not found.' });
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ───────────────────────────────────────────────────────────
// GET /api/stock-out/balance/:productId
// Shows available balance + per-batch breakdown
// ───────────────────────────────────────────────────────────
exports.getProductBalance = async (req, res) => {
  try {
    const { productId } = req.params;
    const [prod] = await db.query('SELECT * FROM products WHERE ProductId = ?', [productId]);
    if (prod.length === 0)
      return res.status(404).json({ success: false, message: 'Product not found.' });

    const [batches] = await db.query(
      `SELECT id, Date, Quantity, remaining_qty FROM stock_in
       WHERE Product_Id = ? ORDER BY Date ASC`,
      [productId]
    );

    const totalIn   = batches.reduce((s, r) => s + parseFloat(r.Quantity), 0);
    const totalUsed = batches.reduce((s, r) => s + (parseFloat(r.Quantity) - parseFloat(r.remaining_qty)), 0);
    const balance   = batches.reduce((s, r) => s + parseFloat(r.remaining_qty), 0);

    return res.json({
      success: true,
      product:    prod[0].Product_Name,
      total_in:   parseFloat(totalIn.toFixed(2)),
      total_used: parseFloat(totalUsed.toFixed(2)),
      balance:    parseFloat(balance.toFixed(2)),
      unit: 'kg',
      batches: batches.map(r => ({
        stock_in_id:   r.id,
        date:          r.Date,
        original_qty:  parseFloat(r.Quantity),
        remaining_qty: parseFloat(r.remaining_qty),
        used_qty:      parseFloat((parseFloat(r.Quantity) - parseFloat(r.remaining_qty)).toFixed(2)),
      })),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ───────────────────────────────────────────────────────────
// POST /api/stock-out
// Records usage → deducts from stock_in FIFO
// ───────────────────────────────────────────────────────────
exports.create = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const { Product_Id, Date: date, Quantity } = req.body;

    if (!Product_Id || !date || !Quantity)
      return res.status(400).json({ success: false, message: 'Product_Id, Date and Quantity are required.' });

    if (parseFloat(Quantity) <= 0)
      return res.status(400).json({ success: false, message: 'Quantity must be greater than zero.' });

    const [prod] = await conn.query('SELECT * FROM products WHERE ProductId = ?', [Product_Id]);
    if (prod.length === 0)
      return res.status(404).json({ success: false, message: 'Product not found.' });

    // Check balance BEFORE transaction
    const balance = await getAvailableBalance(Product_Id);
    if (parseFloat(Quantity) > balance) {
      return res.status(400).json({
        success: false,
        message: `Not enough stock. "${prod[0].Product_Name}" has ${balance} kg available but you requested ${Quantity} kg.`,
        available_balance: balance,
        requested: parseFloat(Quantity),
      });
    }

    await conn.beginTransaction();

    // 1. Insert stock-out
    const [result] = await conn.query(
      'INSERT INTO stock_out (Product_Id, Date, Quantity) VALUES (?, ?, ?)',
      [Product_Id, date, Quantity]
    );

    // 2. FIFO deduct from stock_in (updates remaining_qty)
    const deductions = await fifoDeduct(conn, Product_Id, result.insertId, Quantity);

    await conn.commit();

    return res.status(201).json({
      success: true,
      message: `✅ ${Quantity} kg of ${prod[0].Product_Name} recorded as used. Stock-in updated automatically.`,
      data: {
        id: result.insertId,
        Product_Id: parseInt(Product_Id),
        Product_Name: prod[0].Product_Name,
        Date: date,
        Quantity: parseFloat(Quantity),
      },
      stock_in_deductions: deductions,   // which batches were reduced
      remaining_balance: parseFloat((balance - parseFloat(Quantity)).toFixed(2)),
    });

  } catch (err) {
    await conn.rollback();
    if (err.message === 'INSUFFICIENT_STOCK')
      return res.status(400).json({ success: false, message: 'Insufficient stock to complete this operation.' });
    return res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// ───────────────────────────────────────────────────────────
// PUT /api/stock-out/:id
// Reverses old deductions → re-applies new ones
// stock_in is updated automatically both ways
// ───────────────────────────────────────────────────────────
exports.update = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const { Product_Id, Date: date, Quantity } = req.body;

    if (!Product_Id || !date || !Quantity)
      return res.status(400).json({ success: false, message: 'Product_Id, Date and Quantity are required.' });

    if (parseFloat(Quantity) <= 0)
      return res.status(400).json({ success: false, message: 'Quantity must be greater than zero.' });

    const [existing] = await conn.query('SELECT * FROM stock_out WHERE id = ?', [req.params.id]);
    if (existing.length === 0)
      return res.status(404).json({ success: false, message: 'Stock-out record not found.' });

    const [prod] = await conn.query('SELECT * FROM products WHERE ProductId = ?', [Product_Id]);
    if (prod.length === 0)
      return res.status(404).json({ success: false, message: 'Product not found.' });

    await conn.beginTransaction();

    // Step 1: Restore old deductions back to stock_in
    const restored = await reverseDeductions(conn, req.params.id);

    // Step 2: Check new balance after restoration
    const [balRow] = await conn.query(
      'SELECT COALESCE(SUM(remaining_qty), 0) AS balance FROM stock_in WHERE Product_Id = ?',
      [Product_Id]
    );
    const balance = parseFloat(parseFloat(balRow[0].balance).toFixed(2));

    if (parseFloat(Quantity) > balance) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Not enough stock. "${prod[0].Product_Name}" has ${balance} kg available but you entered ${Quantity} kg.`,
        available_balance: balance,
        requested: parseFloat(Quantity),
      });
    }

    // Step 3: Update stock-out record
    await conn.query(
      'UPDATE stock_out SET Product_Id=?, Date=?, Quantity=? WHERE id=?',
      [Product_Id, date, Quantity, req.params.id]
    );

    // Step 4: Re-apply FIFO deductions with new quantity
    const newDeductions = await fifoDeduct(conn, Product_Id, req.params.id, Quantity);

    await conn.commit();

    return res.json({
      success: true,
      message: `✅ Stock-out updated. Stock-in balances recalculated automatically.`,
      restored_from_stock_in: restored,
      new_stock_in_deductions: newDeductions,
      remaining_balance: parseFloat((balance - parseFloat(Quantity)).toFixed(2)),
    });

  } catch (err) {
    await conn.rollback();
    if (err.message === 'INSUFFICIENT_STOCK')
      return res.status(400).json({ success: false, message: 'Insufficient stock to complete this operation.' });
    return res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// ───────────────────────────────────────────────────────────
// DELETE /api/stock-out/:id
// Restores all deductions back to stock_in
// ───────────────────────────────────────────────────────────
exports.remove = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const [existing] = await conn.query('SELECT * FROM stock_out WHERE id = ?', [req.params.id]);
    if (existing.length === 0)
      return res.status(404).json({ success: false, message: 'Stock-out record not found.' });

    await conn.beginTransaction();

    // Restore remaining_qty back to the stock_in rows
    const restored = await reverseDeductions(conn, req.params.id);

    // Delete stock-out
    await conn.query('DELETE FROM stock_out WHERE id = ?', [req.params.id]);

    await conn.commit();

    return res.json({
      success: true,
      message: `✅ Stock-out deleted. ${existing[0].Quantity} kg restored back to stock-in.`,
      restored_to_stock_in: restored,
      qty_restored: parseFloat(existing[0].Quantity),
    });

  } catch (err) {
    await conn.rollback();
    return res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

exports.getBalance = getAvailableBalance;
