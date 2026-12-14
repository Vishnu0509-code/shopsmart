import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { formatCurrency } from '../utils/formatters';
import { PageTransition } from '../components/AnimatedContainer';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Coins,
  Calendar,
  Database,
  Trash2,
  AlertTriangle,
  Check,
  ShieldAlert,
  Save,
} from 'lucide-react';

const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' },
  { code: 'USD', symbol: '$', name: 'US Dollar (USD)' },
  { code: 'EUR', symbol: '€', name: 'Euro (EUR)' },
  { code: 'GBP', symbol: '£', name: 'British Pound (GBP)' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen (JPY)' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar (CAD)' },
  { code: 'AUD', symbol: 'AU$', name: 'Australian Dollar (AUD)' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar (SGD)' },
];

const DATE_FORMATS = [
  { format: 'YYYY-MM-DD', label: 'YYYY-MM-DD (e.g. 2026-10-31)' },
  { format: 'DD/MM/YYYY', label: 'DD/MM/YYYY (e.g. 31/10/2026)' },
  { format: 'MM/DD/YYYY', label: 'MM/DD/YYYY (e.g. 10/31/2026)' },
];

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, showToast, triggerRefresh } = useApp();

  const [selectedCurrency, setSelectedCurrency] = useState(settings.currency_code);
  const [selectedDateFormat, setSelectedDateFormat] = useState(settings.date_format);
  const [dbStats, setDbStats] = useState<{
    total_purchases: number;
    total_spending: number;
    total_categories: number;
    total_budgets: number;
  } | null>(null);

  // Clear data confirmation modal
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [clearInput, setClearInput] = useState('');
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    setSelectedCurrency(settings.currency_code);
    setSelectedDateFormat(settings.date_format);
  }, [settings]);

  useEffect(() => {
    api.getDatabaseStats().then(setDbStats).catch(console.error);
  }, []);

  const handleSavePreferences = async () => {
    const currObj = CURRENCIES.find((c) => c.code === selectedCurrency);
    try {
      await updateSettings({
        currency_code: selectedCurrency,
        currency_symbol: currObj?.symbol || '₹',
        date_format: selectedDateFormat,
      });
      triggerRefresh();
    } catch {
      // Toast handled by context
    }
  };

  const handleConfirmClearData = async () => {
    if (clearInput.trim() !== 'CLEAR ALL PURCHASES') {
      showToast('You must type the exact confirmation phrase', 'error');
      return;
    }

    setIsClearing(true);
    try {
      const res = await api.clearData(clearInput.trim());
      showToast(res.message, 'success');
      setIsClearModalOpen(false);
      setClearInput('');
      const stats = await api.getDatabaseStats();
      setDbStats(stats);
      triggerRefresh();
    } catch (err: any) {
      showToast(err.message || 'Failed to clear data', 'error');
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <PageTransition className="space-y-6 max-w-4xl mx-auto">
      {/* Top Header */}
      <div>
        <h2 className="text-xl font-bold text-[#1F2937] tracking-tight">Application Preferences</h2>
        <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
          Configure display formatting, currency symbols, and manage persistent database storage.
        </p>
      </div>

      {/* Currency Configuration */}
      <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F1F2F3] text-[#374151] border border-[#E5E7EB] flex items-center justify-center">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-[#1F2937] text-base">Display Currency</h3>
            <p className="text-xs text-[#6B7280]">
              Default currency symbol and numeric prefix used throughout the interface.
            </p>
          </div>
        </div>

        <div className="pt-2">
          <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-2">
            Selected Currency
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
            {CURRENCIES.map((curr) => {
              const isSelected = selectedCurrency === curr.code;
              return (
                <button
                  key={curr.code}
                  type="button"
                  onClick={() => setSelectedCurrency(curr.code)}
                  className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                    isSelected
                      ? 'border-[#374151] bg-[#F1F2F3] ring-1 ring-[#374151] shadow-xs'
                      : 'border-[#E5E7EB] hover:border-[#D1D5DB] bg-white'
                  }`}
                >
                  <div>
                    <span className="font-bold text-sm text-[#1F2937] block">{curr.code}</span>
                    <span className="text-[11px] text-[#6B7280]">{curr.name}</span>
                  </div>
                  <span className="font-extrabold text-[#1F2937] text-base">{curr.symbol}</span>
                </button>
              );
            })}
          </div>

          <p className="mt-3 text-[11px] text-[#9CA3AF] leading-relaxed">
            * Note: Changing your display currency formats existing values with the selected symbol and does not
            alter or artificially convert stored monetary figures.
          </p>
        </div>
      </div>

      {/* Date Format Configuration */}
      <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F1F2F3] text-[#374151] border border-[#E5E7EB] flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-[#1F2937] text-base">Date Format</h3>
            <p className="text-xs text-[#6B7280]">
              Preferred representation of dates across tables and cards.
            </p>
          </div>
        </div>

        <div className="pt-2">
          <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-2">
            Format Pattern
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {DATE_FORMATS.map((df) => (
              <button
                key={df.format}
                type="button"
                onClick={() => setSelectedDateFormat(df.format)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  selectedDateFormat === df.format
                    ? 'border-[#374151] bg-[#F1F2F3] ring-1 ring-[#374151] shadow-xs'
                    : 'border-[#E5E7EB] hover:border-[#D1D5DB] bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-[#1F2937]">{df.format}</span>
                  {selectedDateFormat === df.format && <Check className="w-4 h-4 text-[#1F2937]" />}
                </div>
                <span className="text-xs text-[#6B7280] block mt-1">{df.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-[#E5E7EB] flex justify-end">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ y: 0 }}
            onClick={handleSavePreferences}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] text-white font-medium text-xs sm:text-sm border border-neutral-700/40 shadow-xs hover:shadow-silver-md transition-all"
          >
            <Save className="w-4 h-4 text-[#D1D5DB]" />
            <span>Save Preferences</span>
          </motion.button>
        </div>
      </div>

      {/* Database Storage & Reset */}
      <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F1F2F3] text-[#374151] border border-[#E5E7EB] flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-[#1F2937] text-base">Persistent Storage Status</h3>
            <p className="text-xs text-[#6B7280]">
              Active SQLite database (file <code className="bg-[#F1F2F3] border border-[#E5E7EB] px-1.5 py-0.5 rounded text-[11px] text-[#374151]">shopsmart.db</code>)
            </p>
          </div>
        </div>

        {dbStats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#FAFAF9] p-4 rounded-xl border border-[#E5E7EB] text-xs">
            <div>
              <span className="text-[#9CA3AF] block">Total Purchases</span>
              <strong className="text-[#1F2937] text-sm mt-0.5 block">{dbStats.total_purchases}</strong>
            </div>
            <div>
              <span className="text-[#9CA3AF] block">Total Expenses</span>
              <strong className="text-[#1F2937] text-sm mt-0.5 block">
                {formatCurrency(dbStats.total_spending, settings.currency_code, settings.currency_symbol)}
              </strong>
            </div>
            <div>
              <span className="text-[#9CA3AF] block">Categories</span>
              <strong className="text-[#1F2937] text-sm mt-0.5 block">{dbStats.total_categories}</strong>
            </div>
            <div>
              <span className="text-[#9CA3AF] block">Budget Targets</span>
              <strong className="text-[#1F2937] text-sm mt-0.5 block">{dbStats.total_budgets}</strong>
            </div>
          </div>
        )}

        {/* Danger Zone: Clear all purchases */}
        <div className="pt-4 border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-red-900 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-red-600" />
              <span>Danger Zone: Clear Purchase Data</span>
            </h4>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Wipe all recorded purchases and budget targets while preserving categories and settings.
            </p>
          </div>

          <button
            onClick={() => setIsClearModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs border border-red-200 transition-all self-start sm:self-auto"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear Purchase Data</span>
          </button>
        </div>
      </div>

      {/* Explicit Confirmation Modal */}
      <AnimatePresence>
        {isClearModalOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
              onClick={() => setIsClearModalOpen(false)}
            />
            <div className="flex min-h-full items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 12 }}
                transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
                className="relative transform overflow-hidden rounded-2xl bg-white p-6 sm:p-7 text-left shadow-silver-lg border border-[#E5E7EB] w-full max-w-md"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-red-50 text-red-600 border border-red-200 rounded-xl flex-shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#1F2937]">Irreversible Action</h3>
                    <p className="mt-1 text-xs text-[#6B7280] leading-relaxed">
                      This will permanently delete all {dbStats?.total_purchases || 0} purchase transactions and budget
                      records. This action <strong>cannot be undone</strong> unless you have previously downloaded a JSON
                      backup.
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-1.5">
                    Type <strong className="text-red-600">CLEAR ALL PURCHASES</strong> to proceed:
                  </label>
                  <input
                    type="text"
                    value={clearInput}
                    onChange={(e) => setClearInput(e.target.value)}
                    placeholder="CLEAR ALL PURCHASES"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-200"
                  />
                </div>

                <div className="mt-6 pt-4 border-t border-[#E5E7EB] flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsClearModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-[#4B5563] bg-white border border-[#E5E7EB] rounded-xl hover:bg-[#F3F4F6]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={clearInput.trim() !== 'CLEAR ALL PURCHASES' || isClearing}
                    onClick={handleConfirmClearData}
                    className="px-5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-xs disabled:opacity-40 border border-red-700/50"
                  >
                    {isClearing ? 'Clearing...' : 'Confirm Clear Data'}
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
};
