from fastapi import APIRouter, Query
from typing import Optional, List
from datetime import datetime, timedelta

from ..database import get_db
from ..schemas import (
    DashboardSummaryResponse,
    PurchaseResponse,
    AnalyticsResponse,
    CategoryBreakdownItem,
    SpendingTrendPoint,
    MonthlySpendingItem,
)
from ..utils.calculations import generate_insights

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/dashboard", response_model=DashboardSummaryResponse)
def get_dashboard_summary():
    with get_db() as conn:
        cursor = conn.cursor()

        # 1. Total Spending & Total Purchases
        cursor.execute("""
            SELECT 
                COALESCE(SUM(total_amount), 0) as total_spending,
                COUNT(*) as total_purchases
            FROM purchases;
        """)
        sum_row = cursor.fetchone()
        total_spending = round(sum_row["total_spending"], 2)
        total_purchases = sum_row["total_purchases"]

        # 2. Average Purchase Value
        avg_value = round(total_spending / total_purchases, 2) if total_purchases > 0 else 0.0

        # 3. Most Purchased Category
        cursor.execute("""
            SELECT category_name, COUNT(*) as cat_count
            FROM purchases
            GROUP BY category_name
            ORDER BY cat_count DESC, SUM(total_amount) DESC
            LIMIT 1;
        """)
        top_cat = cursor.fetchone()
        most_purchased_cat = top_cat["category_name"] if top_cat else None
        most_purchased_count = top_cat["cat_count"] if top_cat else 0

        # 4. Recent 5 Purchases
        cursor.execute("""
            SELECT 
                p.id, p.item_name, p.category_id, p.category_name,
                c.color as category_color, c.icon as category_icon,
                p.quantity, p.unit_price, p.total_amount,
                p.purchase_date, p.vendor, p.notes,
                p.created_at, p.updated_at
            FROM purchases p
            LEFT JOIN categories c ON p.category_id = c.id
            ORDER BY p.purchase_date DESC, p.id DESC
            LIMIT 5;
        """)
        recent_rows = cursor.fetchall()
        recent_purchases = [
            PurchaseResponse(
                id=r["id"],
                item_name=r["item_name"],
                category_id=r["category_id"],
                category_name=r["category_name"],
                category_color=r["category_color"] or "#2563EB",
                category_icon=r["category_icon"] or "Tag",
                quantity=r["quantity"],
                unit_price=r["unit_price"],
                total_amount=r["total_amount"],
                purchase_date=r["purchase_date"],
                vendor=r["vendor"] or "",
                notes=r["notes"] or "",
                created_at=r["created_at"],
                updated_at=r["updated_at"],
            )
            for r in recent_rows
        ]

        # 5. Explainable Insights
        insights = generate_insights(conn)

        return DashboardSummaryResponse(
            total_spending=total_spending,
            total_purchases=total_purchases,
            average_purchase_value=avg_value,
            most_purchased_category=most_purchased_cat,
            most_purchased_category_count=most_purchased_count,
            recent_purchases=recent_purchases,
            insights=insights,
        )


