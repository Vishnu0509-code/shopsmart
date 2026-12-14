import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { Category, Settings } from '../types';

export type NavTab = 'dashboard' | 'purchases' | 'categories' | 'analytics' | 'reports' | 'budgets' | 'settings';

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextType {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  settings: Settings;
  updateSettings: (newSettings: Partial<Settings>) => Promise<void>;
  categories: Category[];
  refreshCategories: () => Promise<void>;
  notifications: ToastNotification[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;
  isAddPurchaseOpen: boolean;
  openAddPurchase: () => void;
  closeAddPurchase: () => void;
  editingPurchaseId: number | null;
  openEditPurchase: (id: number) => void;
  closeEditPurchase: () => void;
  refreshTrigger: number;
  triggerRefresh: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [settings, setSettings] = useState<Settings>({
    currency_code: 'INR',
    currency_symbol: '₹',
    date_format: 'YYYY-MM-DD',
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [notifications, setNotifications] = useState<ToastNotification[]>([]);
  const [isAddPurchaseOpen, setIsAddPurchaseOpen] = useState(false);
  const [editingPurchaseId, setEditingPurchaseId] = useState<number | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setNotifications((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const refreshCategories = useCallback(async () => {
    try {
      const data = await api.getCategories();
      setCategories(data);
    } catch (err: any) {
      console.error('Failed to load categories', err);
    }
  }, []);

  const fetchSettings = useCallback(async () => {
    try {
      const data = await api.getSettings();
      setSettings(data);
    } catch (err: any) {
      console.error('Failed to load settings', err);
    }
  }, []);

  const updateSettings = async (newSettings: Partial<Settings>) => {
    try {
      const updated = await api.updateSettings(newSettings);
      setSettings(updated);
      showToast('Settings updated successfully', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update settings', 'error');
      throw err;
    }
  };

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    fetchSettings();
    refreshCategories();
  }, [fetchSettings, refreshCategories]);

  const openAddPurchase = () => {
    setEditingPurchaseId(null);
    setIsAddPurchaseOpen(true);
  };

  const closeAddPurchase = () => {
    setIsAddPurchaseOpen(false);
  };

  const openEditPurchase = (id: number) => {
    setEditingPurchaseId(id);
    setIsAddPurchaseOpen(true);
  };

  const closeEditPurchase = () => {
    setEditingPurchaseId(null);
    setIsAddPurchaseOpen(false);
  };

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        settings,
        updateSettings,
        categories,
        refreshCategories,
        notifications,
        showToast,
        removeToast,
        isAddPurchaseOpen,
        openAddPurchase,
        closeAddPurchase,
        editingPurchaseId,
        openEditPurchase,
        closeEditPurchase,
        refreshTrigger,
        triggerRefresh,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
