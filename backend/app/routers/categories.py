from fastapi import APIRouter, HTTPException, status
from typing import List
from datetime import datetime
import sqlite3

from ..database import get_db
from ..schemas import (
    CategoryCreate,
    CategoryUpdate,
    CategoryResponse,
    CategoryStatsResponse,
    CategoryReassignAndDelete,
)

router = APIRouter(prefix="/api/categories", tags=["categories"])


@router.get("", response_model=List[CategoryStatsResponse])
def get_categories():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                c.id, c.name, c.color, c.icon, c.created_at,
                COUNT(p.id) as purchase_count,
                COALESCE(SUM(p.total_amount), 0) as total_spending
            FROM categories c
            LEFT JOIN purchases p ON c.id = p.category_id
            GROUP BY c.id
            ORDER BY c.name ASC;
        """)
        rows = cursor.fetchall()
        return [
            CategoryStatsResponse(
                id=row["id"],
                name=row["name"],
                color=row["color"],
                icon=row["icon"],
                created_at=row["created_at"],
                purchase_count=row["purchase_count"],
                total_spending=round(row["total_spending"], 2),
            )
            for row in rows
        ]


@router.post("", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(payload: CategoryCreate):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM categories WHERE LOWER(name) = LOWER(?);", (payload.name.strip(),))
        if cursor.fetchone():
            raise HTTPException(status_code=400, detail=f"Category '{payload.name.strip()}' already exists")

        now = datetime.utcnow().isoformat()
        cursor.execute(
            "INSERT INTO categories (name, color, icon, created_at) VALUES (?, ?, ?, ?);",
            (payload.name.strip(), payload.color, payload.icon, now),
        )
        new_id = cursor.lastrowid
        return CategoryResponse(
            id=new_id,
            name=payload.name.strip(),
            color=payload.color,
            icon=payload.icon,
            created_at=now,
        )


@router.put("/{category_id}", response_model=CategoryResponse)
def update_category(category_id: int, payload: CategoryUpdate):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM categories WHERE id = ?;", (category_id,))
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Category not found")

        name = payload.name.strip() if payload.name is not None else existing["name"]
        color = payload.color if payload.color is not None else existing["color"]
        icon = payload.icon if payload.icon is not None else existing["icon"]

        # Check duplicate name if changed
        if payload.name is not None and payload.name.strip().lower() != existing["name"].lower():
            cursor.execute("SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id != ?;", (name, category_id))
            if cursor.fetchone():
                raise HTTPException(status_code=400, detail=f"Category '{name}' already exists")

        cursor.execute(
            "UPDATE categories SET name = ?, color = ?, icon = ? WHERE id = ?;",
            (name, color, icon, category_id),
        )

        # Keep denormalized category_name in purchases in sync
        cursor.execute(
            "UPDATE purchases SET category_name = ? WHERE category_id = ?;",
            (name, category_id),
        )

        return CategoryResponse(
            id=category_id,
            name=name,
            color=color,
            icon=icon,
            created_at=existing["created_at"],
        )


@router.delete("/{category_id}", status_code=status.HTTP_200_OK)
def delete_category(category_id: int):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM categories WHERE id = ?;", (category_id,))
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Category not found")

        # Check if purchases are linked
        cursor.execute("SELECT COUNT(*) as count FROM purchases WHERE category_id = ?;", (category_id,))
        purchase_count = cursor.fetchone()["count"]

        if purchase_count > 0:
            raise HTTPException(
                status_code=409,
                detail={
                    "error": "CATEGORY_IN_USE",
                    "message": f"Category '{existing['name']}' has {purchase_count} linked purchase(s). Reassign them to another category before deleting.",
                    "purchase_count": purchase_count,
                    "category_id": category_id,
                },
            )

        cursor.execute("DELETE FROM categories WHERE id = ?;", (category_id,))
        return {"success": True, "message": f"Category '{existing['name']}' deleted successfully"}


@router.post("/{category_id}/reassign-and-delete", status_code=status.HTTP_200_OK)
def reassign_and_delete_category(category_id: int, payload: CategoryReassignAndDelete):
    with get_db() as conn:
        cursor = conn.cursor()
        if category_id == payload.new_category_id:
            raise HTTPException(status_code=400, detail="Cannot reassign purchases to the same category being deleted")

        cursor.execute("SELECT name FROM categories WHERE id = ?;", (category_id,))
        old_cat = cursor.fetchone()
        if not old_cat:
            raise HTTPException(status_code=404, detail="Category to delete not found")

        cursor.execute("SELECT name FROM categories WHERE id = ?;", (payload.new_category_id,))
        target_cat = cursor.fetchone()
        if not target_cat:
            raise HTTPException(status_code=404, detail="Target reassignment category not found")

        # Reassign all purchases to target category
        cursor.execute("""
            UPDATE purchases
            SET category_id = ?, category_name = ?, updated_at = ?
            WHERE category_id = ?;
        """, (payload.new_category_id, target_cat["name"], datetime.utcnow().isoformat(), category_id))
        reassigned_count = cursor.rowcount

        # Delete old category
        cursor.execute("DELETE FROM categories WHERE id = ?;", (category_id,))

        return {
            "success": True,
            "message": f"Successfully reassigned {reassigned_count} purchase(s) to '{target_cat['name']}' and deleted '{old_cat['name']}'.",
            "reassigned_count": reassigned_count,
        }