@router.get("/overview", response_model=AnalyticsResponse)
def get_analytics_overview(
    period: str = Query("30d", pattern="^(7d|30d|90d|all)$"),
    category_id: Optional[int] = None,
    vendor: Optional[str] = None,
):
    with get_db() as conn:
        cursor = conn.cursor()

        # Date range calculation
        now_dt = datetime.now()
        start_date_str = None
        if period == "7d":
            start_date_str = (now_dt - timedelta(days=7)).strftime("%Y-%m-%d")
        elif period == "30d":
            start_date_str = (now_dt - timedelta(days=30)).strftime("%Y-%m-%d")
        elif period == "90d":
            start_date_str = (now_dt - timedelta(days=90)).strftime("%Y-%m-%d")

        # Filters
        conditions = []
        params = []
        if start_date_str:
            conditions.append("p.purchase_date >= ?")
            params.append(start_date_str)
        if category_id:
            conditions.append("p.category_id = ?")
            params.append(category_id)
        if vendor:
            conditions.append("p.vendor LIKE ?")
            params.append(f"%{vendor.strip()}%")

        where_clause = " WHERE " + " AND ".join(conditions) if conditions else ""

        # Summary for filtered range
        cursor.execute(f"""
            SELECT 
                COALESCE(SUM(p.total_amount), 0) as total_spending,
                COUNT(*) as total_purchases
            FROM purchases p
            {where_clause};
        """, params)
        sum_row = cursor.fetchone()
        total_spending = round(sum_row["total_spending"], 2)
        total_purchases = sum_row["total_purchases"]
        avg_value = round(total_spending / total_purchases, 2) if total_purchases > 0 else 0.0

        # Most purchased category in filter
        cursor.execute(f"""
            SELECT p.category_name, COUNT(*) as cat_count
            FROM purchases p
            {where_clause}
            GROUP BY p.category_name
            ORDER BY cat_count DESC
            LIMIT 1;
        """, params)
        top_cat = cursor.fetchone()
        most_purchased_cat = top_cat["category_name"] if top_cat else None
        most_purchased_count = top_cat["cat_count"] if top_cat else 0

        # Recent 5 in filter
        cursor.execute(f"""
            SELECT 
                p.id, p.item_name, p.category_id, p.category_name,
                c.color as category_color, c.icon as category_icon,
                p.quantity, p.unit_price, p.total_amount,
                p.purchase_date, p.vendor, p.notes,
                p.created_at, p.updated_at
            FROM purchases p
            LEFT JOIN categories c ON p.category_id = c.id
            {where_clause}
            ORDER BY p.purchase_date DESC, p.id DESC
            LIMIT 5;
        """, params)
        recent_rows = cursor.fetchall()
        recent_purchases = [
            PurchaseResponse(
                id=r["id"],
                item_name=r["item_name"],
                category_id=r["category_id"],
                category_name=r["category_name"],
                category_color=r["category_color"] or "#2563EB",
                category_icon=r["category_icon"] or "Tag",
                quantity=r["quantity"],
                unit_price=r["unit_price"],
                total_amount=r["total_amount"],
                purchase_date=r["purchase_date"],
                vendor=r["vendor"] or "",
                notes=r["notes"] or "",
                created_at=r["created_at"],
                updated_at=r["updated_at"],
            )
            for r in recent_rows
        ]

        dashboard_summary = DashboardSummaryResponse(
            total_spending=total_spending,
            total_purchases=total_purchases,
            average_purchase_value=avg_value,
            most_purchased_category=most_purchased_cat,
            most_purchased_category_count=most_purchased_count,
            recent_purchases=recent_purchases,
            insights=generate_insights(conn),
        )

        # Category Breakdown
        cursor.execute(f"""
            SELECT 
                p.category_id, p.category_name,
                COALESCE(c.color, '#2563EB') as color,
                COALESCE(c.icon, 'Tag') as icon,
                COALESCE(SUM(p.total_amount), 0) as total_amount,
                COUNT(p.id) as purchase_count
            FROM purchases p
            LEFT JOIN categories c ON p.category_id = c.id
            {where_clause}
            GROUP BY p.category_id
            ORDER BY total_amount DESC;
        """, params)
        cat_rows = cursor.fetchall()

        category_breakdown = []
        for r in cat_rows:
            cat_total = round(r["total_amount"], 2)
            pct = round((cat_total / total_spending) * 100, 1) if total_spending > 0 else 0.0
            category_breakdown.append(CategoryBreakdownItem(
                category_id=r["category_id"],
                category_name=r["category_name"],
                color=r["color"],
                icon=r["icon"],
                total_amount=cat_total,
                purchase_count=r["purchase_count"],
                percentage=pct,
            ))

        # Spending Trends over time (grouped by date)
        cursor.execute(f"""
            SELECT 
                p.purchase_date as date,
                COALESCE(SUM(p.total_amount), 0) as amount,
                COUNT(*) as count
            FROM purchases p
            {where_clause}
            GROUP BY p.purchase_date
            ORDER BY p.purchase_date ASC;
        """, params)
        trend_rows = cursor.fetchall()
        spending_trends = [
            SpendingTrendPoint(
                date=r["date"],
                amount=round(r["amount"], 2),
                count=r["count"],
            )
            for r in trend_rows
        ]

        # Monthly Spending (last 12 months)
        cursor.execute(f"""
            SELECT 
                strftime('%Y-%m', p.purchase_date) as month,
                COALESCE(SUM(p.total_amount), 0) as total_amount,
                COUNT(*) as purchase_count
            FROM purchases p
            {where_clause}
            GROUP BY month
            ORDER BY month ASC;
        """, params)
        monthly_rows = cursor.fetchall()
        monthly_spending = []
        for r in monthly_rows:
            m_str = r["month"]
            try:
                dt_obj = datetime.strptime(m_str, "%Y-%m")
                m_name = dt_obj.strftime("%b %Y")
            except Exception:
                m_name = m_str
            monthly_spending.append(MonthlySpendingItem(
                month=m_str,
                month_name=m_name,
                total_amount=round(r["total_amount"], 2),
                purchase_count=r["purchase_count"],
            ))

        # Highest Value Purchases (top 5)
        cursor.execute(f"""
            SELECT 
                p.id, p.item_name, p.category_id, p.category_name,
                c.color as category_color, c.icon as category_icon,
                p.quantity, p.unit_price, p.total_amount,
                p.purchase_date, p.vendor, p.notes,
                p.created_at, p.updated_at
            FROM purchases p
            LEFT JOIN categories c ON p.category_id = c.id
            {where_clause}
            ORDER BY p.total_amount DESC, p.id DESC
            LIMIT 5;
        """, params)
        high_rows = cursor.fetchall()
        highest_value_purchases = [
            PurchaseResponse(
                id=r["id"],
                item_name=r["item_name"],
                category_id=r["category_id"],
                category_name=r["category_name"],
                category_color=r["category_color"] or "#2563EB",
                category_icon=r["category_icon"] or "Tag",
                quantity=r["quantity"],
                unit_price=r["unit_price"],
                total_amount=r["total_amount"],
                purchase_date=r["purchase_date"],
                vendor=r["vendor"] or "",
                notes=r["notes"] or "",
                created_at=r["created_at"],
                updated_at=r["updated_at"],
            )
            for r in high_rows
        ]

        # Vendor spending
        cursor.execute(f"""
            SELECT 
                COALESCE(NULLIF(TRIM(p.vendor), ''), 'Unspecified') as vendor_name,
                COALESCE(SUM(p.total_amount), 0) as total_amount,
                COUNT(*) as count
            FROM purchases p
            {where_clause}
            GROUP BY vendor_name
            ORDER BY total_amount DESC
            LIMIT 8;
        """, params)
        vendor_rows = cursor.fetchall()
        vendor_spending = [
            {
                "vendor": r["vendor_name"],
                "total_amount": round(r["total_amount"], 2),
                "count": r["count"],
            }
            for r in vendor_rows
        ]

        return AnalyticsResponse(
            overview=dashboard_summary,
            category_breakdown=category_breakdown,
            spending_trends=spending_trends,
            monthly_spending=monthly_spending,
            highest_value_purchases=highest_value_purchases,
            vendor_spending=vendor_spending,
        )
