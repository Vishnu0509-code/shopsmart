import React from 'react';
import { useApp, NavTab } from '../context/AppContext';
import { Menu, Plus, RefreshCw, Coins } from 'lucide-react';
import { motion } from 'framer-motion';

interface TopNavbarProps {
  onMenuClick: () => void;
}

const TAB_META: Record<NavTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Understand your spending. Organize your purchases. Make smarter decisions.',
  },
  purchases: {
    title: 'Purchase Records',
    subtitle: 'Manage, search, sort, and organize all purchase transactions.',
  },
  categories: {
    title: 'Category Management',
    subtitle: 'Group expenses, assign colours and icons, and review category allocations.',
  },
  analytics: {
    title: 'Spending Analytics',
    subtitle: 'Detailed breakdowns, monthly patterns, and purchasing trend analysis.',
  },
  reports: {
    title: 'Reports & Export',
    subtitle: 'Generate date-filtered summaries, export verified CSVs, and backup data.',
  },
  budgets: {
    title: 'Budget Tracking',
    subtitle: 'Set monthly targets, track remaining allowances, and stay within limits.',
  },
  settings: {
    title: 'Preferences & Storage',
    subtitle: 'Configure currency, date formats, and manage persistent database storage.',
  },
};

export const TopNavbar: React.FC<TopNavbarProps> = ({ onMenuClick }) => {
  const { activeTab, openAddPurchase, settings, triggerRefresh } = useApp();
  const meta = TAB_META[activeTab] || TAB_META.dashboard;

  return (
    <header className="bg-white/90 backdrop-blur-md border-b border-[#E5E7EB] sticky top-0 z-30 px-4 sm:px-8 py-3.5 transition-colors">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Mobile menu toggle & Title */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="md:hidden text-[#4B5563] hover:text-[#1F2937] p-2 rounded-xl border border-[#E5E7EB] hover:bg-[#F3F4F6] transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1F2937] tracking-tight">{meta.title}</h2>
            <p className="text-xs text-[#6B7280] hidden sm:block mt-0.5">{meta.subtitle}</p>
          </div>
        </div>

        {/* Right: Quick actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={triggerRefresh}
            title="Refresh application data"
            className="p-2 sm:p-2.5 rounded-xl border border-[#E5E7EB] text-[#4B5563] hover:text-[#1F2937] hover:bg-[#F1F2F3] hover:border-[#D1D5DB] transition-all"
            aria-label="Refresh data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-[#F8F9FA] border border-[#E5E7EB] rounded-xl text-xs font-semibold text-[#374151] shadow-xs">
            <Coins className="w-3.5 h-3.5 text-[#9CA3AF]" />
            <span className="text-[#6B7280] font-normal">Currency:</span>
            <span>{settings.currency_code} ({settings.currency_symbol})</span>
          </div>

          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ y: 0 }}
            onClick={openAddPurchase}
            className="flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] text-white font-medium text-xs sm:text-sm border border-neutral-700/40 shadow-xs hover:shadow-silver-md transition-all"
          >
            <Plus className="w-4 h-4 text-[#D1D5DB]" />
            <span className="hidden xs:inline">Add Purchase</span>
          </motion.button>
        </div>
      </div>
    </header>
  );
};
