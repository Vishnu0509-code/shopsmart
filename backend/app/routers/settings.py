from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from ..database import get_db
from ..schemas import SettingsResponse, SettingsUpdate

router = APIRouter(prefix="/api/settings", tags=["settings"])


class ClearDataRequest(BaseModel):
    confirmation: str = Field(..., description="Must be exactly 'CLEAR ALL PURCHASES' to prevent accidental data loss")


@router.get("", response_model=SettingsResponse)
def get_settings():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT key, value FROM settings;")
        rows = dict(cursor.fetchall())

        return SettingsResponse(
            currency_code=rows.get("currency_code", "INR"),
            currency_symbol=rows.get("currency_symbol", "₹"),
            date_format=rows.get("date_format", "YYYY-MM-DD"),
        )


@router.put("", response_model=SettingsResponse)
def update_settings(payload: SettingsUpdate):
    with get_db() as conn:
        cursor = conn.cursor()

        currency_symbols = {
            "INR": "₹",
            "USD": "$",
            "EUR": "€",
            "GBP": "£",
            "JPY": "¥",
            "CAD": "CA$",
            "AUD": "AU$",
            "SGD": "S$",
        }

        if payload.currency_code is not None:
            code = payload.currency_code.upper()
            sym = payload.currency_symbol or currency_symbols.get(code, code)
            cursor.execute("INSERT OR REPLACE INTO settings (key, value) VALUES ('currency_code', ?);", (code,))
            cursor.execute("INSERT OR REPLACE INTO settings (key, value) VALUES ('currency_symbol', ?);", (sym,))

        if payload.currency_symbol is not None and payload.currency_code is None:
            cursor.execute("INSERT OR REPLACE INTO settings (key, value) VALUES ('currency_symbol', ?);", (payload.currency_symbol,))

        if payload.date_format is not None:
            cursor.execute("INSERT OR REPLACE INTO settings (key, value) VALUES ('date_format', ?);", (payload.date_format,))

        cursor.execute("SELECT key, value FROM settings;")
        rows = dict(cursor.fetchall())

        return SettingsResponse(
            currency_code=rows.get("currency_code", "INR"),
            currency_symbol=rows.get("currency_symbol", "₹"),
            date_format=rows.get("date_format", "YYYY-MM-DD"),
        )


@router.get("/database-stats")
def get_database_stats():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total FROM purchases;")
        p_row = cursor.fetchone()
        cursor.execute("SELECT COUNT(*) as count FROM categories;")
        c_count = cursor.fetchone()["count"]
        cursor.execute("SELECT COUNT(*) as count FROM budgets;")
        b_count = cursor.fetchone()["count"]

        return {
            "total_purchases": p_row["count"],
            "total_spending": round(p_row["total"], 2),
            "total_categories": c_count,
            "total_budgets": b_count,
        }


@router.post("/clear-data", status_code=status.HTTP_200_OK)
def clear_all_purchases(payload: ClearDataRequest):
    if payload.confirmation.strip() != "CLEAR ALL PURCHASES":
        raise HTTPException(
            status_code=400,
            detail="Confirmation string does not match. You must type 'CLEAR ALL PURCHASES' exactly to confirm deletion."
        )

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM purchases;")
        cursor.execute("DELETE FROM budgets;")
        return {
            "success": True,
            "message": "All purchase records and budgets have been completely wiped. Categories and settings remain preserved.",
        }
