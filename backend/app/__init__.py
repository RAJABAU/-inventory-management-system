import time

from flask import Flask, jsonify
from flask_cors import CORS
from sqlalchemy.exc import OperationalError

from .config import Config
from .extensions import db
from .routes import api_bp


def wait_for_database(retries=10, delay=3):
    for attempt in range(1, retries + 1):
        try:
            db.create_all()
            return
        except OperationalError:
            if attempt == retries:
                raise
            time.sleep(delay)


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    CORS(app)
    db.init_app(app)

    app.register_blueprint(api_bp, url_prefix="/api")

    @app.get("/")
    def index():
        return jsonify(
            {
                "message": "Inventory API is running",
                "health": "/health",
                "products": "/api/products",
                "customers": "/api/customers",
                "orders": "/api/orders",
                "dashboard": "/api/dashboard",
                "inventory": "/api/inventory",
            }
        )

    @app.get("/health")
    def health():
        return jsonify({"status": "ok"})

    with app.app_context():
        wait_for_database()

    return app
