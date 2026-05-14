require('dotenv').config();
const express = require('express');

const app = express();

// ── Middleware ──────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ── API Info ────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    app:     'Ecole Primaire Sainte Anne – Stock Management API',
    version: '1.0.0',
    endpoints: {
      auth:      '/api/auth/register  |  /api/auth/login',
      products:  '/api/products',
      stock_in:  '/api/stock-in',
      stock_out: '/api/stock-out',
      reports:   '/api/reports/stock-status?from=YYYY-MM-DD&to=YYYY-MM-DD',
    },
    note: 'All routes except /api/auth/* require a Bearer JWT token.',
  });
});



app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// ── Routes ──────────────────────────────────────────────────
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/products',  require('./routes/products'));
app.use('/api/stock-in',  require('./routes/stockIn'));
app.use('/api/stock-out', require('./routes/stockOut'));
app.use('/api/reports',   require('./routes/reports'));

// ── 404 ─────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found.` });
});

// ── Global error handler ─────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ success: false, message: 'Internal server error.' });
});

// ── Start ────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀  Saint Anne API running on http://localhost:${PORT}`);
});

module.exports = app;
