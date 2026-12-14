from fastapi import APIRouter, HTTPException, Query, status
from typing import Optional, List
from datetime import datetime

from ..database import get_db
from ..schemas import BudgetCreate, BudgetResponse

router = APIRouter(prefix="/api/budgets", tags=["budgets"])


@router.get("", response_model=List[BudgetResponse])
def get_budgets(month: Optional[str] = Query(None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$")):
    target_month = month or datetime.now().strftime("%Y-%m")

    with get_db() as conn:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT 
                b.id, b.month, b.category_id, b.amount, b.created_at, b.updated_at,
                c.name as category_name
            FROM budgets b
            LEFT JOIN categories c ON b.category_id = c.id
            WHERE b.month = ?
            ORDER BY b.category_id IS NOT NULL, c.name ASC;
        """, (target_month,))
        rows = cursor.fetchall()

        budgets = []
        for r in rows:
            cat_id = r["category_id"]
            if cat_id is None:
                # Overall monthly spending
                cursor.execute("""
                    SELECT COALESCE(SUM(total_amount), 0) as actual
                    FROM purchases
                    WHERE purchase_date LIKE ?;
                """, (f"{target_month}%",))
            else:
                cursor.execute("""
                    SELECT COALESCE(SUM(total_amount), 0) as actual
                    FROM purchases
                    WHERE purchase_date LIKE ? AND category_id = ?;
                """, (f"{target_month}%", cat_id))

            actual_spend = round(cursor.fetchone()["actual"], 2)
            budget_amt = round(r["amount"], 2)
            remaining = round(budget_amt - actual_spend, 2)
            pct_used = round((actual_spend / budget_amt) * 100, 1) if budget_amt > 0 else 0.0

            budgets.append(BudgetResponse(
                id=r["id"],
                month=r["month"],
                category_id=cat_id,
                category_name=r["category_name"] or "Overall Monthly Budget",
                amount=budget_amt,
                actual_spending=actual_spend,
                remaining_amount=remaining,
                percentage_used=pct_used,
                is_exceeded=actual_spend > budget_amt,
                created_at=r["created_at"],
                updated_at=r["updated_at"],
            ))

        return budgets


@router.post("", response_model=BudgetResponse, status_code=status.HTTP_201_CREATED)
def upsert_budget(payload: BudgetCreate):
    with get_db() as conn:
        cursor = conn.cursor()

        category_name = "Overall Monthly Budget"
        if payload.category_id is not None:
            cursor.execute("SELECT name FROM categories WHERE id = ?;", (payload.category_id,))
            cat_row = cursor.fetchone()
            if not cat_row:
                raise HTTPException(status_code=400, detail="Category does not exist")
            category_name = cat_row["name"]

        now = datetime.utcnow().isoformat()

        cursor.execute("""
            INSERT INTO budgets (month, category_id, amount, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(month, category_id) DO UPDATE SET
                amount = excluded.amount,
                updated_at = excluded.updated_at;
        """, (payload.month, payload.category_id, payload.amount, now, now))

        cursor.execute("""
            SELECT id, month, category_id, amount, created_at, updated_at
            FROM budgets
            WHERE month = ? AND (
                (category_id IS NULL AND ? IS NULL) OR
                (category_id = ?)
            );
        """, (payload.month, payload.category_id, payload.category_id))
        saved = cursor.fetchone()

        # Calculate actual spending
        if payload.category_id is None:
            cursor.execute("SELECT COALESCE(SUM(total_amount), 0) as actual FROM purchases WHERE purchase_date LIKE ?;", (f"{payload.month}%",))
        else:
            cursor.execute("SELECT COALESCE(SUM(total_amount), 0) as actual FROM purchases WHERE purchase_date LIKE ? AND category_id = ?;", (f"{payload.month}%", payload.category_id))
        actual_spend = round(cursor.fetchone()["actual"], 2)
        budget_amt = round(saved["amount"], 2)
        remaining = round(budget_amt - actual_spend, 2)
        pct_used = round((actual_spend / budget_amt) * 100, 1) if budget_amt > 0 else 0.0

        return BudgetResponse(
            id=saved["id"],
            month=saved["month"],
            category_id=saved["category_id"],
            category_name=category_name,
            amount=budget_amt,
            actual_spending=actual_spend,
            remaining_amount=remaining,
            percentage_used=pct_used,
            is_exceeded=actual_spend > budget_amt,
            created_at=saved["created_at"],
            updated_at=saved["updated_at"],
        )


@router.delete("/{budget_id}", status_code=status.HTTP_200_OK)
def delete_budget(budget_id: int):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM budgets WHERE id = ?;", (budget_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Budget not found")

        cursor.execute("DELETE FROM budgets WHERE id = ?;", (budget_id,))
        return {"success": True, "message": f"Budget #{budget_id} deleted"}
