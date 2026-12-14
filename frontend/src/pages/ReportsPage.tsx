import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { ReportSummary } from '../types';
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters';
import { PageTransition, ScrollReveal, CardHover } from '../components/AnimatedContainer';
import { motion } from 'framer-motion';
import {
  Download,
  Calendar,
  Layers,
  Printer,
  FileJson,
  Upload,
} from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const { categories, settings, showToast, triggerRefresh } = useApp();

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | ''>('');
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // JSON Import state
  const [isImporting, setIsImporting] = useState(false);

  const fetchReport = async () => {
    setIsLoading(true);
    try {
      const data = await api.getReportSummary({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        category_id: selectedCategory ? Number(selectedCategory) : undefined,
      });
      setSummary(data);
    } catch (err: any) {
      showToast(err.message || 'Failed to generate report', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [startDate, endDate, selectedCategory]);

  const handleExportCsv = () => {
    setIsExporting(true);
    try {
      const url = api.exportPurchasesCsvUrl({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        category_id: selectedCategory ? Number(selectedCategory) : undefined,
      });
      window.open(url, '_blank');
      showToast('Exporting purchases CSV...', 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to export CSV', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportJson = () => {
    try {
      const url = api.exportJsonUrl();
      window.open(url, '_blank');
      showToast('Exporting database backup JSON...', 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to export JSON backup', 'error');
    }
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const res = await api.importJson(file);
      showToast(res.message, 'success');
      triggerRefresh();
      fetchReport();
    } catch (err: any) {
      showToast(err.message || 'Failed to import JSON file', 'error');
    } finally {
      setIsImporting(false);
      e.target.value = '';
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <PageTransition className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937] tracking-tight">Reports & Data Exports</h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
            Audit your purchasing activity, generate custom date-filtered summaries, and export verified records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ y: 0 }}
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#374151] text-xs sm:text-sm font-semibold transition-all shadow-xs"
          >
            <Printer className="w-4 h-4 text-[#6B7280]" />
            <span>Print Report</span>
          </motion.button>

          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ y: 0 }}
            onClick={handleExportCsv}
            disabled={isExporting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] text-white font-medium text-xs sm:text-sm border border-neutral-700/40 shadow-xs hover:shadow-silver-md transition-all"
          >
            <Download className="w-4 h-4 text-[#D1D5DB]" />
            <span>Export CSV</span>
          </motion.button>
        </div>
      </div>

      {/* Date & Category Filter Box */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E5E7EB] shadow-silver-sm">
        <h3 className="text-xs font-semibold text-[#374151] uppercase tracking-wider mb-3">
          Configure Report Parameters
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Start Date */}
          <div className="relative">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#E5E7EB] text-xs sm:text-sm focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB] transition-all"
            />
            <Calendar className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-2.5 pointer-events-none" />
          </div>

          {/* End Date */}
          <div className="relative">
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#E5E7EB] text-xs sm:text-sm focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20 hover:border-[#D1D5DB] transition-all"
            />
            <Calendar className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-2.5 pointer-events-none" />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value ? Number(e.target.value) : '')}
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
        </div>
      </div>

      {/* Report Summary Cards with CardHover */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <CardHover className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-silver-sm">
          <span className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">Report Total Spending</span>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {formatCurrency(summary?.total_spending || 0, settings.currency_code, settings.currency_symbol)}
          </p>
          <p className="mt-1 text-xs text-[#9CA3AF]">Sum of filtered purchase records</p>
        </CardHover>

        <CardHover className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-silver-sm">
          <span className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">Total Purchases</span>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {formatNumber(summary?.total_purchases || 0)}
          </p>
          <p className="mt-1 text-xs text-[#9CA3AF]">Filtered item records count</p>
        </CardHover>

        <CardHover className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-silver-sm">
          <span className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">Average Ticket</span>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {formatCurrency(summary?.average_purchase_value || 0, settings.currency_code, settings.currency_symbol)}
          </p>
          <p className="mt-1 text-xs text-[#9CA3AF]">Per transaction in range</p>
        </CardHover>
      </div>

      {/* Category Breakdown Table */}
      <ScrollReveal className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm">
        <h3 className="font-bold text-[#1F2937] text-base mb-4">Category Allocation Summary</h3>
        {isLoading ? (
          <div className="py-8 flex items-center justify-center text-[#6B7280] text-xs">
            <div className="w-5 h-5 border-2 border-[#374151] border-t-transparent rounded-full animate-spin mr-2" />
            <span>Generating category summary...</span>
          </div>
        ) : summary?.category_breakdown.length === 0 ? (
          <p className="text-xs text-[#9CA3AF] py-6 text-center">No purchases recorded in this criteria</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F8F9FA] border-b border-[#E5E7EB] text-[#6B7280] font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Items Count</th>
                  <th className="py-3 px-4 text-right">Spending Total</th>
                  <th className="py-3 px-4 text-right">Percentage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F2F3]">
                {summary?.category_breakdown.map((c, i) => (
                  <tr key={i} className="hover:bg-[#FAFAF9] transition-colors">
                    <td className="py-3 px-4 font-semibold text-[#1F2937] flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                      <span>{c.category_name}</span>
                    </td>
                    <td className="py-3 px-4 text-right text-[#4B5563]">{c.purchase_count}</td>
                    <td className="py-3 px-4 text-right font-bold text-[#1F2937]">
                      {formatCurrency(c.total_amount, settings.currency_code, settings.currency_symbol)}
                    </td>
                    <td className="py-3 px-4 text-right text-[#6B7280]">{c.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ScrollReveal>

      {/* Top 5 High-Value Purchases */}
      <ScrollReveal delay={0.1} className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm">
        <h3 className="font-bold text-[#1F2937] text-base mb-4">Highest-Value Purchases in Period</h3>
        {summary?.top_purchases.length === 0 ? (
          <p className="text-xs text-[#9CA3AF] py-6 text-center">No purchases available</p>
        ) : (
          <div className="space-y-2.5">
            {summary?.top_purchases.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between p-3 rounded-xl bg-[#FAFAF9] border border-[#E5E7EB] text-xs sm:text-sm hover:border-[#D1D5DB] transition-all"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#E5E7EB] text-[#1F2937] font-bold flex items-center justify-center text-xs">
                    #{idx + 1}
                  </span>
                  <div>
                    <p className="font-bold text-[#1F2937]">{p.item_name}</p>
                    <p className="text-[#9CA3AF] text-[11px] mt-0.5">
                      {p.category_name} {p.vendor ? `• ${p.vendor}` : ''} •{' '}
                      {formatDate(p.purchase_date, settings.date_format)}
                    </p>
                  </div>
                </div>
                <span className="font-extrabold text-[#1F2937] text-sm">
                  {formatCurrency(p.total_amount, settings.currency_code, settings.currency_symbol)}
                </span>
              </div>
            ))}
          </div>
        )}
      </ScrollReveal>

      {/* Data Backup & Portability Section */}
      <ScrollReveal delay={0.15} className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm">
        <div className="flex items-center gap-2 mb-2">
          <FileJson className="w-5 h-5 text-[#374151]" />
          <h3 className="font-bold text-[#1F2937] text-base">Data Backup & Migration</h3>
        </div>
        <p className="text-xs sm:text-sm text-[#6B7280] mb-5 leading-relaxed">
          Export full application state (purchases, categories, budgets, and preferences) into a standard JSON file,
          or restore data from a previous backup.
        </p>

        <div className="flex flex-wrap gap-3">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ y: 0 }}
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#374151] text-xs sm:text-sm font-semibold transition-all shadow-xs"
          >
            <Download className="w-4 h-4 text-[#6B7280]" />
            <span>Download JSON Backup</span>
          </motion.button>

          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#374151] text-xs sm:text-sm font-semibold cursor-pointer transition-all shadow-xs">
            <Upload className="w-4 h-4 text-[#6B7280]" />
            <span>{isImporting ? 'Importing...' : 'Restore from Backup'}</span>
            <input
              type="file"
              accept=".json"
              onChange={handleImportJsonFile}
              disabled={isImporting}
              className="hidden"
            />
          </label>
        </div>
      </ScrollReveal>
    </PageTransition>
  );
};
