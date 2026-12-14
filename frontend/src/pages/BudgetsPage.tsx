import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { Budget } from '../types';
import { formatCurrency } from '../utils/formatters';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageTransition, CardHover } from '../components/AnimatedContainer';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Target,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  X,
  Info,
} from 'lucide-react';

export const BudgetsPage: React.FC = () => {
  const { categories, settings, showToast, refreshTrigger, triggerRefresh } = useApp();

  const currentMonthStr = new Date().toISOString().slice(0, 7); // YYYY-MM
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthStr);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Create modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [targetCategory, setTargetCategory] = useState<string>('overall'); // 'overall' or category id string
  const [budgetAmount, setBudgetAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete state
  const [budgetToDelete, setBudgetToDelete] = useState<Budget | null>(null);

  const fetchBudgets = async () => {
    setIsLoading(true);
    try {
      const data = await api.getBudgets(selectedMonth);
      setBudgets(data);
    } catch (err: any) {
      showToast(err.message || 'Failed to fetch budgets', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgets();
  }, [selectedMonth, refreshTrigger]);

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(budgetAmount);
    if (isNaN(amt) || amt < 0) {
      showToast('Please enter a valid non-negative budget amount', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.upsertBudget({
        month: selectedMonth,
        category_id: targetCategory === 'overall' ? null : Number(targetCategory),
        amount: amt,
      });
      showToast('Budget saved successfully', 'success');
      setIsModalOpen(false);
      setBudgetAmount('');
      fetchBudgets();
      triggerRefresh();
    } catch (err: any) {
      showToast(err.message || 'Failed to save budget', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDeleteBudget = async () => {
    if (!budgetToDelete) return;
    try {
      await api.deleteBudget(budgetToDelete.id);
      showToast('Budget target removed', 'success');
      setBudgetToDelete(null);
      fetchBudgets();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete budget', 'error');
    }
  };

  return (
    <PageTransition className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937] tracking-tight">Budget Tracking</h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
            Set monthly spending targets, track allowances in real-time, and prevent budget overruns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Month selector */}
          <div className="relative">
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs sm:text-sm font-semibold text-[#374151] focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 shadow-xs"
            />
          </div>

          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ y: 0 }}
            onClick={() => {
              setTargetCategory('overall');
              setBudgetAmount('');
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] text-white font-medium text-xs sm:text-sm border border-neutral-700/40 shadow-xs hover:shadow-silver-md transition-all"
          >
            <Plus className="w-4 h-4 text-[#D1D5DB]" />
            <span>Set Target</span>
          </motion.button>
        </div>
      </div>

      {/* Financial disclaimer note - Refined Platinum/Silver styling */}
      <div className="p-4 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] flex items-start gap-3 text-xs text-[#4B5563]">
        <Info className="w-4 h-4 text-[#6B7280] flex-shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[#1F2937]">Note:</strong> Budget targets are benchmarks calculated against your actual recorded
          purchases for the selected calendar month. They serve as self-monitoring tools and do not constitute formal
          financial forecasts.
        </p>
      </div>

      {/* Budgets Grid */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-[#6B7280]">
          <div className="w-8 h-8 border-3 border-[#374151] border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs font-medium">Loading budget targets...</p>
        </div>
      ) : budgets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-12 text-center max-w-lg mx-auto shadow-silver-sm">
          <Target className="w-12 h-12 text-[#D1D5DB] mx-auto mb-3" />
          <h3 className="text-base font-bold text-[#1F2937]">No Budgets Set for {selectedMonth}</h3>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1 max-w-sm mx-auto">
            Set an overall monthly target or category limits to monitor spending progress.
          </p>
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ y: 0 }}
            onClick={() => {
              setTargetCategory('overall');
              setBudgetAmount('');
              setIsModalOpen(true);
            }}
            className="mt-5 px-5 py-2.5 bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] text-white rounded-xl text-xs font-medium shadow-xs transition-all inline-flex items-center gap-2 border border-neutral-700/40"
          >
            <Plus className="w-4 h-4 text-[#D1D5DB]" />
            <span>Set First Budget Target</span>
          </motion.button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {budgets.map((b) => {
            const isOverall = b.category_id === null;
            const pct = Math.min(100, b.percentage_used);

            return (
              <CardHover
                key={b.id}
                className={`bg-white p-6 rounded-2xl border transition-all shadow-silver-sm ${
                  b.is_exceeded
                    ? 'border-red-200 hover:border-red-300'
                    : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                        b.is_exceeded
                          ? 'bg-red-50 text-red-600 border-red-200'
                          : 'bg-[#F1F2F3] text-[#374151] border-[#E5E7EB]'
                      }`}
                    >
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-[#1F2937] text-base">{b.category_name}</h3>
                      <p className="text-xs text-[#9CA3AF] mt-0.5">
                        {isOverall ? `${b.month} overall spending target` : `${b.month} category target`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {b.is_exceeded ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Exceeded</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>On Track</span>
                      </span>
                    )}

                    <button
                      onClick={() => setBudgetToDelete(b)}
                      className="p-1.5 text-[#9CA3AF] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Remove budget target"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-5 space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-[#6B7280]">Progress Used</span>
                    <span className={b.is_exceeded ? 'text-red-600' : 'text-[#1F2937]'}>{b.percentage_used}%</span>
                  </div>
                  <div className="w-full bg-[#F1F2F3] h-2 rounded-full overflow-hidden border border-[#E5E7EB]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        b.is_exceeded ? 'bg-red-600' : pct > 80 ? 'bg-amber-500' : 'bg-[#374151]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Stats row */}
                <div className="mt-5 pt-4 border-t border-[#F1F2F3] grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-[#9CA3AF] block">Target Budget</span>
                    <span className="font-bold text-[#1F2937] text-sm mt-0.5 block">
                      {formatCurrency(b.amount, settings.currency_code, settings.currency_symbol)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#9CA3AF] block">Current Spent</span>
                    <span className="font-bold text-[#374151] text-sm mt-0.5 block">
                      {formatCurrency(b.actual_spending, settings.currency_code, settings.currency_symbol)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#9CA3AF] block">{b.is_exceeded ? 'Over Budget' : 'Remaining'}</span>
                    <span
                      className={`font-bold text-sm mt-0.5 block ${
                        b.is_exceeded ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      {formatCurrency(Math.abs(b.remaining_amount), settings.currency_code, settings.currency_symbol)}
                    </span>
                  </div>
                </div>
              </CardHover>
            );
          })}
        </div>
      )}

      {/* Set Target Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
              onClick={() => setIsModalOpen(false)}
            />
            <div className="flex min-h-full items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 12 }}
                transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
                className="relative transform overflow-hidden rounded-2xl bg-white p-6 sm:p-7 text-left shadow-silver-lg w-full max-w-md border border-[#E5E7EB]"
              >
                <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F1F2F3] text-[#374151] border border-[#E5E7EB] flex items-center justify-center">
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#1F2937]">Set Monthly Target</h3>
                      <p className="text-xs text-[#6B7280]">For calendar month: {selectedMonth}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="text-[#9CA3AF] hover:text-[#1F2937] p-1.5 rounded-lg hover:bg-[#F3F4F6]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSaveBudget} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-1.5">
                      Target Scope
                    </label>
                    <select
                      value={targetCategory}
                      onChange={(e) => setTargetCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 bg-white"
                    >
                      <option value="overall">Overall Monthly Spending (All Categories)</option>
                      <optgroup label="Category-specific limits">
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-1.5">
                      Budget Amount ({settings.currency_symbol}) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={budgetAmount}
                      onChange={(e) => setBudgetAmount(e.target.value)}
                      placeholder="e.g. 25000"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20"
                    />
                  </div>

                  <div className="pt-4 border-t border-[#E5E7EB] flex justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="px-4 py-2 text-xs font-semibold text-[#4B5563] bg-white border border-[#E5E7EB] rounded-xl hover:bg-[#F3F4F6]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-5 py-2 text-xs font-semibold text-white bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] rounded-xl shadow-xs disabled:opacity-50 border border-neutral-700/40"
                    >
                      {isSubmitting ? 'Saving...' : 'Set Budget Target'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!budgetToDelete}
        title="Remove Budget Target"
        message={`Are you sure you want to remove the budget for "${budgetToDelete?.category_name}" in ${budgetToDelete?.month}?`}
        confirmLabel="Remove Budget"
        isDestructive={true}
        onConfirm={confirmDeleteBudget}
        onCancel={() => setBudgetToDelete(null)}
      />
    </PageTransition>
  );
};
