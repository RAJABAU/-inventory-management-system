from decimal import Decimal, InvalidOperation

from flask import Blueprint, jsonify, request
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import joinedload

from .extensions import db
from .models import Customer, Order, OrderItem, Product
from .utils import customer_to_dict, order_to_dict, product_to_dict


api_bp = Blueprint("api", __name__)


def payload():
    return request.get_json(silent=True) or {}


def error(message, status=400):
    return jsonify({"message": message}), status


def parse_money(value, field_name):
    try:
        amount = Decimal(str(value))
    except (InvalidOperation, TypeError):
        raise ValueError(f"{field_name} must be a valid number")
    if amount < 0:
        raise ValueError(f"{field_name} cannot be negative")
    return amount


def parse_positive_int(value, field_name):
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise ValueError(f"{field_name} must be a number")
    if number <= 0:
        raise ValueError(f"{field_name} must be greater than 0")
    return number


def parse_stock(value):
    try:
        stock = int(value)
    except (TypeError, ValueError):
        raise ValueError("stock must be a number")
    if stock < 0:
        raise ValueError("stock cannot be negative")
    return stock


@api_bp.get("/products")
def get_products():
    products = Product.query.order_by(Product.id.desc()).all()
    return jsonify([product_to_dict(product) for product in products])


@api_bp.get("/inventory")
def get_inventory():
    products = Product.query.order_by(Product.stock.asc(), Product.name.asc()).all()
    return jsonify(
        [
            {
                **product_to_dict(product),
                "stock_status": (
                    "Out of stock"
                    if product.stock == 0
                    else "Low stock"
                    if product.stock <= 5
                    else "In stock"
                ),
            }
            for product in products
        ]
    )


@api_bp.post("/products")
def create_product():
    data = payload()
    name = (data.get("name") or "").strip()
    sku = (data.get("sku") or "").strip().upper()

    if not name or not sku:
        return error("Product name and SKU are required")

    try:
        product = Product(
            name=name,
            sku=sku,
            description=(data.get("description") or "").strip(),
            price=parse_money(data.get("price"), "price"),
            stock=parse_stock(data.get("stock")),
        )
    except ValueError as exc:
        return error(str(exc))

    db.session.add(product)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return error("SKU already exists")

    return jsonify(product_to_dict(product)), 201


@api_bp.put("/products/<int:product_id>")
def update_product(product_id):
    product = Product.query.get_or_404(product_id)
    data = payload()
    name = (data.get("name") or "").strip()
    sku = (data.get("sku") or "").strip().upper()

    if not name or not sku:
        return error("Product name and SKU are required")

    try:
        product.name = name
        product.sku = sku
        product.description = (data.get("description") or "").strip()
        product.price = parse_money(data.get("price"), "price")
        product.stock = parse_stock(data.get("stock"))
        db.session.commit()
    except ValueError as exc:
        db.session.rollback()
        return error(str(exc))
    except IntegrityError:
        db.session.rollback()
        return error("SKU already exists")

    return jsonify(product_to_dict(product))


@api_bp.delete("/products/<int:product_id>")
def delete_product(product_id):
    product = Product.query.get_or_404(product_id)
    db.session.delete(product)
    db.session.commit()
    return jsonify({"message": "Product deleted"})


@api_bp.get("/customers")
def get_customers():
    customers = Customer.query.order_by(Customer.id.desc()).all()
    return jsonify([customer_to_dict(customer) for customer in customers])


@api_bp.post("/customers")
def create_customer():
    data = payload()
    first_name = (data.get("first_name") or "").strip()
    last_name = (data.get("last_name") or "").strip()
    email = (data.get("email") or "").strip().lower()

    if not first_name or not last_name or not email:
        return error("First name, last name, and email are required")

    customer = Customer(
        first_name=first_name,
        last_name=last_name,
        email=email,
        phone=(data.get("phone") or "").strip(),
        address=(data.get("address") or "").strip(),
    )
    db.session.add(customer)

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return error("Email already exists")

    return jsonify(customer_to_dict(customer)), 201


@api_bp.put("/customers/<int:customer_id>")
def update_customer(customer_id):
    customer = Customer.query.get_or_404(customer_id)
    data = payload()
    first_name = (data.get("first_name") or "").strip()
    last_name = (data.get("last_name") or "").strip()
    email = (data.get("email") or "").strip().lower()

    if not first_name or not last_name or not email:
        return error("First name, last name, and email are required")

    customer.first_name = first_name
    customer.last_name = last_name
    customer.email = email
    customer.phone = (data.get("phone") or "").strip()
    customer.address = (data.get("address") or "").strip()

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return error("Email already exists")

    return jsonify(customer_to_dict(customer))


@api_bp.delete("/customers/<int:customer_id>")
def delete_customer(customer_id):
    customer = Customer.query.get_or_404(customer_id)
    db.session.delete(customer)
    db.session.commit()
    return jsonify({"message": "Customer deleted"})


@api_bp.get("/orders")
def get_orders():
    orders = (
        Order.query.options(joinedload(Order.customer), joinedload(Order.items).joinedload(OrderItem.product))
        .order_by(Order.id.desc())
        .all()
    )
    return jsonify([order_to_dict(order) for order in orders])


@api_bp.post("/orders")
def create_order():
    data = payload()
    customer = Customer.query.get(data.get("customer_id"))
    items = data.get("items") or []

    if not customer:
        return error("Customer not found", 404)
    if not items:
        return error("At least one order item is required")

    product_quantities = {}
    try:
        for item in items:
            product_id = parse_positive_int(item.get("product_id"), "product_id")
            quantity = parse_positive_int(item.get("quantity"), "quantity")
            product_quantities[product_id] = product_quantities.get(product_id, 0) + quantity
    except (AttributeError, ValueError) as exc:
        return error(str(exc))

    products = {
        product.id: product
        for product in Product.query.filter(Product.id.in_(product_quantities.keys())).all()
    }

    for product_id, quantity in product_quantities.items():
        product = products.get(product_id)
        if not product:
            return error(f"Product id {product_id} not found", 404)
        if product.stock < quantity:
            return error(
                f"Insufficient stock for {product.name}. Available: {product.stock}",
                400,
            )

    order = Order(customer_id=customer.id, status="Placed")
    total = Decimal("0.00")

    db.session.add(order)
    db.session.flush()

    for product_id, quantity in product_quantities.items():
        product = products[product_id]
        subtotal = product.price * quantity
        product.stock -= quantity
        total += subtotal
        db.session.add(
            OrderItem(
                order_id=order.id,
                product_id=product.id,
                quantity=quantity,
                unit_price=product.price,
                subtotal=subtotal,
            )
        )

    order.total_amount = total
    db.session.commit()
    return jsonify(order_to_dict(order)), 201


@api_bp.get("/dashboard")
def dashboard():
    products = Product.query.all()
    customers_count = Customer.query.count()
    orders = Order.query.all()
    low_stock_count = sum(1 for product in products if product.stock <= 5)
    inventory_value = sum((product.price * product.stock for product in products), Decimal("0"))

    return jsonify(
        {
            "products": len(products),
            "customers": customers_count,
            "orders": len(orders),
            "low_stock": low_stock_count,
            "inventory_value": float(inventory_value),
            "sales": float(sum((order.total_amount for order in orders), Decimal("0"))),
        }
    )
