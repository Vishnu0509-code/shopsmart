import csv
import io
import json
from fastapi import APIRouter, Query, Response, UploadFile, File, HTTPException
from typing import Optional, List, Dict, Any
from datetime import datetime

from ..database import get_db
from ..schemas import PurchaseResponse

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/summary")
def get_report_summary(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    category_id: Optional[int] = None,
    vendor: Optional[str] = None,
):
    with get_db() as conn:
        cursor = conn.cursor()

        conditions = []
        params = []
        if start_date:
            conditions.append("p.purchase_date >= ?")
            params.append(start_date)
        if end_date:
            conditions.append("p.purchase_date <= ?")
            params.append(end_date)
        if category_id:
            conditions.append("p.category_id = ?")
            params.append(category_id)
        if vendor:
            conditions.append("p.vendor LIKE ?")
            params.append(f"%{vendor.strip()}%")

        where_clause = " WHERE " + " AND ".join(conditions) if conditions else ""

        # Total metrics
        cursor.execute(f"""
            SELECT 
                COALESCE(SUM(p.total_amount), 0) as total_spending,
                COUNT(*) as total_purchases
            FROM purchases p
            {where_clause};
        """, params)
        row = cursor.fetchone()
        total_spending = round(row["total_spending"], 2)
        total_purchases = row["total_purchases"]
        avg_value = round(total_spending / total_purchases, 2) if total_purchases > 0 else 0.0

        # Category breakdown
        cursor.execute(f"""
            SELECT 
                p.category_name,
                COALESCE(c.color, '#2563EB') as color,
                COALESCE(SUM(p.total_amount), 0) as total_amount,
                COUNT(p.id) as purchase_count
            FROM purchases p
            LEFT JOIN categories c ON p.category_id = c.id
            {where_clause}
            GROUP BY p.category_name
            ORDER BY total_amount DESC;
        """, params)
        cat_rows = cursor.fetchall()
        category_breakdown = [
            {
                "category_name": r["category_name"],
                "color": r["color"],
                "total_amount": round(r["total_amount"], 2),
                "purchase_count": r["purchase_count"],
                "percentage": round((r["total_amount"] / total_spending) * 100, 1) if total_spending > 0 else 0.0,
            }
            for r in cat_rows
        ]

        # Top 5 purchases
        cursor.execute(f"""
            SELECT p.id, p.item_name, p.category_name, p.total_amount, p.purchase_date, p.vendor
            FROM purchases p
            {where_clause}
            ORDER BY p.total_amount DESC
            LIMIT 5;
        """, params)
        top_purchases = [
            {
                "id": r["id"],
                "item_name": r["item_name"],
                "category_name": r["category_name"],
                "total_amount": round(r["total_amount"], 2),
                "purchase_date": r["purchase_date"],
                "vendor": r["vendor"] or "",
            }
            for r in cursor.fetchall()
        ]

        return {
            "total_spending": total_spending,
            "total_purchases": total_purchases,
            "average_purchase_value": avg_value,
            "category_breakdown": category_breakdown,
            "top_purchases": top_purchases,
            "filters_applied": {
                "start_date": start_date,
                "end_date": end_date,
                "category_id": category_id,
                "vendor": vendor,
            },
        }


@router.get("/export-csv")
def export_purchases_csv(
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    vendor: Optional[str] = None,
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

        cursor.execute(f"""
            SELECT 
                p.id, p.item_name, p.category_name, p.quantity,
                p.unit_price, p.total_amount, p.purchase_date,
                p.vendor, p.notes, p.created_at
            FROM purchases p
            {where_clause}
            ORDER BY p.purchase_date DESC, p.id DESC;
        """, params)
        rows = cursor.fetchall()

        output = io.StringIO()
        writer = csv.writer(output, quoting=csv.QUOTE_MINIMAL)
        
        # Meaningful headers
        writer.writerow([
            "Purchase ID",
            "Item Name",
            "Category",
            "Quantity",
            "Unit Price",
            "Total Amount",
            "Purchase Date",
            "Store/Vendor",
            "Notes",
            "Record Created At",
        ])

        for r in rows:
            writer.writerow([
                r["id"],
                r["item_name"],
                r["category_name"],
                f"{r['quantity']:.2f}",
                f"{r['unit_price']:.2f}",
                f"{r['total_amount']:.2f}",
                r["purchase_date"],
                r["vendor"] or "",
                r["notes"] or "",
                r["created_at"],
            ])

        csv_content = output.getvalue()
        now_str = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"shopsmart_purchases_{now_str}.csv"

        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )


