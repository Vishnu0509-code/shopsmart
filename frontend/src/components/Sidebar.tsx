import React from 'react';
import { useApp, NavTab } from '../context/AppContext';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Receipt,
  FolderTree,
  BarChart3,
  FileSpreadsheet,
  Target,
  Settings,
  ShoppingBag,
  PlusCircle,
  Database,
  X,
  Sparkles,
} from 'lucide-react';

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onMobileClose }) => {
  const { activeTab, setActiveTab, openAddPurchase } = useApp();

  const navItems: { id: NavTab; label: string; icon: React.ElementType }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'purchases', label: 'Purchases', icon: Receipt },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'analytics', label: 'Spending Analytics', icon: BarChart3 },
    { id: 'reports', label: 'Reports & Export', icon: FileSpreadsheet },
    { id: 'budgets', label: 'Budgets', icon: Target },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleNavClick = (id: NavTab) => {
    setActiveTab(id);
    if (onMobileClose) {
      onMobileClose();
    }
  };

  const content = (
    <div className="flex flex-col h-full bg-[#FAFAF9] border-r border-[#E5E7EB] w-64 select-none">
      {/* Brand Header with Subtle Metallic Accents */}
      <div className="p-5 border-b border-[#E5E7EB] flex items-center justify-between bg-white/70 backdrop-blur-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-white via-[#F3F4F6] to-[#E5E7EB] border border-[#D1D5DB] text-[#1F2937] flex items-center justify-center shadow-xs">
            <ShoppingBag className="w-5 h-5 text-[#374151]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-bold text-lg text-[#1F2937] tracking-tight leading-none">ShopSmart</h1>
              <Sparkles className="w-3 h-3 text-[#9CA3AF]" />
            </div>
            <p className="text-[10px] font-semibold text-[#6B7280] mt-1 tracking-wider uppercase">
              Purchase Optimizer
            </p>
          </div>
        </div>

        {mobileOpen && (
          <button
            onClick={onMobileClose}
            className="md:hidden text-gray-400 hover:text-gray-700 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Primary Action Button - Refined Graphite to Silver Treatment */}
      <div className="px-4 pt-5 pb-3">
        <motion.button
          whileHover={{ y: -1 }}
          whileTap={{ y: 0 }}
          onClick={() => {
            openAddPurchase();
            if (onMobileClose) onMobileClose();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] text-white font-medium text-sm border border-neutral-700/40 shadow-xs hover:shadow-silver-md transition-all group"
        >
          <PlusCircle className="w-4 h-4 text-[#D1D5DB] transition-transform duration-300 group-hover:rotate-90" />
          <span>Add Purchase</span>
        </motion.button>
      </div>

      {/* Navigation Links with Platinum/Silver Active States */}
      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 text-left relative ${
                isActive
                  ? 'bg-[#E5E7EB]/80 text-[#1F2937] font-semibold border border-[#D1D5DB] shadow-xs'
                  : 'text-[#6B7280] hover:bg-[#F1F2F3] hover:text-[#1F2937]'
              }`}
            >
              <Icon
                className={`w-4 h-4 transition-colors ${
                  isActive ? 'text-[#1F2937]' : 'text-[#9CA3AF]'
                }`}
              />
              <span className="flex-1">{item.label}</span>
              {isActive && (
                <div className="w-1.5 h-4 rounded-full bg-[#374151]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Persistent Storage Status Profile */}
      <div className="p-4 border-t border-[#E5E7EB] bg-white/40">
        <div className="p-3 bg-white rounded-xl flex items-center gap-3 border border-[#E5E7EB] shadow-xs">
          <div className="w-8 h-8 rounded-lg bg-[#F1F2F3] border border-[#E5E7EB] text-[#374151] flex items-center justify-center flex-shrink-0">
            <Database className="w-4 h-4 text-[#4B5563]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#1F2937] truncate">Persistent SQLite</p>
            <p className="text-[11px] text-[#059669] font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
              Synced & Active
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden md:block flex-shrink-0">{content}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/30 backdrop-blur-xs" onClick={onMobileClose} />
          <div className="relative z-10 flex-1 max-w-xs w-full bg-white shadow-xl animate-slide-right">
            {content}
          </div>
        </div>
      )}
    </>
  );
};
