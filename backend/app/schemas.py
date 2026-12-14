from pydantic import BaseModel, Field, field_validator, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime, date


# ========================
# Category Schemas
# ========================

class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=50, description="Category name")
    color: str = Field(default="#2563EB", description="Hex color code")
    icon: str = Field(default="Tag", description="Lucide icon identifier")

    @field_validator("name")
    def validate_name(cls, v: str) -> str:
        trimmed = v.strip()
        if not trimmed:
            raise ValueError("Category name cannot be empty")
        return trimmed


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=50)
    color: Optional[str] = None
    icon: Optional[str] = None

    @field_validator("name")
    def validate_name(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            trimmed = v.strip()
            if not trimmed:
                raise ValueError("Category name cannot be empty")
            return trimmed
        return v


class CategoryResponse(CategoryBase):
    id: int
    created_at: str

    model_config = ConfigDict(from_attributes=True)


class CategoryStatsResponse(CategoryResponse):
    purchase_count: int
    total_spending: float


class CategoryReassignAndDelete(BaseModel):
    new_category_id: int


# ========================
# Purchase Schemas
# ========================

class PurchaseBase(BaseModel):
    item_name: str = Field(..., min_length=1, max_length=150, description="Purchased item name")
    category_id: int = Field(..., description="Category ID")
    quantity: float = Field(..., gt=0, description="Quantity purchased (> 0)")
    unit_price: float = Field(..., ge=0, description="Price per unit (>= 0)")
    purchase_date: str = Field(..., description="Purchase date in YYYY-MM-DD")
    vendor: Optional[str] = Field(default="", max_length=100, description="Store or vendor name")
    notes: Optional[str] = Field(default="", max_length=500, description="Optional notes")

    @field_validator("item_name")
    def validate_item_name(cls, v: str) -> str:
        trimmed = v.strip()
        if not trimmed:
            raise ValueError("Item name cannot be empty or only spaces")
        return trimmed

    @field_validator("purchase_date")
    def validate_purchase_date(cls, v: str) -> str:
        trimmed = v.strip()
        try:
            date.fromisoformat(trimmed)
        except ValueError:
            raise ValueError("Purchase date must be a valid date in YYYY-MM-DD format")
        return trimmed

    @field_validator("quantity")
    def validate_quantity(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("Quantity must be greater than zero")
        return round(v, 4)

    @field_validator("unit_price")
    def validate_unit_price(cls, v: float) -> float:
        if v < 0:
            raise ValueError("Unit price cannot be negative")
        return round(v, 2)


class PurchaseCreate(PurchaseBase):
    pass


class PurchaseUpdate(BaseModel):
    item_name: Optional[str] = None
    category_id: Optional[int] = None
    quantity: Optional[float] = None
    unit_price: Optional[float] = None
    purchase_date: Optional[str] = None
    vendor: Optional[str] = None
    notes: Optional[str] = None

    @field_validator("item_name")
    def validate_item_name(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            trimmed = v.strip()
            if not trimmed:
                raise ValueError("Item name cannot be empty")
            return trimmed
        return v

    @field_validator("purchase_date")
    def validate_purchase_date(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            trimmed = v.strip()
            try:
                date.fromisoformat(trimmed)
            except ValueError:
                raise ValueError("Purchase date must be in YYYY-MM-DD format")
            return trimmed
        return v

    @field_validator("quantity")
    def validate_quantity(cls, v: Optional[float]) -> Optional[float]:
        if v is not None:
            if v <= 0:
                raise ValueError("Quantity must be greater than zero")
            return round(v, 4)
        return v

    @field_validator("unit_price")
    def validate_unit_price(cls, v: Optional[float]) -> Optional[float]:
        if v is not None:
            if v < 0:
                raise ValueError("Unit price cannot be negative")
            return round(v, 2)
        return v


class PurchaseResponse(BaseModel):
    id: int
    item_name: str
    category_id: int
    category_name: str
    category_color: Optional[str] = "#2563EB"
    category_icon: Optional[str] = "Tag"
    quantity: float
    unit_price: float
    total_amount: float
    purchase_date: str
    vendor: str
    notes: str
    created_at: str
    updated_at: str

    model_config = ConfigDict(from_attributes=True)


class PurchasesListResponse(BaseModel):
    items: List[PurchaseResponse]
    total_count: int
    page: int
    page_size: int
    total_pages: int
    total_amount_sum: float


# ========================
# Budget Schemas
# ========================

class BudgetCreate(BaseModel):
    month: str = Field(..., pattern=r"^\d{4}-(0[1-9]|1[0-2])$", description="Month in YYYY-MM")
    category_id: Optional[int] = Field(None, description="Category ID or None for overall budget")
    amount: float = Field(..., ge=0, description="Target budget amount")


class BudgetResponse(BaseModel):
    id: int
    month: str
    category_id: Optional[int]
    category_name: Optional[str]
    amount: float
    actual_spending: float
    remaining_amount: float
    percentage_used: float
    is_exceeded: bool
    created_at: str
    updated_at: str


# ========================
# Dashboard & Analytics Schemas
# ========================

class DashboardSummaryResponse(BaseModel):
    total_spending: float
    total_purchases: int
    average_purchase_value: float
    most_purchased_category: Optional[str]
    most_purchased_category_count: int
    recent_purchases: List[PurchaseResponse]
    insights: List[Dict[str, Any]]


class SpendingTrendPoint(BaseModel):
    date: str
    amount: float
    count: int


class CategoryBreakdownItem(BaseModel):
    category_id: int
    category_name: str
    color: str
    icon: str
    total_amount: float
    purchase_count: int
    percentage: float


class MonthlySpendingItem(BaseModel):
    month: str  # YYYY-MM
    month_name: str
    total_amount: float
    purchase_count: int


class AnalyticsResponse(BaseModel):
    overview: DashboardSummaryResponse
    category_breakdown: List[CategoryBreakdownItem]
    spending_trends: List[SpendingTrendPoint]
    monthly_spending: List[MonthlySpendingItem]
    highest_value_purchases: List[PurchaseResponse]
    vendor_spending: List[Dict[str, Any]]


# ========================
# Settings Schemas
# ========================

class SettingsResponse(BaseModel):
    currency_code: str
    currency_symbol: str
    date_format: str


class SettingsUpdate(BaseModel):
    currency_code: Optional[str] = None
    currency_symbol: Optional[str] = None
    date_format: Optional[str] = None
