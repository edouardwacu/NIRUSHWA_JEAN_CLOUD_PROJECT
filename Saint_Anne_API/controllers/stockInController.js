const db = require('../config/db');

// ───────────────────────────────────────────────────────────
// GET /api/stock-in
// ───────────────────────────────────────────────────────────
exports.getAll = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT si.id, p.ProductId, p.Product_Name,
             si.Date, si.Quantity, si.remaining_qty,
             si.Unit_Price, si.Total_Price, si.created_at
      FROM stock_in si
      JOIN products p ON si.Product_Id = p.ProductId
      ORDER BY si.Date DESC, si.id DESC
    `);
    return res.json({ success: true, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ───────────────────────────────────────────────────────────
// GET /api/stock-in/:id
// ───────────────────────────────────────────────────────────
exports.getOne = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT si.id, p.ProductId, p.Product_Name,
             si.Date, si.Quantity, si.remaining_qty,
             si.Unit_Price, si.Total_Price
      FROM stock_in si JOIN products p ON si.Product_Id = p.ProductId
      WHERE si.id = ?
    `, [req.params.id]);
    if (rows.length === 0)
      return res.status(404).json({ success: false, message: 'Stock-in record not found.' });
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ───────────────────────────────────────────────────────────
// POST /api/stock-in
// remaining_qty starts equal to Quantity
// ───────────────────────────────────────────────────────────
exports.create = async (req, res) => {
  try {
    const { Product_Id, Date: date, Quantity, Unit_Price } = req.body;

    if (!Product_Id || !date || !Quantity || !Unit_Price)
      return res.status(400).json({ success: false, message: 'Product_Id, Date, Quantity and Unit_Price are required.' });

    if (parseFloat(Quantity) <= 0)
      return res.status(400).json({ success: false, message: 'Quantity must be greater than zero.' });

    if (parseFloat(Unit_Price) <= 0)
      return res.status(400).json({ success: false, message: 'Unit Price must be greater than zero.' });

    const [prod] = await db.query('SELECT * FROM products WHERE ProductId = ?', [Product_Id]);
    if (prod.length === 0)
      return res.status(404).json({ success: false, message: 'Product not found.' });

    // remaining_qty = Quantity on creation (nothing used yet from this batch)
    const [result] = await db.query(
      'INSERT INTO stock_in (Product_Id, Date, Quantity, remaining_qty, Unit_Price) VALUES (?, ?, ?, ?, ?)',
      [Product_Id, date, Quantity, Quantity, Unit_Price]
    );

    const totalPrice = (parseFloat(Quantity) * parseFloat(Unit_Price)).toFixed(2);

    return res.status(201).json({
      success: true,
      message: `✅ ${Quantity} kg of ${prod[0].Product_Name} added to stock.`,
      data: {
        id: result.insertId,
        Product_Id: parseInt(Product_Id),
        Product_Name: prod[0].Product_Name,
        Date: date,
        Quantity: parseFloat(Quantity),
        remaining_qty: parseFloat(Quantity),  // all available at first
        Unit_Price: parseFloat(Unit_Price),
        Total_Price: parseFloat(totalPrice),
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ───────────────────────────────────────────────────────────
// PUT /api/stock-in/:id
// Guard: new Quantity must not be less than (Quantity - remaining_qty)
//        i.e., cannot reduce below what has already been consumed
// ───────────────────────────────────────────────────────────
exports.update = async (req, res) => {
  try {
    const { Product_Id, Date: date, Quantity, Unit_Price } = req.body;

    if (!Product_Id || !date || !Quantity || !Unit_Price)
      return res.status(400).json({ success: false, message: 'Product_Id, Date, Quantity and Unit_Price are required.' });

    if (parseFloat(Quantity) <= 0)
      return res.status(400).json({ success: false, message: 'Quantity must be greater than zero.' });

    const [existing] = await db.query('SELECT * FROM stock_in WHERE id = ?', [req.params.id]);
    if (existing.length === 0)
      return res.status(404).json({ success: false, message: 'Stock-in record not found.' });

    const originalQty   = parseFloat(existing[0].Quantity);
    const remainingQty  = parseFloat(existing[0].remaining_qty);
    const alreadyUsed   = parseFloat((originalQty - remainingQty).toFixed(4));
    const newQty        = parseFloat(Quantity);

    // ── GUARD: cannot set Quantity below what's already been used ──
    if (newQty < alreadyUsed) {
      return res.status(400).json({
        success: false,
        message: `Cannot reduce quantity to ${newQty} kg. ${alreadyUsed} kg has already been consumed from this batch via stock-out records.`,
        already_used: alreadyUsed,
        minimum_allowed: alreadyUsed,
      });
    }

    // Adjust remaining_qty by the difference in Quantity
    const qtyDiff       = newQty - originalQty;      // positive = increase, negative = decrease
    const newRemaining  = parseFloat((remainingQty + qtyDiff).toFixed(4));

    await db.query(
      'UPDATE stock_in SET Product_Id=?, Date=?, Quantity=?, remaining_qty=?, Unit_Price=? WHERE id=?',
      [Product_Id, date, newQty, newRemaining, Unit_Price, req.params.id]
    );

    return res.json({
      success: true,
      message: '✅ Stock-in record updated.',
      data: {
        id: parseInt(req.params.id),
        Quantity: newQty,
        remaining_qty: newRemaining,
        already_used: alreadyUsed,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ───────────────────────────────────────────────────────────
// DELETE /api/stock-in/:id
// Guard: cannot delete if any quantity has been consumed
// ───────────────────────────────────────────────────────────
exports.remove = async (req, res) => {
  try {
    const [existing] = await db.query('SELECT * FROM stock_in WHERE id = ?', [req.params.id]);
    if (existing.length === 0)
      return res.status(404).json({ success: false, message: 'Stock-in record not found.' });

    const qty       = parseFloat(existing[0].Quantity);
    const remaining = parseFloat(existing[0].remaining_qty);
    const used      = parseFloat((qty - remaining).toFixed(4));

    // ── GUARD: cannot delete if this batch has been partially/fully used ──
    if (used > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete. ${used} kg from this batch has already been used in stock-out records. Delete those stock-out records first, then retry.`,
        already_used: used,
        remaining_qty: remaining,
      });
    }

    await db.query('DELETE FROM stock_in WHERE id = ?', [req.params.id]);

    return res.json({
      success: true,
      message: `✅ Stock-in record deleted. ${qty} kg removed from stock.`,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
