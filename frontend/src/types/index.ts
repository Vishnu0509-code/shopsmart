export interface Purchase {
  id: number;
  item_name: string;
  category_id: number;
  category_name: string;
  category_color?: string;
  category_icon?: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  purchase_date: string;
  vendor: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface PurchaseCreatePayload {
  item_name: string;
  category_id: number;
  quantity: number;
  unit_price: number;
  purchase_date: string;
  vendor?: string;
  notes?: string;
}

export interface PurchaseUpdatePayload {
  item_name?: string;
  category_id?: number;
  quantity?: number;
  unit_price?: number;
  purchase_date?: string;
  vendor?: string;
  notes?: string;
}

export interface PurchasesListResponse {
  items: Purchase[];
  total_count: number;
  page: number;
  page_size: number;
  total_pages: number;
  total_amount_sum: number;
}

export interface Category {
  id: number;
  name: string;
  color: string;
  icon: string;
  created_at: string;
  purchase_count?: number;
  total_spending?: number;
}

export interface CategoryCreatePayload {
  name: string;
  color: string;
  icon: string;
}

export interface CategoryUpdatePayload {
  name?: string;
  color?: string;
  icon?: string;
}

export interface Insight {
  id: string;
  type: string;
  title: string;
  description: string;
  value: number;
  badge: string;
  status: 'positive' | 'negative' | 'neutral' | 'info';
}

export interface DashboardSummary {
  total_spending: number;
  total_purchases: number;
  average_purchase_value: number;
  most_purchased_category: string | null;
  most_purchased_category_count: number;
  recent_purchases: Purchase[];
  insights: Insight[];
}

export interface SpendingTrendPoint {
  date: string;
  amount: number;
  count: number;
}

export interface CategoryBreakdownItem {
  category_id: number;
  category_name: string;
  color: string;
  icon: string;
  total_amount: number;
  purchase_count: number;
  percentage: number;
}

export interface MonthlySpendingItem {
  month: string;
  month_name: string;
  total_amount: number;
  purchase_count: number;
}

export interface AnalyticsData {
  overview: DashboardSummary;
  category_breakdown: CategoryBreakdownItem[];
  spending_trends: SpendingTrendPoint[];
  monthly_spending: MonthlySpendingItem[];
  highest_value_purchases: Purchase[];
  vendor_spending: { vendor: string; total_amount: number; count: number }[];
}

export interface Budget {
  id: number;
  month: string;
  category_id: number | null;
  category_name: string;
  amount: number;
  actual_spending: number;
  remaining_amount: number;
  percentage_used: number;
  is_exceeded: boolean;
  created_at: string;
  updated_at: string;
}

export interface BudgetCreatePayload {
  month: string;
  category_id?: number | null;
  amount: number;
}

export interface Settings {
  currency_code: string;
  currency_symbol: string;
  date_format: string;
}

export interface SettingsUpdatePayload {
  currency_code?: string;
  currency_symbol?: string;
  date_format?: string;
}

export interface ReportSummary {
  total_spending: number;
  total_purchases: number;
  average_purchase_value: number;
  category_breakdown: {
    category_name: string;
    color: string;
    total_amount: number;
    purchase_count: number;
    percentage: number;
  }[];
  top_purchases: {
    id: number;
    item_name: string;
    category_name: string;
    total_amount: number;
    purchase_date: string;
    vendor: string;
  }[];
  filters_applied: {
    start_date?: string;
    end_date?: string;
    category_id?: number;
    vendor?: string;
  };
}
