import os
import sqlite3
from contextlib import contextmanager
from typing import Dict, List, Optional

DEFAULT_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "brew_battle.db")

SEED_COFFEES = [
    "Cappuccino",
    "Espresso",
    "Latte",
    "Mocha",
    "Americano",
    "Macchiato",
]


def get_db_path() -> str:
    """Resolve SQLite database path from environment or local default."""
    return os.environ.get("DATABASE_PATH", DEFAULT_DB_PATH)


@contextmanager
def get_connection():
    """Open a SQLite connection with row factory and proper transaction cleanup."""
    db_path = get_db_path()
    db_dir = os.path.dirname(db_path)
    if db_dir:
        os.makedirs(db_dir, exist_ok=True)

    conn = sqlite3.connect(db_path, timeout=15.0)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA busy_timeout=5000;")
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Initialize items table and seed coffees only if the table is empty."""
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                votes INTEGER NOT NULL DEFAULT 0 CHECK (votes >= 0)
            )
            """
        )
        row = conn.execute("SELECT COUNT(*) AS count FROM items").fetchone()
        if row is not None and row["count"] == 0:
            conn.executemany(
                "INSERT INTO items (name, votes) VALUES (?, 0)",
                [(coffee,) for coffee in SEED_COFFEES],
            )


def check_health() -> bool:
    """Verify SQLite database connectivity."""
    with get_connection() as conn:
        row = conn.execute("SELECT 1 AS ok").fetchone()
        return row is not None and row["ok"] == 1


def get_all_items() -> List[Dict[str, object]]:
    """Return all coffee items ordered by vote count descending, then ID ascending."""
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT id, name, votes FROM items ORDER BY votes DESC, id ASC"
        ).fetchall()
        return [
            {
                "id": int(row["id"]),
                "name": str(row["name"]),
                "votes": int(row["votes"]),
            }
            for row in rows
        ]


def vote_item(item_id: int) -> Optional[Dict[str, object]]:
    """
    Atomically increment vote count by 1 for the given coffee ID.
    Returns the updated item dict, or None if no item exists with that ID.
    """
    with get_connection() as conn:
        cursor = conn.execute(
            "UPDATE items SET votes = votes + 1 WHERE id = ?",
            (item_id,),
        )
        if cursor.rowcount == 0:
            return None

        row = conn.execute(
            "SELECT id, name, votes FROM items WHERE id = ?",
            (item_id,),
        ).fetchone()
        if row is None:
            return None

        return {
            "id": int(row["id"]),
            "name": str(row["name"]),
            "votes": int(row["votes"]),
        }
