const db = require('../config/db');

/**
 * GET /api/reports/stock-status?from=YYYY-MM-DD&to=YYYY-MM-DD
 *
 * Returns per-product summary:
 *   - total bought (quantity & amount)
 *   - total used
 *   - remaining balance
 */
exports.stockStatus = async (req, res) => {
  try {
    const { from, to } = req.query;
    if (!from || !to) {
      return res.status(400).json({ success: false, message: 'Query params "from" and "to" (YYYY-MM-DD) are required.' });
    }

    const [rows] = await db.query(`
      SELECT
        p.ProductId,
        p.Product_Name,

        COALESCE(SUM(si.Quantity),  0)                    AS total_in_qty,
        COALESCE(SUM(si.Total_Price), 0)                  AS total_in_amount,

        COALESCE(SUM(so.Quantity),  0)                    AS total_out_qty,

        COALESCE(SUM(si.Quantity), 0) - COALESCE(SUM(so.Quantity), 0) AS balance_qty

      FROM products p

      LEFT JOIN stock_in  si ON si.Product_Id = p.ProductId
                             AND si.Date BETWEEN ? AND ?

      LEFT JOIN stock_out so ON so.Product_Id = p.ProductId
                             AND so.Date BETWEEN ? AND ?

      GROUP BY p.ProductId, p.Product_Name
      ORDER BY p.Product_Name
    `, [from, to, from, to]);

    // Overall totals
    const totalAmountSpent = rows.reduce((sum, r) => sum + parseFloat(r.total_in_amount), 0);

    return res.json({
      success: true,
      period: { from, to },
      total_amount_spent: totalAmountSpent.toFixed(2),
      data: rows,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * GET /api/reports/daily?date=YYYY-MM-DD
 * Shortcut for a single-day report
 */
exports.dailyReport = async (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ success: false, message: 'Query param "date" (YYYY-MM-DD) is required.' });
  req.query.from = date;
  req.query.to   = date;
  return exports.stockStatus(req, res);
};

/**
 * GET /api/reports/transactions?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Full list of every stock-in and stock-out transaction in the period
 */
exports.transactions = async (req, res) => {
  try {
    const { from, to } = req.query;
    if (!from || !to) {
      return res.status(400).json({ success: false, message: 'Query params "from" and "to" are required.' });
    }

    const [stockIns] = await db.query(`
      SELECT 'stock_in' AS type, si.id, p.Product_Name, si.Date, si.Quantity, si.Unit_Price, si.Total_Price
      FROM stock_in si JOIN products p ON si.Product_Id = p.ProductId
      WHERE si.Date BETWEEN ? AND ?
    `, [from, to]);

    const [stockOuts] = await db.query(`
      SELECT 'stock_out' AS type, so.id, p.Product_Name, so.Date, so.Quantity, NULL AS Unit_Price, NULL AS Total_Price
      FROM stock_out so JOIN products p ON so.Product_Id = p.ProductId
      WHERE so.Date BETWEEN ? AND ?
    `, [from, to]);

    const all = [...stockIns, ...stockOuts].sort((a, b) => new Date(a.Date) - new Date(b.Date));

    return res.json({ success: true, period: { from, to }, count: all.length, data: all });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
