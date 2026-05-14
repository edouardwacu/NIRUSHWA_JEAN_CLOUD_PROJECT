const db = require('../config/db');

// GET /api/products  — list all products
exports.getAll = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM products ORDER BY Product_Name');
    return res.json({ success: true, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/products/:id
exports.getOne = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM products WHERE ProductId = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Product not found.' });
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/products  — create product
exports.create = async (req, res) => {
  try {
    const { Product_Name } = req.body;
    if (!Product_Name) return res.status(400).json({ success: false, message: 'Product_Name is required.' });

    const [result] = await db.query('INSERT INTO products (Product_Name) VALUES (?)', [Product_Name]);
    return res.status(201).json({
      success: true,
      message: 'Product created.',
      data: { ProductId: result.insertId, Product_Name },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ success: false, message: 'Product name already exists.' });
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/products/:id  — update product
exports.update = async (req, res) => {
  try {
    const { Product_Name } = req.body;
    if (!Product_Name) return res.status(400).json({ success: false, message: 'Product_Name is required.' });

    const [result] = await db.query(
      'UPDATE products SET Product_Name = ? WHERE ProductId = ?',
      [Product_Name, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Product not found.' });
    return res.json({ success: true, message: 'Product updated.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ success: false, message: 'Product name already exists.' });
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/products/:id  — delete product
exports.remove = async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM products WHERE ProductId = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Product not found.' });
    return res.json({ success: true, message: 'Product deleted.' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2')
      return res.status(409).json({ success: false, message: 'Cannot delete — product has stock records.' });
    return res.status(500).json({ success: false, message: err.message });
  }
};
