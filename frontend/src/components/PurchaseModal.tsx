import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { formatCurrency } from '../utils/formatters';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, DollarSign, Store, FileText, ShoppingBag, Layers, Calculator } from 'lucide-react';

export const PurchaseModal: React.FC = () => {
  const {
    isAddPurchaseOpen,
    closeAddPurchase,
    editingPurchaseId,
    closeEditPurchase,
    categories,
    settings,
    showToast,
    triggerRefresh,
  } = useApp();

  const [itemName, setItemName] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [quantity, setQuantity] = useState<string>('1');
  const [unitPrice, setUnitPrice] = useState<string>('');
  const [purchaseDate, setPurchaseDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [vendor, setVendor] = useState('');
  const [notes, setNotes] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingRecord, setIsLoadingRecord] = useState(false);

  // Dynamic calculated total
  const numQty = parseFloat(quantity) || 0;
  const numPrice = parseFloat(unitPrice) || 0;
  const calculatedTotal = numQty > 0 && numPrice >= 0 ? Math.round(numQty * numPrice * 100) / 100 : 0;

  // Prepopulate if editing
  useEffect(() => {
    if (!isAddPurchaseOpen) return;

    if (editingPurchaseId) {
      setIsLoadingRecord(true);
      api
        .getPurchase(editingPurchaseId)
        .then((p) => {
          setItemName(p.item_name);
          setCategoryId(p.category_id);
          setQuantity(String(p.quantity));
          setUnitPrice(String(p.unit_price));
          setPurchaseDate(p.purchase_date);
          setVendor(p.vendor || '');
          setNotes(p.notes || '');
          setErrors({});
        })
        .catch((err) => {
          showToast(err.message || 'Failed to load purchase details', 'error');
          handleClose();
        })
        .finally(() => {
          setIsLoadingRecord(false);
        });
    } else {
      // Reset for new purchase
      setItemName('');
      setCategoryId(categories.length > 0 ? categories[0].id : '');
      setQuantity('1');
      setUnitPrice('');
      setPurchaseDate(new Date().toISOString().split('T')[0]);
      setVendor('');
      setNotes('');
      setErrors({});
    }
  }, [isAddPurchaseOpen, editingPurchaseId, categories]);

  if (!isAddPurchaseOpen) return null;

  const handleClose = () => {
    if (editingPurchaseId) {
      closeEditPurchase();
    } else {
      closeAddPurchase();
    }
    setErrors({});
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!itemName.trim()) {
      errs.itemName = 'Item name is required';
    }
    if (!categoryId) {
      errs.categoryId = 'Please select a valid category';
    }
    const q = parseFloat(quantity);
    if (isNaN(q) || q <= 0) {
      errs.quantity = 'Quantity must be a positive number (> 0)';
    }
    const p = parseFloat(unitPrice);
    if (isNaN(p) || p < 0) {
      errs.unitPrice = 'Unit price cannot be negative';
    }
    if (!purchaseDate) {
      errs.purchaseDate = 'Purchase date is required';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const payload = {
        item_name: itemName.trim(),
        category_id: Number(categoryId),
        quantity: parseFloat(quantity),
        unit_price: parseFloat(unitPrice),
        purchase_date: purchaseDate,
        vendor: vendor.trim(),
        notes: notes.trim(),
      };

      if (editingPurchaseId) {
        await api.updatePurchase(editingPurchaseId, payload);
        showToast('Purchase updated successfully', 'success');
      } else {
        await api.createPurchase(payload);
        showToast('Purchase recorded successfully', 'success');
      }

      triggerRefresh();
      handleClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to save purchase', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs transition-opacity"
          onClick={handleClose}
        />
        <div className="flex min-h-full items-center justify-center p-4">
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
            className="relative transform overflow-hidden rounded-2xl bg-white p-6 sm:p-7 text-left shadow-silver-lg border border-[#E5E7EB] w-full max-w-xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F1F2F3] border border-[#E5E7EB] text-[#374151] flex items-center justify-center shadow-xs">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-[#1F2937] tracking-tight">
                    {editingPurchaseId ? 'Edit Purchase' : 'Add New Purchase'}
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    {editingPurchaseId ? 'Update item details and values' : 'Record a new purchase transaction'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="text-[#9CA3AF] hover:text-[#1F2937] rounded-lg p-2 hover:bg-[#F3F4F6] transition-colors"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isLoadingRecord ? (
              <div className="py-12 flex flex-col items-center justify-center text-[#6B7280]">
                <div className="w-8 h-8 border-3 border-[#374151] border-t-transparent rounded-full animate-spin mb-3" />
                <p className="text-xs font-medium">Loading purchase details...</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {/* Item Name */}
                <div>
                  <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-1.5">
                    Item Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g. Ergonomic Office Chair, Groceries, Milk"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                      errors.itemName
                        ? 'border-red-300 focus:border-red-500 bg-red-50/20'
                        : 'border-[#E5E7EB] focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB]'
                    }`}
                  />
                  {errors.itemName && <p className="mt-1 text-xs text-red-600">{errors.itemName}</p>}
                </div>

                {/* Category & Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-1.5">
                      Category <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(Number(e.target.value))}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm appearance-none bg-white focus:outline-none transition-all ${
                          errors.categoryId
                            ? 'border-red-300 focus:border-red-500'
                            : 'border-[#E5E7EB] focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB]'
                        }`}
                      >
                        <option value="" disabled>
                          Select a category
                        </option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <Layers className="w-4 h-4 text-[#9CA3AF] absolute right-3.5 top-3 pointer-events-none" />
                    </div>
                    {errors.categoryId && <p className="mt-1 text-xs text-red-600">{errors.categoryId}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-1.5">
                      Purchase Date <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={purchaseDate}
                        onChange={(e) => setPurchaseDate(e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                          errors.purchaseDate
                            ? 'border-red-300 focus:border-red-500'
                            : 'border-[#E5E7EB] focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB]'
                        }`}
                      />
                      <Calendar className="w-4 h-4 text-[#9CA3AF] absolute right-3.5 top-3 pointer-events-none" />
                    </div>
                    {errors.purchaseDate && <p className="mt-1 text-xs text-red-600">{errors.purchaseDate}</p>}
                  </div>
                </div>

                {/* Quantity, Unit Price & Dynamic Calculated Total */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-1.5">
                      Quantity <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.0001"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="1"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                        errors.quantity
                          ? 'border-red-300 focus:border-red-500'
                          : 'border-[#E5E7EB] focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB]'
                      }`}
                    />
                    {errors.quantity && <p className="mt-1 text-xs text-red-600">{errors.quantity}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-1.5">
                      Unit Price ({settings.currency_symbol}) <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={unitPrice}
                        onChange={(e) => setUnitPrice(e.target.value)}
                        placeholder="0.00"
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                          errors.unitPrice
                            ? 'border-red-300 focus:border-red-500'
                            : 'border-[#E5E7EB] focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB]'
                        }`}
                      />
                      <DollarSign className="w-4 h-4 text-[#9CA3AF] absolute right-3.5 top-3 pointer-events-none" />
                    </div>
                    {errors.unitPrice && <p className="mt-1 text-xs text-red-600">{errors.unitPrice}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-1.5 flex items-center gap-1">
                      <Calculator className="w-3.5 h-3.5 text-[#9CA3AF]" />
                      <span>Total Amount</span>
                    </label>
                    <div className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#F8F9FA] to-[#F1F2F3] border border-[#D1D5DB] text-[#1F2937] font-bold text-sm flex items-center justify-between shadow-xs">
                      <span className="text-[11px] text-[#6B7280] font-medium">Qty × Price</span>
                      <span>{formatCurrency(calculatedTotal, settings.currency_code, settings.currency_symbol)}</span>
                    </div>
                  </div>
                </div>

                {/* Vendor & Notes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-1.5">
                      Store or Vendor <span className="text-[#9CA3AF] font-normal">(Optional)</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={vendor}
                        onChange={(e) => setVendor(e.target.value)}
                        placeholder="e.g. Apple Store, Whole Foods"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB] transition-all"
                      />
                      <Store className="w-4 h-4 text-[#9CA3AF] absolute right-3.5 top-3 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-1.5">
                      Notes <span className="text-[#9CA3AF] font-normal">(Optional)</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. Serial number, warranty"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB] transition-all"
                      />
                      <FileText className="w-4 h-4 text-[#9CA3AF] absolute right-3.5 top-3 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-4 border-t border-[#E5E7EB] flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-5 py-2.5 text-sm font-semibold text-[#4B5563] bg-white border border-[#E5E7EB] rounded-xl hover:bg-[#F3F4F6] transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2.5 text-sm font-medium text-white bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] rounded-xl border border-neutral-700/40 shadow-xs hover:shadow-silver-md disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                  >
                    {isSubmitting && (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    )}
                    {editingPurchaseId ? 'Save Changes' : 'Record Purchase'}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
};
