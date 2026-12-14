from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from .database import init_db
from .routers import (
    purchases,
    categories,
    analytics,
    reports,
    budgets,
    settings,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: initialize database schema and sensible defaults
    init_db()
    yield
    # Shutdown logic if needed


app = FastAPI(
    title="ShopSmart API",
    description="Backend API for ShopSmart — Smart Purchase Optimizer",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(purchases.router)
app.include_router(categories.router)
app.include_router(analytics.router)
app.include_router(reports.router)
app.include_router(budgets.router)
app.include_router(settings.router)


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "ShopSmart API",
        "version": "1.0.0",
    }
