# Ecole Primaire Sainte Anne — React Frontend

React SPA that connects to the Node.js Stock Management API.

## Project Structure
```
saint_anne_react/
├── public/index.html
└── src/
    ├── api/index.js          ← All API calls (axios-free, plain fetch)
    ├── hooks/
    │   ├── useAuth.js        ← Auth context (JWT, login/logout)
    │   └── useToast.js       ← Global toast notifications
    ├── components/
    │   ├── Modal.jsx         ← Reusable modal (Escape to close, backdrop click)
    │   └── Sidebar.jsx       ← Navigation sidebar
    ├── pages/
    │   ├── AuthPage.jsx      ← Login + Register
    │   ├── Dashboard.jsx     ← Stats + recent activity
    │   ├── Products.jsx      ← CRUD products
    │   ├── StockIn.jsx       ← CRUD stock-in with remaining_qty progress bar
    │   ├── StockOut.jsx      ← CRUD stock-out with live balance checker
    │   └── Reports.jsx       ← Date-range stock status report
    ├── index.css             ← Full stylesheet
    ├── App.js                ← Root component + simple page router
    └── index.js              ← ReactDOM entry
```

## Setup

### 1. Make sure the Node.js API is running
```cmd
cd Saint_Anne_API
npm start
```
API must be on `http://localhost:3000`

### 2. Install and start the React app
```cmd
cd saint_anne_react
npm install
npm start
```
Opens at `http://localhost:3001`

### If you get a CORS error
Add this to `server.js` in the Node.js project (before routes):
```js
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});
```

## Features

| Page | Features |
|------|---------|
| Login / Register | JWT auth, token in localStorage |
| Dashboard | Live stats, recent stock activity feed |
| Products | Add, Edit, Delete with modal |
| Stock In | Full CRUD + remaining_qty progress bar + used qty column |
| Stock Out | Full CRUD + live balance fetch on product select + over-limit guard |
| Reports | Date range picker → per-product qty in/out/balance + total spent |
