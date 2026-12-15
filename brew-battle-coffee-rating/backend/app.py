import os
import sqlite3
from flask import Flask, jsonify
from flask_cors import CORS

from database import check_health, get_all_items, init_db, vote_item


def create_app() -> Flask:
    app = Flask(__name__)

    # Configure CORS for Netlify frontend + local development
    raw_origins = os.environ.get("ALLOWED_ORIGINS", "*").strip()
    if raw_origins == "*":
        origins = "*"
    else:
        origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

    CORS(app, resources={r"/*": {"origins": origins}})

    # Initialize SQLite schema & seed data only if empty (preserves existing votes)
    init_db()

    @app.get("/health")
    def health():
        try:
            if check_health():
                return jsonify({"status": "ok", "database": "connected"}), 200
            return jsonify({"status": "error", "database": "unavailable"}), 500
        except sqlite3.Error:
            return jsonify({"error": "Database health check failed"}), 500

    @app.get("/items")
    def list_items():
        try:
            items = get_all_items()
            return jsonify(items), 200
        except sqlite3.Error:
            return jsonify({"error": "Failed to fetch coffee items from database"}), 500

    @app.post("/items/<int:item_id>/vote")
    def cast_vote(item_id: int):
        if item_id <= 0:
            return jsonify({"error": "Invalid coffee ID"}), 404
        try:
            updated_item = vote_item(item_id)
            if updated_item is None:
                return jsonify({"error": f"Coffee item with id {item_id} not found"}), 404
            return jsonify(updated_item), 200
        except sqlite3.Error:
            return jsonify({"error": "Failed to record vote in database"}), 500

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Endpoint or resource not found"}), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify({"error": "HTTP method not allowed"}), 405

    @app.errorhandler(500)
    def internal_error(_err):
        return jsonify({"error": "Internal server error"}), 500

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
