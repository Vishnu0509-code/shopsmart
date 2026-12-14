from fastapi import APIRouter, HTTPException, Query, status
from typing import Optional
from datetime import datetime
import math

from ..database import get_db
from ..schemas import (
    PurchaseCreate,
    PurchaseUpdate,
    PurchaseResponse,
    PurchasesListResponse,
)
from ..utils.calculations import calculate_total

router = APIRouter(prefix="/api/purchases", tags=["purchases"])


@router.get("", response_model=PurchasesListResponse)
def get_purchases(
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    vendor: Optional[str] = None,
    sort_by: str = Query("date", pattern="^(date|amount|item_name|created_at)$"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
):
    with get_db() as conn:
        cursor = conn.cursor()

        conditions = []
        params = []

        if search:
            conditions.append("(p.item_name LIKE ? OR p.vendor LIKE ? OR p.notes LIKE ?)")
            term = f"%{search.strip()}%"
            params.extend([term, term, term])

        if category_id:
            conditions.append("p.category_id = ?")
            params.append(category_id)

        if start_date:
            conditions.append("p.purchase_date >= ?")
            params.append(start_date)

        if end_date:
            conditions.append("p.purchase_date <= ?")
            params.append(end_date)

        if vendor:
            conditions.append("p.vendor LIKE ?")
            params.append(f"%{vendor.strip()}%")

        where_clause = " WHERE " + " AND ".join(conditions) if conditions else ""

        # Count total matching rows and sum
        count_sql = f"""
            SELECT COUNT(*) as count, COALESCE(SUM(p.total_amount), 0) as total_sum
            FROM purchases p
            {where_clause};
        """
        cursor.execute(count_sql, params)
        count_row = cursor.fetchone()
        total_count = count_row["count"]
        total_amount_sum = round(count_row["total_sum"], 2)

        # Sorting mapping
        sort_column_map = {
            "date": "p.purchase_date",
            "amount": "p.total_amount",
            "item_name": "p.item_name",
            "created_at": "p.created_at",
        }
        order_col = sort_column_map.get(sort_by, "p.purchase_date")
        order_dir = "DESC" if sort_order.lower() == "desc" else "ASC"

        # Secondary sort by id for deterministic order
        order_clause = f" ORDER BY {order_col} {order_dir}, p.id {order_dir}"

        offset = (page - 1) * page_size
        total_pages = max(1, math.ceil(total_count / page_size)) if total_count > 0 else 1

        data_sql = f"""
            SELECT 
                p.id, p.item_name, p.category_id, p.category_name,
                c.color as category_color, c.icon as category_icon,
                p.quantity, p.unit_price, p.total_amount,
                p.purchase_date, p.vendor, p.notes,
                p.created_at, p.updated_at
            FROM purchases p
            LEFT JOIN categories c ON p.category_id = c.id
            {where_clause}
            {order_clause}
            LIMIT ? OFFSET ?;
        """
        cursor.execute(data_sql, params + [page_size, offset])
        rows = cursor.fetchall()

        items = [
            PurchaseResponse(
                id=row["id"],
                item_name=row["item_name"],
                category_id=row["category_id"],
                category_name=row["category_name"],
                category_color=row["category_color"] or "#2563EB",
                category_icon=row["category_icon"] or "Tag",
                quantity=row["quantity"],
                unit_price=row["unit_price"],
                total_amount=row["total_amount"],
                purchase_date=row["purchase_date"],
                vendor=row["vendor"] or "",
                notes=row["notes"] or "",
                created_at=row["created_at"],
                updated_at=row["updated_at"],
            )
            for row in rows
        ]

        return PurchasesListResponse(
            items=items,
            total_count=total_count,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
            total_amount_sum=total_amount_sum,
        )


@router.get("/{purchase_id}", response_model=PurchaseResponse)
def get_purchase(purchase_id: int):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                p.id, p.item_name, p.category_id, p.category_name,
                c.color as category_color, c.icon as category_icon,
                p.quantity, p.unit_price, p.total_amount,
                p.purchase_date, p.vendor, p.notes,
                p.created_at, p.updated_at
            FROM purchases p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.id = ?;
        """, (purchase_id,))
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Purchase record not found")

        return PurchaseResponse(
            id=row["id"],
            item_name=row["item_name"],
            category_id=row["category_id"],
            category_name=row["category_name"],
            category_color=row["category_color"] or "#2563EB",
            category_icon=row["category_icon"] or "Tag",
            quantity=row["quantity"],
            unit_price=row["unit_price"],
            total_amount=row["total_amount"],
            purchase_date=row["purchase_date"],
            vendor=row["vendor"] or "",
            notes=row["notes"] or "",
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )


@router.post("", response_model=PurchaseResponse, status_code=status.HTTP_201_CREATED)
def create_purchase(payload: PurchaseCreate):
    with get_db() as conn:
        cursor = conn.cursor()

        # Check if category exists
        cursor.execute("SELECT id, name, color, icon FROM categories WHERE id = ?;", (payload.category_id,))
        cat_row = cursor.fetchone()
        if not cat_row:
            raise HTTPException(status_code=400, detail="Specified category does not exist")

        total_amount = calculate_total(payload.quantity, payload.unit_price)
        now = datetime.utcnow().isoformat()

        cursor.execute("""
            INSERT INTO purchases (
                item_name, category_id, category_name, quantity, unit_price,
                total_amount, purchase_date, vendor, notes, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
        """, (
            payload.item_name,
            cat_row["id"],
            cat_row["name"],
            payload.quantity,
            payload.unit_price,
            total_amount,
            payload.purchase_date,
            payload.vendor or "",
            payload.notes or "",
            now,
            now,
        ))
        new_id = cursor.lastrowid

        return PurchaseResponse(
            id=new_id,
            item_name=payload.item_name,
            category_id=cat_row["id"],
            category_name=cat_row["name"],
            category_color=cat_row["color"],
            category_icon=cat_row["icon"],
            quantity=payload.quantity,
            unit_price=payload.unit_price,
            total_amount=total_amount,
            purchase_date=payload.purchase_date,
            vendor=payload.vendor or "",
            notes=payload.notes or "",
            created_at=now,
            updated_at=now,
        )


@router.put("/{purchase_id}", response_model=PurchaseResponse)
def update_purchase(purchase_id: int, payload: PurchaseUpdate):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM purchases WHERE id = ?;", (purchase_id,))
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Purchase record not found")

        item_name = payload.item_name if payload.item_name is not None else existing["item_name"]
        quantity = payload.quantity if payload.quantity is not None else existing["quantity"]
        unit_price = payload.unit_price if payload.unit_price is not None else existing["unit_price"]
        purchase_date = payload.purchase_date if payload.purchase_date is not None else existing["purchase_date"]
        vendor = payload.vendor if payload.vendor is not None else existing["vendor"]
        notes = payload.notes if payload.notes is not None else existing["notes"]
        
        category_id = existing["category_id"]
        category_name = existing["category_name"]
        
        if payload.category_id is not None and payload.category_id != existing["category_id"]:
            cursor.execute("SELECT id, name FROM categories WHERE id = ?;", (payload.category_id,))
            cat_row = cursor.fetchone()
            if not cat_row:
                raise HTTPException(status_code=400, detail="Specified category does not exist")
            category_id = cat_row["id"]
            category_name = cat_row["name"]

        total_amount = calculate_total(quantity, unit_price)
        now = datetime.utcnow().isoformat()

        cursor.execute("""
            UPDATE purchases
            SET item_name = ?, category_id = ?, category_name = ?,
                quantity = ?, unit_price = ?, total_amount = ?,
                purchase_date = ?, vendor = ?, notes = ?, updated_at = ?
            WHERE id = ?;
        """, (
            item_name,
            category_id,
            category_name,
            quantity,
            unit_price,
            total_amount,
            purchase_date,
            vendor,
            notes,
            now,
            purchase_id,
        ))

        cursor.execute("""
            SELECT 
                p.id, p.item_name, p.category_id, p.category_name,
                c.color as category_color, c.icon as category_icon,
                p.quantity, p.unit_price, p.total_amount,
                p.purchase_date, p.vendor, p.notes,
                p.created_at, p.updated_at
            FROM purchases p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.id = ?;
        """, (purchase_id,))
        updated_row = cursor.fetchone()

        return PurchaseResponse(
            id=updated_row["id"],
            item_name=updated_row["item_name"],
            category_id=updated_row["category_id"],
            category_name=updated_row["category_name"],
            category_color=updated_row["category_color"] or "#2563EB",
            category_icon=updated_row["category_icon"] or "Tag",
            quantity=updated_row["quantity"],
            unit_price=updated_row["unit_price"],
            total_amount=updated_row["total_amount"],
            purchase_date=updated_row["purchase_date"],
            vendor=updated_row["vendor"] or "",
            notes=updated_row["notes"] or "",
            created_at=updated_row["created_at"],
            updated_at=updated_row["updated_at"],
        )


@router.delete("/{purchase_id}", status_code=status.HTTP_200_OK)
def delete_purchase(purchase_id: int):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM purchases WHERE id = ?;", (purchase_id,))
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Purchase record not found")

        cursor.execute("DELETE FROM purchases WHERE id = ?;", (purchase_id,))
        return {"success": True, "message": f"Purchase #{purchase_id} successfully deleted"}
