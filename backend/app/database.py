import sqlite3
import os
from pathlib import Path
from contextlib import contextmanager
from datetime import datetime

DB_DIR = Path(__file__).resolve().parent.parent / "data"
DB_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH = DB_DIR / "shopsmart.db"

DEFAULT_CATEGORIES = [
    {"name": "Groceries", "color": "#16A34A", "icon": "ShoppingCart"},
    {"name": "Electronics", "color": "#2563EB", "icon": "Laptop"},
    {"name": "Clothing", "color": "#9333EA", "icon": "Shirt"},
    {"name": "Healthcare", "color": "#E11D48", "icon": "HeartPulse"},
    {"name": "Education", "color": "#D97706", "icon": "GraduationCap"},
    {"name": "Transportation", "color": "#0284C7", "icon": "Car"},
    {"name": "Home & Utilities", "color": "#0D9488", "icon": "Home"},
    {"name": "Entertainment", "color": "#F59E0B", "icon": "Film"},
    {"name": "Personal Care", "color": "#DB2777", "icon": "Sparkles"},
    {"name": "Other", "color": "#64748B", "icon": "Package"},
]

DEFAULT_SETTINGS = {
    "currency_code": "INR",
    "currency_symbol": "₹",
    "date_format": "YYYY-MM-DD",
}


def get_db_connection():
    conn = sqlite3.connect(str(DB_PATH), timeout=20.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


@contextmanager
def get_db():
    conn = get_db_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Categories Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS categories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL COLLATE NOCASE,
                color TEXT NOT NULL,
                icon TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
        """)

        # Purchases Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS purchases (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                item_name TEXT NOT NULL,
                category_id INTEGER NOT NULL,
                category_name TEXT NOT NULL,
                quantity REAL NOT NULL CHECK(quantity > 0),
                unit_price REAL NOT NULL CHECK(unit_price >= 0),
                total_amount REAL NOT NULL CHECK(total_amount >= 0),
                purchase_date TEXT NOT NULL,
                vendor TEXT DEFAULT '',
                notes TEXT DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
            );
        """)

        # Indexes for fast search and analytics
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_purchases_date ON purchases(purchase_date);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_purchases_category ON purchases(category_id);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_purchases_item ON purchases(item_name);")

        # Budgets Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS budgets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                month TEXT NOT NULL,
                category_id INTEGER,
                amount REAL NOT NULL CHECK(amount >= 0),
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                UNIQUE(month, category_id),
                FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
            );
        """)

        # Settings Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
        """)

        # Seed initial categories if none exist
        cursor.execute("SELECT COUNT(*) as count FROM categories;")
        count = cursor.fetchone()["count"]
        now = datetime.utcnow().isoformat()
        if count == 0:
            for cat in DEFAULT_CATEGORIES:
                cursor.execute(
                    "INSERT INTO categories (name, color, icon, created_at) VALUES (?, ?, ?, ?);",
                    (cat["name"], cat["color"], cat["icon"], now),
                )

        # Seed initial settings if none exist
        for k, v in DEFAULT_SETTINGS.items():
            cursor.execute(
                "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?);",
                (k, v),
            )
