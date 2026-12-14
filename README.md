# ShopSmart — Smart Purchase Optimizer

**ShopSmart** is a modern, responsive, full-stack financial purchase optimizer web application designed to help users track, manage, analyze, and optimize their purchasing activity through structured data management and persistent storage.

---

## Architecture & Technology Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 6
- **Styling**: Tailwind CSS with custom **Premium Silver & Light-Neutral Palette** (Pearl White `#FAFAF9`, Platinum `#E5E7EB`, Soft Silver `#D1D5DB`, Mist Grey `#F1F2F3`, Graphite `#374151`, Charcoal `#1F2937`, and subtle metallic accents)
- **Animation System**: Framer Motion (Page entrance transitions, scroll-triggered reveals with Intersection Observer, card hover lifts, modal dialog physics, and `prefers-reduced-motion` accessibility support)
- **Charts & Data Visualization**: Recharts (Area charts, Bar charts, Donut / Pie charts styled with coordinated graphite, slate, champagne, and sage tones)
- **Icons**: Lucide React
- **Architecture**: Modular component architecture with centralized formatting, typed API service client, and application state context.

### Backend
- **Framework**: Python 3.9+ with FastAPI
- **Data Validation & Typing**: Pydantic v2 schemas and models
- **Database**: SQLite 3 with WAL (Write-Ahead Logging), Foreign Key constraints, and optimized index structures
- **Server**: Uvicorn ASGI server
- **Automated Testing**: Pytest with FastAPI TestClient

---

## Project Structure

```
shop smart/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI app setup, CORS, lifespan startup & routing
│   │   ├── database.py          # SQLite connection manager, schema initialization, default seeds
│   │   ├── schemas.py           # Strict Pydantic models for request & response validation
│   │   ├── utils/
│   │   │   ├── __init__.py
│   │   │   └── calculations.py  # Fact-based insight generation & business calculations
│   │   └── routers/
│   │       ├── __init__.py
│   │       ├── purchases.py     # Purchases CRUD, filtering, pagination, search & sorting
│   │       ├── categories.py    # Category CRUD & safe reassignment deletion workflow
│   │       ├── analytics.py     # Dashboard summary, monthly trends & breakdown endpoints
│   │       ├── reports.py       # Date-filtered summaries, CSV export & JSON migration
│   │       ├── budgets.py       # Overall and category monthly budget target endpoints
│   │       └── settings.py      # Display preferences & explicit data wipe safety logic
│   ├── data/
│   │   └── shopsmart.db         # Persistent SQLite database file
│   ├── tests/
│   │   ├── __init__.py
│   │   └── test_api.py          # Pytest automated test suite (CRUD, calculations, safety)
│   └── requirements.txt         # Pinned Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Sidebar.tsx           # Persistent desktop sidebar & responsive mobile drawer
│   │   │   ├── TopNavbar.tsx         # Mobile header, context title & quick action button
│   │   │   ├── PurchaseModal.tsx     # Add / Edit purchase form with real-time total calculator
│   │   │   ├── ConfirmDialog.tsx     # Accessible confirmation dialog
│   │   │   ├── NotificationToast.tsx # Global action notifications
│   │   │   ├── CategoryIcon.tsx      # Dynamic category badge & icon mapper
│   │   │   └── AnimatedContainer.tsx # PageTransition, ScrollReveal & CardHover animations
│   │   ├── pages/
│   │   │   ├── DashboardPage.tsx     # 4 summary cards, spending curves, pie breakdown, recent list, insights
│   │   │   ├── PurchasesPage.tsx     # Search, filter, sortable columns, pagination & management
│   │   │   ├── CategoriesPage.tsx    # Category cards, spend allocation, safe reassignment deletion
│   │   │   ├── AnalyticsPage.tsx     # Monthly spending bar chart, category share, vendor distribution
│   │   │   ├── ReportsPage.tsx       # Date-filtered summaries, CSV export, JSON backup & restore
│   │   │   ├── BudgetsPage.tsx       # Monthly target budgets, progress bars, warning flags
│   │   │   └── SettingsPage.tsx      # Currency preference (INR, USD, EUR, etc.), date formats, database stats
│   │   ├── context/
│   │   │   └── AppContext.tsx        # Application state, notifications, settings, and modal controls
│   │   ├── services/
│   │   │   └── api.ts                # Strongly typed REST client communicating with FastAPI
│   │   ├── types/
│   │   │   └── index.ts              # TypeScript interfaces for all entities
│   │   └── utils/
│   │       └── formatters.ts         # Centralized currency, date, and number formatting
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── tsconfig.json
├── package.json                 # Top-level workspace scripts
├── start.sh                     # Automated startup script for both services
└── README.md
```

