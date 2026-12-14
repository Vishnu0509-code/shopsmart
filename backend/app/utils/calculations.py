from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional


def calculate_total(quantity: float, unit_price: float) -> float:
    """Calculates total amount strictly as quantity * unit_price rounded to 2 decimal places."""
    return round(quantity * unit_price, 2)


def generate_insights(conn, current_date_str: Optional[str] = None) -> List[Dict[str, Any]]:
    """
    Generates explainable, fact-based insights from actual database records.
    Never invents statistics if data is insufficient.
    """
    cursor = conn.cursor()
    insights = []
    
    # Determine current year-month
    if current_date_str:
        try:
            dt = datetime.fromisoformat(current_date_str)
            cur_ym = dt.strftime("%Y-%m")
            prev_month_dt = (dt.replace(day=1) - timedelta(days=1))
            prev_ym = prev_month_dt.strftime("%Y-%m")
        except Exception:
            now = datetime.now()
            cur_ym = now.strftime("%Y-%m")
            prev_month_dt = (now.replace(day=1) - timedelta(days=1))
            prev_ym = prev_month_dt.strftime("%Y-%m")
    else:
        now = datetime.now()
        cur_ym = now.strftime("%Y-%m")
        prev_month_dt = (now.replace(day=1) - timedelta(days=1))
        prev_ym = prev_month_dt.strftime("%Y-%m")

    # 1. Total Spending this month
    cursor.execute("""
        SELECT COALESCE(SUM(total_amount), 0) as month_total, COUNT(*) as count
        FROM purchases
        WHERE purchase_date LIKE ?;
    """, (f"{cur_ym}%",))
    cur_month_row = cursor.fetchone()
    cur_month_spend = round(cur_month_row["month_total"], 2)
    cur_month_count = cur_month_row["count"]

    if cur_month_count > 0:
        insights.append({
            "id": "current_month_total",
            "type": "summary",
            "title": f"Current Month Spending ({cur_ym})",
            "description": f"You have spent on {cur_month_count} purchase{'s' if cur_month_count > 1 else ''} this month.",
            "value": cur_month_spend,
            "badge": "Active Month",
            "status": "info"
        })

        # 2. Highest-spending category this month
        cursor.execute("""
            SELECT category_name, SUM(total_amount) as cat_spend, COUNT(*) as cat_count
            FROM purchases
            WHERE purchase_date LIKE ?
            GROUP BY category_name
            ORDER BY cat_spend DESC
            LIMIT 1;
        """, (f"{cur_ym}%",))
        top_cat_row = cursor.fetchone()
        if top_cat_row:
            insights.append({
                "id": "highest_category_month",
                "type": "category",
                "title": f"Top Category in {cur_ym}",
                "description": f"'{top_cat_row['category_name']}' is your largest expense category this month ({top_cat_row['cat_count']} purchases).",
                "value": round(top_cat_row["cat_spend"], 2),
                "badge": top_cat_row["category_name"],
                "status": "neutral"
            })

    # 3. Month-over-month comparison if previous month has records
    cursor.execute("""
        SELECT COALESCE(SUM(total_amount), 0) as prev_total, COUNT(*) as prev_count
        FROM purchases
        WHERE purchase_date LIKE ?;
    """, (f"{prev_ym}%",))
    prev_row = cursor.fetchone()
    prev_total = round(prev_row["prev_total"], 2)
    prev_count = prev_row["prev_count"]

    if prev_count > 0 and cur_month_count > 0:
        diff = round(cur_month_spend - prev_total, 2)
        pct_change = round(((cur_month_spend - prev_total) / prev_total) * 100, 1) if prev_total > 0 else 0
        status = "positive" if diff < 0 else ("negative" if diff > 0 else "neutral")
        trend = "lower than" if diff < 0 else ("higher than" if diff > 0 else "equal to")
        insights.append({
            "id": "month_comparison",
            "type": "comparison",
            "title": "Month-over-Month Trend",
            "description": f"Spending is {abs(pct_change)}% ({abs(diff)}) {trend} last month ({prev_ym} was {prev_total}).",
            "value": diff,
            "badge": f"{'+' if diff > 0 else ''}{pct_change}%",
            "status": status
        })

    # 4. Most expensive purchase all-time
    cursor.execute("""
        SELECT item_name, total_amount, purchase_date, category_name
        FROM purchases
        ORDER BY total_amount DESC
        LIMIT 1;
    """)
    top_purchase = cursor.fetchone()
    if top_purchase:
        insights.append({
            "id": "highest_purchase_alltime",
            "type": "record",
            "title": "Largest Single Purchase",
            "description": f"'{top_purchase['item_name']}' in {top_purchase['category_name']} on {top_purchase['purchase_date']}.",
            "value": round(top_purchase["total_amount"], 2),
            "badge": top_purchase["item_name"],
            "status": "neutral"
        })

    # 5. Average purchase value all-time
    cursor.execute("""
        SELECT AVG(total_amount) as avg_val, COUNT(*) as total_count
        FROM purchases;
    """)
    avg_row = cursor.fetchone()
    if avg_row and avg_row["total_count"] > 1:
        insights.append({
            "id": "avg_purchase",
            "type": "average",
            "title": "Average Ticket Size",
            "description": f"Across all {avg_row['total_count']} historical purchases recorded.",
            "value": round(avg_row["avg_val"], 2),
            "badge": f"{avg_row['total_count']} items",
            "status": "info"
        })

    return insights
