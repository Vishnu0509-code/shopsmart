import {
  Purchase,
  PurchaseCreatePayload,
  PurchaseUpdatePayload,
  PurchasesListResponse,
  Category,
  CategoryCreatePayload,
  CategoryUpdatePayload,
  DashboardSummary,
  AnalyticsData,
  Budget,
  BudgetCreatePayload,
  Settings,
  SettingsUpdatePayload,
  ReportSummary,
} from '../types';

const API_BASE = '/api';

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    let errorDetail = 'An unexpected error occurred';
    try {
      const errorJson = await response.json();
      errorDetail = errorJson.detail || errorDetail;
      if (typeof errorDetail === 'object') {
        errorDetail = (errorDetail as any).message || JSON.stringify(errorDetail);
      }
    } catch {
      errorDetail = response.statusText || `Request failed with code ${response.status}`;
    }
    throw new Error(errorDetail);
  }

  return response.json();
}

export const api = {
  // Purchases
  getPurchases: (params?: {
    search?: string;
    category_id?: number;
    start_date?: string;
    end_date?: string;
    vendor?: string;
    sort_by?: string;
    sort_order?: string;
    page?: number;
    page_size?: number;
  }): Promise<PurchasesListResponse> => {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          searchParams.append(key, String(val));
        }
      });
    }
    const query = searchParams.toString() ? `?${searchParams.toString()}` : '';
    return request<PurchasesListResponse>(`/purchases${query}`);
  },

  getPurchase: (id: number): Promise<Purchase> => {
    return request<Purchase>(`/purchases/${id}`);
  },

  createPurchase: (data: PurchaseCreatePayload): Promise<Purchase> => {
    return request<Purchase>('/purchases', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updatePurchase: (id: number, data: PurchaseUpdatePayload): Promise<Purchase> => {
    return request<Purchase>(`/purchases/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deletePurchase: (id: number): Promise<{ success: boolean; message: string }> => {
    return request<{ success: boolean; message: string }>(`/purchases/${id}`, {
      method: 'DELETE',
    });
  },

  // Categories
  getCategories: (): Promise<Category[]> => {
    return request<Category[]>('/categories');
  },

  createCategory: (data: CategoryCreatePayload): Promise<Category> => {
    return request<Category>('/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateCategory: (id: number, data: CategoryUpdatePayload): Promise<Category> => {
    return request<Category>(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteCategory: (id: number): Promise<{ success: boolean; message: string }> => {
    return request<{ success: boolean; message: string }>(`/categories/${id}`, {
      method: 'DELETE',
    });
  },

  reassignAndDeleteCategory: (
    id: number,
    newCategoryId: number
  ): Promise<{ success: boolean; message: string; reassigned_count: number }> => {
    return request<{ success: boolean; message: string; reassigned_count: number }>(
      `/categories/${id}/reassign-and-delete`,
      {
        method: 'POST',
        body: JSON.stringify({ new_category_id: newCategoryId }),
      }
    );
  },

  // Analytics & Dashboard
  getDashboardSummary: (): Promise<DashboardSummary> => {
    return request<DashboardSummary>('/analytics/dashboard');
  },

  getAnalyticsOverview: (params?: {
    period?: '7d' | '30d' | '90d' | 'all';
    category_id?: number;
    vendor?: string;
  }): Promise<AnalyticsData> => {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          searchParams.append(key, String(val));
        }
      });
    }
    const query = searchParams.toString() ? `?${searchParams.toString()}` : '';
    return request<AnalyticsData>(`/analytics/overview${query}`);
  },

  // Reports
  getReportSummary: (params?: {
    start_date?: string;
    end_date?: string;
    category_id?: number;
    vendor?: string;
  }): Promise<ReportSummary> => {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          searchParams.append(key, String(val));
        }
      });
    }
    const query = searchParams.toString() ? `?${searchParams.toString()}` : '';
    return request<ReportSummary>(`/reports/summary${query}`);
  },

  exportPurchasesCsvUrl: (params?: {
    search?: string;
    category_id?: number;
    start_date?: string;
    end_date?: string;
    vendor?: string;
  }): string => {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          searchParams.append(key, String(val));
        }
      });
    }
    return `${API_BASE}/reports/export-csv?${searchParams.toString()}`;
  },

  exportJsonUrl: (): string => {
    return `${API_BASE}/reports/export-json`;
  },

  importJson: async (file: File): Promise<{ success: boolean; message: string; imported_purchases: number }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${API_BASE}/reports/import-json`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.detail || 'Import failed');
    }
    return response.json();
  },

  // Budgets
  getBudgets: (month?: string): Promise<Budget[]> => {
    const query = month ? `?month=${month}` : '';
    return request<Budget[]>(`/budgets${query}`);
  },

  upsertBudget: (data: BudgetCreatePayload): Promise<Budget> => {
    return request<Budget>('/budgets', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  deleteBudget: (id: number): Promise<{ success: boolean; message: string }> => {
    return request<{ success: boolean; message: string }>(`/budgets/${id}`, {
      method: 'DELETE',
    });
  },

  // Settings
  getSettings: (): Promise<Settings> => {
    return request<Settings>('/settings');
  },

  updateSettings: (data: SettingsUpdatePayload): Promise<Settings> => {
    return request<Settings>('/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  getDatabaseStats: (): Promise<{
    total_purchases: number;
    total_spending: number;
    total_categories: number;
    total_budgets: number;
  }> => {
    return request('/settings/database-stats');
  },

  clearData: (confirmation: string): Promise<{ success: boolean; message: string }> => {
    return request<{ success: boolean; message: string }>('/settings/clear-data', {
      method: 'POST',
      body: JSON.stringify({ confirmation }),
    });
  },
};
