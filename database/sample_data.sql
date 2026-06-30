INSERT INTO products (name, sku, description, price, stock)
VALUES
    ('Wireless Mouse', 'SKU-MOUSE-001', 'Ergonomic wireless mouse', 799.00, 25),
    ('USB Keyboard', 'SKU-KEY-002', 'Compact USB keyboard', 1199.00, 12),
    ('HD Monitor', 'SKU-MON-003', '24 inch full HD monitor', 8999.00, 5)
ON CONFLICT (sku) DO NOTHING;

INSERT INTO customers (first_name, last_name, email, phone, address)
VALUES
    ('Amit', 'Sharma', 'amit@example.com', '9876543210', 'Delhi'),
    ('Neha', 'Patel', 'neha@example.com', '9876501234', 'Ahmedabad')
ON CONFLICT (email) DO NOTHING;
