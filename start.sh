#!/usr/bin/env bash
set -e

# ShopSmart — Smart Purchase Optimizer
# One-click startup script for both Backend and Frontend

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "=========================================================="
echo " Starting ShopSmart — Smart Purchase Optimizer"
echo "=========================================================="

# 1. Setup Backend virtual environment if missing
if [ ! -d "backend/venv" ]; then
    echo "Creating Python virtual environment in backend/venv..."
    python3 -m venv backend/venv
    echo "Installing backend dependencies..."
    ./backend/venv/bin/pip install --upgrade pip
    ./backend/venv/bin/pip install -r backend/requirements.txt
fi

# 2. Setup Frontend dependencies if node_modules missing
if [ ! -d "frontend/node_modules" ]; then
    echo "Installing frontend dependencies..."
    (cd frontend && npm install)
fi

# 3. Start Backend in background
echo "Starting FastAPI backend on http://127.0.0.1:8000..."
./backend/venv/bin/uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 &
BACKEND_PID=$!

# Trap cleanup on exit
cleanup() {
    echo ""
    echo "Shutting down ShopSmart services..."
    kill $BACKEND_PID 2>/dev/null || true
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# Give backend a moment to boot
sleep 1.5

# 4. Start Frontend
echo "Starting Vite frontend on http://127.0.0.1:5173..."
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