---

## Core Features

1. **Dashboard Overview**:
   - Welcome banner with instant `Add Purchase` trigger.
   - 4 Live Calculated Metric Cards:
     - **Total Spending**: Sum of monetary values of valid purchases.
     - **Total Purchases**: Count of records.
     - **Average Purchase Value**: Total divided by count ($0 when no records).
     - **Most Purchased Category**: Category with the highest transaction volume.
   - **Interactive Spending Overview**: Responsive daily area chart with selectable time frames (Last 7 days, 30 days, 90 days, or All time).
   - **Category Distribution**: Donut breakdown showing proportional allocation with exact amounts and percentages.
   - **Recent Transactions**: Displays the latest 5 purchases with item, category tag, date, quantity, and total amount.
   - **Explainable Insights**: Generated strictly from verified database records (e.g., current month total, top monthly category, largest single purchase, ticket size).

2. **Purchase Management**:
   - **Data Model**: Unique ID, item name, category ID & name, quantity, unit price, calculated total (`Quantity × Unit Price`), purchase date, store/vendor, notes, timestamps.
   - **Real-Time Dynamic Total**: Add/Edit modal automatically recalculates and displays the exact total as quantity and unit price are entered.
   - **Strict Validation**: Both frontend and backend reject negative prices, non-positive quantities, blank names, or missing dates.
   - **Filtering & Search**: Instant search across item names, stores, and notes; category filters; date range pickers; column sorting by date, amount, or name; and clean pagination.

3. **Category Management & Safe Deletion**:
   - Pre-seeded with 10 default categories (Groceries, Electronics, Clothing, Healthcare, Education, Transportation, Home & Utilities, Entertainment, Personal Care, Other).
   - Add custom categories, rename existing ones, and assign colors and icons.
   - **Safe Deletion Workflow**: If a category has associated purchase records, direct deletion is blocked (`HTTP 409 Conflict`). Users are guided through an interactive reassignment workflow to reassign existing purchases to a new category before deleting the old one.

4. **Spending Analytics**:
   - Monthly spending bar chart (last 12 months).
   - Proportional category allocation.
   - Highest-value purchases ranked list.
   - Store / vendor expenditure distribution.
   - Interactive period filters (7D, 30D, 90D, All).

5. **Reports & Exports**:
   - Date-filtered transaction summaries and category breakdown.
   - **CSV Export**: Clean CSV download with proper column headers, quoted cells handling commas and newlines, and timestamped filenames.
   - **JSON Backup & Migration**: Download full database state as a JSON file, or restore existing records from a JSON file.
   - Browser print layout for formal audits.

6. **Budget Tracking**:
   - Set overall monthly spending targets or category-specific targets.
   - Live calculation of actual spending vs. target budget.
   - Remaining budget allowance and percentage progress bar.
   - Visual alerts and warning badges when targets are exceeded.

7. **Settings & Data Preferences**:
   - Configurable display currency (INR `₹`, USD `$`, EUR `€`, GBP `£`, JPY `¥`, CAD `CA$`, AUD `AU$`, SGD `S$`).
   - Configurable date formatting (`YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY`).
   - Persistent storage monitor (database counts).
   - Explicit purchase wipe confirmation requiring exact phrase `"CLEAR ALL PURCHASES"`.

---

## Quick Start Instructions

### Option 1: Run with the One-Click Startup Script (Recommended)

```bash
./start.sh
```

This will automatically configure the Python virtual environment, install dependencies, start the FastAPI backend on `http://127.0.0.1:8000`, and start the Vite frontend on `http://127.0.0.1:5173`.

### Option 2: Run Backend and Frontend Manually

#### Backend:
```bash
# 1. Navigate and activate virtual environment
cd backend
source venv/bin/activate  # On Windows: venv\Scripts\activate

# 2. Install dependencies (if not already installed)
pip install -r requirements.txt

# 3. Start the FastAPI server
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Backend will be active at: `http://127.0.0.1:8000` (API documentation at `http://127.0.0.1:8000/docs`).

#### Frontend:
```bash
# In a new terminal:
cd frontend
npm install
npm run dev
```

Frontend will be active at: `http://127.0.0.1:5173`.

---

## Running Automated Tests

Run the backend Pytest test suite:
```bash
PYTHONPATH=. backend/venv/bin/pytest backend/tests/test_api.py -v
```

Build the production frontend bundle:
```bash
cd frontend
npm run build
```
