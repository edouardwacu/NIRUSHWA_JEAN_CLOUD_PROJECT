# Ecole Primaire Sainte Anne — Stock Management API

REST API built with **Node.js + Express + MySQL2 + JWT**.

---

## 📁 Project Structure
```
Saint_Anne_API/
├── server.js                          ← Entry point
├── .env                               ← Configuration (edit this first!)
├── package.json
├── sql/
│   └── saint_anne.sql                 ← Run this in MySQL first
├── config/
│   └── db.js                          ← MySQL connection pool
├── middleware/
│   └── auth.js                        ← JWT protection
├── controllers/
│   ├── authController.js
│   ├── productController.js
│   ├── stockInController.js
│   ├── stockOutController.js
│   └── reportController.js
├── routes/
│   ├── auth.js
│   ├── products.js
│   ├── stockIn.js
│   ├── stockOut.js
│   └── reports.js
└── Saint_Anne_API.postman_collection.json
```

---

## ⚙️ Setup

### 1. Create the database
Open MySQL Workbench (or any MySQL client) and run:
```sql
SOURCE /path/to/Saint_Anne_API/sql/saint_anne.sql;
```
This creates the `Saint_Anne` database, all tables, and seeds 5 default products.

### 2. Configure `.env`
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=Saint_Anne
JWT_SECRET=any_long_random_string
JWT_EXPIRES_IN=8h
PORT=3000
```

### 3. Install & start
```bash
npm install
npm start          # production
npm run dev        # auto-reload with nodemon
```
Server starts at **http://localhost:3000**

---

## 🗄️ Database Schema

| Table      | Key columns                                                    |
|------------|----------------------------------------------------------------|
| `users`    | id, username, password (bcrypt), full_name                     |
| `products` | ProductId (PK), Product_Name                                   |
| `stock_in` | id, Product_Id (FK), Date, Quantity, Unit_Price, Total_Price*  |
| `stock_out`| id, Product_Id (FK), Date, Quantity                            |

*`Total_Price` is a **generated column** (Quantity × Unit_Price) — MySQL calculates it automatically.

---

## 🔌 API Endpoints

### Auth (public)
| Method | Endpoint              | Body fields                          |
|--------|-----------------------|--------------------------------------|
| POST   | /api/auth/register    | username, password, full_name        |
| POST   | /api/auth/login       | username, password → returns `token` |

### Products (🔒 JWT required)
| Method | Endpoint              | Description        |
|--------|-----------------------|--------------------|
| GET    | /api/products         | List all           |
| GET    | /api/products/:id     | Get one            |
| POST   | /api/products         | Create `{Product_Name}` |
| PUT    | /api/products/:id     | Update             |
| DELETE | /api/products/:id     | Delete             |

### Stock-In / Stock-Out (🔒 JWT required)
Same pattern: GET all, GET/:id, POST, PUT/:id, DELETE/:id

**Stock-In body:** `{ Product_Id, Date, Quantity, Unit_Price }`  
**Stock-Out body:** `{ Product_Id, Date, Quantity }`

### Reports (🔒 JWT required)
| Method | Endpoint                                 | Params             |
|--------|------------------------------------------|--------------------|
| GET    | /api/reports/stock-status                | ?from=&to=         |
| GET    | /api/reports/daily                       | ?date=             |
| GET    | /api/reports/transactions                | ?from=&to=         |

---

## 🧪 Postman Testing Guide

### Import collection
1. Open Postman → **Import** → select `Saint_Anne_API.postman_collection.json`
2. The collection variable `baseUrl` is pre-set to `http://localhost:3000`

### Step-by-step test order

#### Step 1 — Register (first time only)
`POST /api/auth/register`
```json
{
  "username": "chief",
  "password": "Admin@1234",
  "full_name": "Stock Chief"
}
```
Expected: `201 Created`

#### Step 2 — Login (saves token automatically)
`POST /api/auth/login`
```json
{ "username": "chief", "password": "Admin@1234" }
```
Expected: `200 OK` with `token` field.  
The test script saves it to `{{token}}` — all other requests use it automatically.

#### Step 3 — Verify products list
`GET /api/products`  
Expected: 5 seeded products (Potatoes, Maize, Rice, Beans, Vegetables)

#### Step 4 — Create a new product
`POST /api/products`  
```json
{ "Product_Name": "Cooking Oil" }
```
Note the returned `ProductId` for use in stock records.

#### Step 5 — Record a stock-in (bought)
`POST /api/stock-in`
```json
{
  "Product_Id": 1,
  "Date": "2025-01-13",
  "Quantity": 50,
  "Unit_Price": 200
}
```
`Total_Price` = 10 000 is computed automatically.

#### Step 6 — Record a stock-out (used)
`POST /api/stock-out`
```json
{
  "Product_Id": 1,
  "Date": "2025-01-14",
  "Quantity": 10
}
```

#### Step 7 — Generate weekly report
`GET /api/reports/stock-status?from=2025-01-01&to=2025-01-31`

Response shows per-product: total bought, total used, balance qty, and total money spent.

#### Step 8 — Daily report
`GET /api/reports/daily?date=2025-01-13`

---

## 🔐 Using the token manually
If auto-save doesn't work, copy the token from the Login response and add this header to every request:
```
Authorization: Bearer <paste_token_here>
```

---

## 👤 Default Seeded Account
| Username | Password   |
|----------|------------|
| admin    | Admin@1234 |
