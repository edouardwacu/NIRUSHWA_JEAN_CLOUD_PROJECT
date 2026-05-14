-- ============================================================
--  Ecole Primaire Sainte Anne – Database Schema
--  Database: Saint_Anne
-- ============================================================

CREATE DATABASE IF NOT EXISTS Saint_Anne;
USE Saint_Anne;

-- ── Users (kitchen/stock chief accounts) ──────────────────
CREATE TABLE IF NOT EXISTS users (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(50)  NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,        -- bcrypt hash
    full_name   VARCHAR(100) NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ── Products ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
    ProductId       INT AUTO_INCREMENT PRIMARY KEY,
    Product_Name    VARCHAR(100) NOT NULL UNIQUE,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ── Stock In (bought products) ────────────────────────────
CREATE TABLE IF NOT EXISTS stock_in (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    Product_Id  INT          NOT NULL,
    Date        DATE         NOT NULL,
    Quantity    DECIMAL(10,2) NOT NULL,
    Unit_Price  DECIMAL(10,2) NOT NULL,
    Total_Price DECIMAL(10,2) GENERATED ALWAYS AS (Quantity * Unit_Price) STORED,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (Product_Id) REFERENCES products(ProductId) ON DELETE RESTRICT
);

-- ── Stock Out (used products) ─────────────────────────────
CREATE TABLE IF NOT EXISTS stock_out (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    Product_Id  INT          NOT NULL,
    Date        DATE         NOT NULL,
    Quantity    DECIMAL(10,2) NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (Product_Id) REFERENCES products(ProductId) ON DELETE RESTRICT
);

-- ── Seed: default admin user (password: Admin@1234) ───────
INSERT IGNORE INTO users (username, password, full_name) VALUES
  ('admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Stock Chief');

-- ── Seed: default products ────────────────────────────────
INSERT IGNORE INTO products (Product_Name) VALUES
  ('Potatoes'), ('Maize'), ('Rice'), ('Beans'), ('Vegetables');
