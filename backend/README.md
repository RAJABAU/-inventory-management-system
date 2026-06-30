# Inventory & Order Management API

Flask API for products, customers, orders, and inventory tracking.

## Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python run.py
```

Default API URL: `http://localhost:5000/api`

## PostgreSQL

Set `DATABASE_URL` in `.env`:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/inventory_db
```

The app creates tables automatically on startup.

## Business Rules

- Product SKU must be unique.
- Customer email must be unique.
- Order quantities must be positive.
- Orders are rejected when stock is insufficient.
- Product stock is reduced automatically after an order is placed.