@router.get("/export-json")
def export_backup_json():
    with get_db() as conn:
        cursor = conn.cursor()

        cursor.execute("SELECT * FROM categories ORDER BY id ASC;")
        categories = [dict(r) for r in cursor.fetchall()]

        cursor.execute("SELECT * FROM purchases ORDER BY id ASC;")
        purchases = [dict(r) for r in cursor.fetchall()]

        cursor.execute("SELECT * FROM budgets ORDER BY id ASC;")
        budgets = [dict(r) for r in cursor.fetchall()]

        cursor.execute("SELECT * FROM settings;")
        settings = {r["key"]: r["value"] for r in cursor.fetchall()}

        backup_data = {
            "version": "1.0",
            "exported_at": datetime.utcnow().isoformat(),
            "categories": categories,
            "purchases": purchases,
            "budgets": budgets,
            "settings": settings,
        }

        now_str = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"shopsmart_backup_{now_str}.json"

        return Response(
            content=json.dumps(backup_data, indent=2),
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )


@router.post("/import-json")
async def import_backup_json(file: UploadFile = File(...)):
    try:
        content = await file.read()
        data = json.loads(content.decode("utf-8"))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid JSON file format: {str(e)}")

    if "purchases" not in data or "categories" not in data:
        raise HTTPException(status_code=400, detail="JSON backup is missing 'purchases' or 'categories' tables")

    with get_db() as conn:
        cursor = conn.cursor()

        # Insert categories
        cat_id_map = {}
        for cat in data["categories"]:
            cursor.execute("SELECT id FROM categories WHERE LOWER(name) = LOWER(?);", (cat["name"].strip(),))
            existing = cursor.fetchone()
            if existing:
                cat_id_map[cat["id"]] = existing["id"]
            else:
                cursor.execute(
                    "INSERT INTO categories (name, color, icon, created_at) VALUES (?, ?, ?, ?);",
                    (cat["name"].strip(), cat.get("color", "#2563EB"), cat.get("icon", "Tag"), cat.get("created_at", datetime.utcnow().isoformat())),
                )
                cat_id_map[cat["id"]] = cursor.lastrowid

        imported_purchases = 0
        for p in data["purchases"]:
            new_cat_id = cat_id_map.get(p.get("category_id"))
            if not new_cat_id:
                # default category
                cursor.execute("SELECT id, name FROM categories LIMIT 1;")
                def_cat = cursor.fetchone()
                new_cat_id = def_cat["id"]
                p_cat_name = def_cat["name"]
            else:
                cursor.execute("SELECT name FROM categories WHERE id = ?;", (new_cat_id,))
                p_cat_name = cursor.fetchone()["name"]

            qty = float(p.get("quantity", 1))
            unit_p = float(p.get("unit_price", 0))
            tot_amt = round(qty * unit_p, 2)

            cursor.execute("""
                INSERT INTO purchases (
                    item_name, category_id, category_name, quantity, unit_price,
                    total_amount, purchase_date, vendor, notes, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            """, (
                p.get("item_name", "Imported Item"),
                new_cat_id,
                p_cat_name,
                qty,
                unit_p,
                tot_amt,
                p.get("purchase_date", datetime.now().strftime("%Y-%m-%d")),
                p.get("vendor", ""),
                p.get("notes", ""),
                p.get("created_at", datetime.utcnow().isoformat()),
                datetime.utcnow().isoformat(),
            ))
            imported_purchases += 1

        return {
            "success": True,
            "message": f"Successfully imported {imported_purchases} purchase record(s)",
            "imported_purchases": imported_purchases,
        }
