from decimal import Decimal


def money(value):
    return float(value or Decimal("0.00"))


def product_to_dict(product):
    return {
        "id": product.id,
        "name": product.name,
        "sku": product.sku,
        "description": product.description or "",
        "price": money(product.price),
        "stock": product.stock,
        "created_at": product.created_at.isoformat() if product.created_at else None,
    }


def customer_to_dict(customer):
    return {
        "id": customer.id,
        "first_name": customer.first_name,
        "last_name": customer.last_name,
        "name": f"{customer.first_name} {customer.last_name}".strip(),
        "email": customer.email,
        "phone": customer.phone or "",
        "address": customer.address or "",
        "created_at": customer.created_at.isoformat() if customer.created_at else None,
    }


def order_to_dict(order):
    return {
        "id": order.id,
        "customer_id": order.customer_id,
        "customer_name": (
            f"{order.customer.first_name} {order.customer.last_name}".strip()
            if order.customer
            else ""
        ),
        "total_amount": money(order.total_amount),
        "status": order.status,
        "created_at": order.created_at.isoformat() if order.created_at else None,
        "items": [
            {
                "id": item.id,
                "product_id": item.product_id,
                "product_name": item.product.name if item.product else "",
                "quantity": item.quantity,
                "unit_price": money(item.unit_price),
                "subtotal": money(item.subtotal),
            }
            for item in order.items
        ],
    }
