import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { Category } from '../types';
import { formatCurrency } from '../utils/formatters';
import { CategoryIcon, ICON_MAP } from '../components/CategoryIcon';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageTransition, CardHover } from '../components/AnimatedContainer';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Edit2,
  Trash2,
  AlertTriangle,
  X,
} from 'lucide-react';

const SOPHISTICATED_PALETTE = [
  '#374151', // Graphite
  '#64748B', // Slate
  '#C5A880', // Muted Champagne
  '#84A98C', // Soft Sage
  '#A88B74', // Muted Bronze
  '#71717A', // Zinc
  '#059669', // Muted Emerald
  '#D97706', // Warm Amber
  '#BE123C', // Deep Rose
  '#6B7280', // Classic Grey
  '#4B5563', // Charcoal Mid
  '#1F2937', // Deep Charcoal
];

export const CategoriesPage: React.FC = () => {
  const { categories, refreshCategories, settings, showToast, triggerRefresh } = useApp();

  // Create / Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryColor, setCategoryColor] = useState('#374151');
  const [categoryIcon, setCategoryIcon] = useState('Tag');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Safe Deletion & Reassignment state
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [targetCategoryId, setTargetCategoryId] = useState<number | ''>('');
  const [isReassigning, setIsReassigning] = useState(false);

  const openCreateModal = () => {
    setEditingCategory(null);
    setCategoryName('');
    setCategoryColor('#374151');
    setCategoryIcon('Tag');
    setIsModalOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingCategory(cat);
    setCategoryName(cat.name);
    setCategoryColor(cat.color || '#374151');
    setCategoryIcon(cat.icon || 'Tag');
    setIsModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryName.trim()) {
      showToast('Category name is required', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingCategory) {
        await api.updateCategory(editingCategory.id, {
          name: categoryName.trim(),
          color: categoryColor,
          icon: categoryIcon,
        });
        showToast('Category updated successfully', 'success');
      } else {
        await api.createCategory({
          name: categoryName.trim(),
          color: categoryColor,
          icon: categoryIcon,
        });
        showToast('Category created successfully', 'success');
      }

      await refreshCategories();
      triggerRefresh();
      setIsModalOpen(false);
    } catch (err: any) {
      showToast(err.message || 'Failed to save category', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = (cat: Category) => {
    if ((cat.purchase_count || 0) > 0) {
      // Prompt for safe reassignment
      setCategoryToDelete(cat);
      const alternative = categories.find((c) => c.id !== cat.id);
      setTargetCategoryId(alternative ? alternative.id : '');
      setReassignModalOpen(true);
    } else {
      setCategoryToDelete(cat);
    }
  };

  const confirmDirectDelete = async () => {
    if (!categoryToDelete) return;
    try {
      await api.deleteCategory(categoryToDelete.id);
      showToast(`Category "${categoryToDelete.name}" deleted`, 'success');
      setCategoryToDelete(null);
      await refreshCategories();
      triggerRefresh();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete category', 'error');
    }
  };

  const confirmReassignAndDelete = async () => {
    if (!categoryToDelete || !targetCategoryId) return;
    setIsReassigning(true);
    try {
      const res = await api.reassignAndDeleteCategory(categoryToDelete.id, Number(targetCategoryId));
      showToast(res.message, 'success');
      setReassignModalOpen(false);
      setCategoryToDelete(null);
      await refreshCategories();
      triggerRefresh();
    } catch (err: any) {
      showToast(err.message || 'Failed to reassign and delete category', 'error');
    } finally {
      setIsReassigning(false);
    }
  };

  return (
    <PageTransition className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937] tracking-tight">Category Management</h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
            Organize expenses, customize visual tags, and review allocation per category.
          </p>
        </div>

        <motion.button
          whileHover={{ y: -1 }}
          whileTap={{ y: 0 }}
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] text-white font-medium text-xs sm:text-sm border border-neutral-700/40 shadow-xs hover:shadow-silver-md transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#D1D5DB]" />
          <span>Add Category</span>
        </motion.button>
      </div>

      {/* Category Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {categories.map((cat) => {
          const count = cat.purchase_count || 0;
          const spend = cat.total_spending || 0;

          return (
            <CardHover
              key={cat.id}
              className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-silver-sm hover:border-[#D1D5DB] transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center border shadow-xs"
                      style={{
                        backgroundColor: '#F8F9FA',
                        borderColor: '#E5E7EB',
                        color: cat.color || '#374151',
                      }}
                    >
                      <CategoryIcon name={cat.icon || 'Tag'} size={19} />
                    </div>
                    <div>
                      <h3 className="font-bold text-[#1F2937] text-base">{cat.name}</h3>
                      <p className="text-xs text-[#9CA3AF]">
                        {count} purchase{count === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openEditModal(cat)}
                      className="p-1.5 text-[#9CA3AF] hover:text-[#1F2937] hover:bg-[#F1F2F3] rounded-lg transition-colors"
                      title="Edit category"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(cat)}
                      className="p-1.5 text-[#9CA3AF] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete category"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#F1F2F3] flex items-center justify-between">
                  <span className="text-xs text-[#6B7280] font-medium">Total Spending</span>
                  <span className="text-base font-bold text-[#1F2937]">
                    {formatCurrency(spend, settings.currency_code, settings.currency_symbol)}
                  </span>
                </div>
              </div>
            </CardHover>
          );
        })}
      </div>

      {/* Create / Edit Category Modal */}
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
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center border shadow-xs"
                      style={{
                        backgroundColor: '#F8F9FA',
                        borderColor: '#E5E7EB',
                        color: categoryColor,
                      }}
                    >
                      <CategoryIcon name={categoryIcon} size={20} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#1F2937]">
                        {editingCategory ? 'Edit Category' : 'Create Category'}
                      </h3>
                      <p className="text-xs text-[#6B7280]">Customize name, color, and icon</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="text-[#9CA3AF] hover:text-[#1F2937] p-1.5 rounded-lg hover:bg-[#F3F4F6]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSaveCategory} className="mt-5 space-y-4">
                  {/* Name */}
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-1.5">
                      Category Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                      placeholder="e.g. Travel, Utilities, Subscriptions"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB] transition-all"
                    />
                  </div>

                  {/* Color Palette */}
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-2">
                      Badge Color Accent
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {SOPHISTICATED_PALETTE.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCategoryColor(c)}
                          className={`w-7 h-7 rounded-full transition-transform ${
                            categoryColor === c
                              ? 'scale-120 ring-2 ring-offset-2 ring-[#374151]'
                              : 'hover:scale-110'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Icon Selection */}
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-2">
                      Select Icon
                    </label>
                    <div className="grid grid-cols-6 gap-2 max-h-36 overflow-y-auto p-1">
                      {Object.keys(ICON_MAP).map((iconKey) => (
                        <button
                          key={iconKey}
                          type="button"
                          onClick={() => setCategoryIcon(iconKey)}
                          className={`p-2.5 rounded-xl flex items-center justify-center border transition-all ${
                            categoryIcon === iconKey
                              ? 'border-[#374151] bg-[#F1F2F3] text-[#1F2937] shadow-xs'
                              : 'border-[#E5E7EB] text-[#6B7280] hover:bg-[#FAFAF9]'
                          }`}
                        >
                          <CategoryIcon name={iconKey} size={18} />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Buttons */}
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
                      {isSubmitting ? 'Saving...' : editingCategory ? 'Update Category' : 'Create Category'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Direct Delete Modal (when 0 purchases) */}
      <ConfirmDialog
        isOpen={!!categoryToDelete && !reassignModalOpen}
        title="Delete Category"
        message={`Are you sure you want to delete "${categoryToDelete?.name}"? Since it has 0 purchases, it can be deleted safely.`}
        confirmLabel="Delete Category"
        isDestructive={true}
        onConfirm={confirmDirectDelete}
        onCancel={() => setCategoryToDelete(null)}
      />

      {/* Safe Reassignment Modal */}
      <AnimatePresence>
        {reassignModalOpen && categoryToDelete && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
              onClick={() => setReassignModalOpen(false)}
            />
            <div className="flex min-h-full items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 12 }}
                transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
                className="relative transform overflow-hidden rounded-2xl bg-white p-6 sm:p-7 text-left shadow-silver-lg w-full max-w-lg border border-[#E5E7EB]"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl flex-shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#1F2937]">Category In Use: Safe Reassignment</h3>
                    <p className="mt-1 text-xs text-[#6B7280] leading-relaxed">
                      Category <strong className="text-[#1F2937]">"{categoryToDelete.name}"</strong> has{' '}
                      <strong className="text-amber-800">{categoryToDelete.purchase_count}</strong> linked purchase record(s).
                      Choose a target category to safely reassign them to before deletion.
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-1.5">
                    Reassign Purchases To:
                  </label>
                  <select
                    value={targetCategoryId}
                    onChange={(e) => setTargetCategoryId(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 bg-white"
                  >
                    {categories
                      .filter((c) => c.id !== categoryToDelete.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E5E7EB] flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setReassignModalOpen(false);
                      setCategoryToDelete(null);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-[#4B5563] bg-white border border-[#E5E7EB] rounded-xl hover:bg-[#F3F4F6]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isReassigning || !targetCategoryId}
                    onClick={confirmReassignAndDelete}
                    className="px-5 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs disabled:opacity-50 flex items-center justify-center gap-2 border border-amber-700/50"
                  >
                    {isReassigning ? 'Reassigning...' : 'Reassign & Delete'}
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
