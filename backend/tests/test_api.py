import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.database import init_db, get_db

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_database():
    init_db()
    # Reset purchases, budgets, and re-seed default categories for a clean deterministic test run
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM purchases;")
        cursor.execute("DELETE FROM budgets;")
        cursor.execute("DELETE FROM categories;")
        from backend.app.database import DEFAULT_CATEGORIES
        from datetime import datetime
        now = datetime.utcnow().isoformat()
        for cat in DEFAULT_CATEGORIES:
            cursor.execute(
                "INSERT INTO categories (name, color, icon, created_at) VALUES (?, ?, ?, ?);",
                (cat["name"], cat["color"], cat["icon"], now),
            )


def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


def test_categories_seeded():
    response = client.get("/api/categories")
    assert response.status_code == 200
    categories = response.json()
    assert len(categories) >= 10
    names = [c["name"] for c in categories]
    assert "Groceries" in names
    assert "Electronics" in names


def test_create_and_calculate_purchase():
    # 1. Fetch groceries category id
    cat_res = client.get("/api/categories")
    groceries = next(c for c in cat_res.json() if c["name"] == "Groceries")

    # 2. Add purchase
    purchase_data = {
        "item_name": "Organic Almond Milk",
        "category_id": groceries["id"],
        "quantity": 3.0,
        "unit_price": 4.50,
        "purchase_date": "2026-10-25",
        "vendor": "Whole Foods",
        "notes": "Weekly essentials",
    }
    create_res = client.post("/api/purchases", json=purchase_data)
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["id"] > 0
    assert created["item_name"] == "Organic Almond Milk"
    assert created["category_name"] == "Groceries"
    # Verification: Quantity * Unit Price = 3.0 * 4.50 = 13.50
    assert created["total_amount"] == 13.50

    # 3. Verify in list
    list_res = client.get("/api/purchases")
    assert list_res.status_code == 200
    list_data = list_res.json()
    assert list_data["total_count"] == 1
    assert list_data["total_amount_sum"] == 13.50

    # 4. Verify in dashboard
    dash_res = client.get("/api/analytics/dashboard")
    assert dash_res.status_code == 200
    dash_data = dash_res.json()
    assert dash_data["total_spending"] == 13.50
    assert dash_data["total_purchases"] == 1
    assert dash_data["average_purchase_value"] == 13.50
    assert dash_data["most_purchased_category"] == "Groceries"


def test_validation_rejects_invalid_purchases():
    cat_res = client.get("/api/categories")
    first_cat = cat_res.json()[0]

    # Negative unit price
    res1 = client.post("/api/purchases", json={
        "item_name": "Test",
        "category_id": first_cat["id"],
        "quantity": 1,
        "unit_price": -5,
        "purchase_date": "2026-10-25"
    })
    assert res1.status_code == 422

    # Zero or negative quantity
    res2 = client.post("/api/purchases", json={
        "item_name": "Test",
        "category_id": first_cat["id"],
        "quantity": 0,
        "unit_price": 10,
        "purchase_date": "2026-10-25"
    })
    assert res2.status_code == 422

    # Empty item name
    res3 = client.post("/api/purchases", json={
        "item_name": "   ",
        "category_id": first_cat["id"],
        "quantity": 1,
        "unit_price": 10,
        "purchase_date": "2026-10-25"
    })
    assert res3.status_code == 422


def test_edit_purchase():
    cat_res = client.get("/api/categories")
    groceries = next(c for c in cat_res.json() if c["name"] == "Groceries")

    create_res = client.post("/api/purchases", json={
        "item_name": "Apples",
        "category_id": groceries["id"],
        "quantity": 2.0,
        "unit_price": 5.0,
        "purchase_date": "2026-10-26"
    })
    p_id = create_res.json()["id"]

    # Edit quantity to 4.0
    edit_res = client.put(f"/api/purchases/{p_id}", json={
        "quantity": 4.0
    })
    assert edit_res.status_code == 200
    updated = edit_res.json()
    assert updated["quantity"] == 4.0
    # Total should be dynamically recalculated: 4.0 * 5.0 = 20.0
    assert updated["total_amount"] == 20.0


def test_delete_purchase():
    cat_res = client.get("/api/categories")
    cat = cat_res.json()[0]

    create_res = client.post("/api/purchases", json={
        "item_name": "Temp Item",
        "category_id": cat["id"],
        "quantity": 1.0,
        "unit_price": 10.0,
        "purchase_date": "2026-10-26"
    })
    p_id = create_res.json()["id"]

    del_res = client.delete(f"/api/purchases/{p_id}")
    assert del_res.status_code == 200

    # Ensure deleted
    get_res = client.get(f"/api/purchases/{p_id}")
    assert get_res.status_code == 404


def test_category_safe_deletion_prevented_when_in_use():
    cat_res = client.get("/api/categories")
    electronics = next(c for c in cat_res.json() if c["name"] == "Electronics")

    # Add a purchase in Electronics
    client.post("/api/purchases", json={
        "item_name": "Wireless Mouse",
        "category_id": electronics["id"],
        "quantity": 1.0,
        "unit_price": 25.0,
        "purchase_date": "2026-10-26"
    })

    # Try deleting Electronics directly
    del_res = client.delete(f"/api/categories/{electronics['id']}")
    assert del_res.status_code == 409  # Conflict, category in use

    # Reassign to Other
    other_cat = next(c for c in cat_res.json() if c["name"] == "Other")
    reassign_res = client.post(f"/api/categories/{electronics['id']}/reassign-and-delete", json={
        "new_category_id": other_cat["id"]
    })
    assert reassign_res.status_code == 200

    # Verify mouse is now in Other
    purchases = client.get("/api/purchases").json()["items"]
    assert purchases[0]["category_name"] == "Other"


def test_csv_export():
    cat_res = client.get("/api/categories")
    cat = cat_res.json()[0]

    client.post("/api/purchases", json={
        "item_name": "Test CSV Item",
        "category_id": cat["id"],
        "quantity": 2.0,
        "unit_price": 15.50,
        "purchase_date": "2026-10-20",
        "vendor": "Supermarket, Inc.",
        "notes": 'Special "sale" price\nwith newline',
    })

    csv_res = client.get("/api/reports/export-csv")
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    text = csv_res.text
    assert "Purchase ID,Item Name,Category" in text
    assert "Test CSV Item" in text
    assert "31.00" in text
