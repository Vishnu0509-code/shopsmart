import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { Purchase, PurchasesListResponse } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import { CategoryIcon } from '../components/CategoryIcon';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageTransition } from '../components/AnimatedContainer';
import { motion } from 'framer-motion';
import {
  Search,
  Plus,
  ArrowUpDown,
  Edit2,
  Trash2,
  Calendar,
  X,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Store,
  Layers,
} from 'lucide-react';

export const PurchasesPage: React.FC = () => {
  const {
    openAddPurchase,
    openEditPurchase,
    categories,
    settings,
    showToast,
    refreshTrigger,
    triggerRefresh,
  } = useApp();

  const [purchasesData, setPurchasesData] = useState<PurchasesListResponse>({
    items: [],
    total_count: 0,
    page: 1,
    page_size: 10,
    total_pages: 1,
    total_amount_sum: 0,
  });

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | ''>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'item_name'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  // Deletion modal state
  const [purchaseToDelete, setPurchaseToDelete] = useState<Purchase | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchPurchases = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.getPurchases({
        search: search.trim() || undefined,
        category_id: selectedCategory ? Number(selectedCategory) : undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
        page,
        page_size: 10,
      });
      setPurchasesData(res);
    } catch (err: any) {
      showToast(err.message || 'Failed to fetch purchases', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [search, selectedCategory, startDate, endDate, sortBy, sortOrder, page, showToast]);

  useEffect(() => {
    fetchPurchases();
  }, [fetchPurchases, refreshTrigger]);

  const handleClearFilters = () => {
    setSearch('');
    setSelectedCategory('');
    setStartDate('');
    setEndDate('');
    setSortBy('date');
    setSortOrder('desc');
    setPage(1);
  };

  const handleSortToggle = (field: 'date' | 'amount' | 'item_name') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const confirmDelete = async () => {
    if (!purchaseToDelete) return;
    setIsDeleting(true);
    try {
      await api.deletePurchase(purchaseToDelete.id);
      showToast(`Purchase "${purchaseToDelete.item_name}" deleted`, 'success');
      setPurchaseToDelete(null);
      triggerRefresh();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete purchase', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const hasActiveFilters =
    search.trim() !== '' || selectedCategory !== '' || startDate !== '' || endDate !== '';

  return (
    <PageTransition className="space-y-6 max-w-7xl mx-auto">
      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937] tracking-tight">Purchase Management</h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
            Create, view, edit, filter, and organize all purchase transactions.
          </p>
        </div>

        <motion.button
          whileHover={{ y: -1 }}
          whileTap={{ y: 0 }}
          onClick={openAddPurchase}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] text-white font-medium text-xs sm:text-sm border border-neutral-700/40 shadow-xs hover:shadow-silver-md transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#D1D5DB]" />
          <span>Add Purchase</span>
        </motion.button>
      </div>

      {/* Filter and Search Box with Platinum styling */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E5E7EB] shadow-silver-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search items, store, notes..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#E5E7EB] text-xs sm:text-sm focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB] transition-all"
            />
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-2.5 pointer-events-none" />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value ? Number(e.target.value) : '');
                setPage(1);
              }}
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#E5E7EB] text-xs sm:text-sm appearance-none bg-white focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB] transition-all"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <Layers className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-2.5 pointer-events-none" />
          </div>

          {/* Start Date */}
          <div className="relative">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#E5E7EB] text-xs sm:text-sm focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB] transition-all"
              placeholder="From Date"
            />
            <Calendar className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-2.5 pointer-events-none" />
          </div>

          {/* End Date */}
          <div className="relative">
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#E5E7EB] text-xs sm:text-sm focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB] transition-all"
              placeholder="To Date"
            />
            <Calendar className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-2.5 pointer-events-none" />
          </div>
        </div>

        {/* Filter Summary & Clear Action */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#6B7280]">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-[#1F2937]">{purchasesData.total_count}</strong> records
            </span>
            <span>•</span>
            <span>
              Total sum:{' '}
              <strong className="text-[#1F2937] font-bold">
                {formatCurrency(purchasesData.total_amount_sum, settings.currency_code, settings.currency_symbol)}
              </strong>
            </span>
          </div>

          {hasActiveFilters && (
            <button
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1 px-3 py-1 bg-[#F1F2F3] hover:bg-[#E5E7EB] text-[#374151] rounded-lg font-medium transition-colors border border-[#E5E7EB]"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Purchases Table Card */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-silver-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-[#6B7280]">
            <div className="w-8 h-8 border-3 border-[#374151] border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-xs font-medium">Fetching purchase records...</p>
          </div>
        ) : purchasesData.items.length === 0 ? (
          <div className="py-16 text-center px-4">
            <ShoppingBag className="w-12 h-12 text-[#D1D5DB] mx-auto mb-3" />
            <h3 className="text-base font-bold text-[#1F2937]">No purchases found</h3>
            <p className="text-xs sm:text-sm text-[#6B7280] mt-1 max-w-sm mx-auto">
              {hasActiveFilters
                ? 'No purchases match your criteria. Try adjusting filters.'
                : 'You have not added any purchases yet. Start recording your spending!'}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              {hasActiveFilters ? (
                <button
                  onClick={handleClearFilters}
                  className="px-4 py-2 bg-[#F1F2F3] hover:bg-[#E5E7EB] text-[#374151] border border-[#E5E7EB] rounded-xl text-xs font-semibold transition-all"
                >
                  Clear Filters
                </button>
              ) : (
                <button
                  onClick={openAddPurchase}
                  className="px-5 py-2.5 bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] text-white rounded-xl text-xs font-semibold shadow-xs transition-all inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4 text-[#D1D5DB]" />
                  <span>Add First Purchase</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F8F9FA] border-b border-[#E5E7EB] text-[#6B7280] font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:text-[#1F2937] select-none"
                    onClick={() => handleSortToggle('item_name')}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Item</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-[#9CA3AF]" />
                    </div>
                  </th>
                  <th className="py-3.5 px-4">Category</th>
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:text-[#1F2937] select-none"
                    onClick={() => handleSortToggle('date')}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Date</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-[#9CA3AF]" />
                    </div>
                  </th>
                  <th className="py-3.5 px-4 text-right">Qty</th>
                  <th className="py-3.5 px-4 text-right">Unit Price</th>
                  <th
                    className="py-3.5 px-4 text-right cursor-pointer hover:text-[#1F2937] select-none"
                    onClick={() => handleSortToggle('amount')}
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>Total</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-[#9CA3AF]" />
                    </div>
                  </th>
                  <th className="py-3.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F2F3]">
                {purchasesData.items.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAFAF9] transition-colors">
                    {/* Item */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#1F2937]">{p.item_name}</div>
                      {p.vendor && (
                        <div className="text-[11px] text-[#9CA3AF] flex items-center gap-1 mt-0.5">
                          <Store className="w-3 h-3" />
                          <span>{p.vendor}</span>
                        </div>
                      )}
                      {p.notes && (
                        <div className="text-[11px] text-[#6B7280] italic mt-0.5 max-w-xs truncate">
                          "{p.notes}"
                        </div>
                      )}
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F1F2F3] text-[#374151] border border-[#E5E7EB]">
                        <CategoryIcon name={p.category_icon || 'Tag'} size={13} />
                        {p.category_name}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-4 text-[#6B7280] whitespace-nowrap">
                      {formatDate(p.purchase_date, settings.date_format)}
                    </td>

                    {/* Quantity */}
                    <td className="py-3.5 px-4 text-right font-medium text-[#4B5563]">{p.quantity}</td>

                    {/* Unit Price */}
                    <td className="py-3.5 px-4 text-right text-[#6B7280] whitespace-nowrap">
                      {formatCurrency(p.unit_price, settings.currency_code, settings.currency_symbol)}
                    </td>

                    {/* Total */}
                    <td className="py-3.5 px-4 text-right font-bold text-[#1F2937] whitespace-nowrap">
                      {formatCurrency(p.total_amount, settings.currency_code, settings.currency_symbol)}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => openEditPurchase(p.id)}
                          title="Edit purchase"
                          className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#1F2937] hover:bg-[#F1F2F3] transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPurchaseToDelete(p)}
                          title="Delete purchase"
                          className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination controls */}
        {purchasesData.total_pages > 1 && (
          <div className="p-4 bg-[#F8F9FA] border-t border-[#E5E7EB] flex items-center justify-between text-xs text-[#6B7280]">
            <div>
              Page <strong className="text-[#1F2937]">{purchasesData.page}</strong> of{' '}
              <strong className="text-[#1F2937]">{purchasesData.total_pages}</strong>
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] disabled:opacity-40 transition-all text-[#374151]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= purchasesData.total_pages}
                onClick={() => setPage((p) => Math.min(purchasesData.total_pages, p + 1))}
                className="p-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] disabled:opacity-40 transition-all text-[#374151]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={!!purchaseToDelete}
        title="Delete Purchase Record"
        message={`Are you sure you want to delete "${purchaseToDelete?.item_name}" (${formatCurrency(
          purchaseToDelete?.total_amount || 0,
          settings.currency_code,
          settings.currency_symbol
        )})? This action cannot be undone.`}
        confirmLabel={isDeleting ? 'Deleting...' : 'Delete Purchase'}
        isDestructive={true}
        onConfirm={confirmDelete}
        onCancel={() => setPurchaseToDelete(null)}
      />
    </PageTransition>
  );
};
