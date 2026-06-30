# Inventory & Order Management System

A simplified inventory project using Flask, React, and PostgreSQL.

## Features

- Products with unique SKU validation.
- Customers with unique email validation.
- Order creation with multiple products.
- Inventory validation before placing orders.
- Automatic stock reduction after successful orders.
- Dashboard cards for products, customers, orders, low stock, sales, and inventory value.

## Run With Docker

```bash
docker-compose up --build
```

- Frontend: `http://localhost:3001`
- Backend: `http://localhost:5001`
- API health: `http://localhost:5001/health`

## Manual Backend Run

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python run.py
```

## Manual Frontend Run

```bash
cd frontend
npm install
npm run dev
```

The frontend uses `VITE_API_URL=http://localhost:5000/api`.
