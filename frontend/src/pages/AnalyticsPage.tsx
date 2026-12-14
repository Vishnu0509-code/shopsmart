import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { AnalyticsData, CategoryBreakdownItem, MonthlySpendingItem } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import { PageTransition, ScrollReveal, CardHover } from '../components/AnimatedContainer';
import { motion } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  BarChart3,
  Store,
  Award,
  Plus,
} from 'lucide-react';

const SILVER_PALETTE = [
  '#374151', // Graphite
  '#64748B', // Slate
  '#C5A880', // Muted Champagne
  '#84A98C', // Soft Sage
  '#A88B74', // Muted Bronze
  '#9CA3AF', // Platinum Grey
  '#71717A', // Zinc
  '#4B5563', // Charcoal Mid
  '#94A3B8', // Soft Silver
  '#6B7280', // Classic Grey
];

export const AnalyticsPage: React.FC = () => {
  const { openAddPurchase, categories, settings, refreshTrigger } = useApp();

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [period, setPeriod] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [selectedCategory, setSelectedCategory] = useState<number | ''>('');
  const [vendorFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    api
      .getAnalyticsOverview({
        period,
        category_id: selectedCategory ? Number(selectedCategory) : undefined,
        vendor: vendorFilter.trim() || undefined,
      })
      .then((data) => {
        if (isMounted) setAnalytics(data);
      })
      .catch((err) => {
        console.error('Failed to load analytics', err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [period, selectedCategory, vendorFilter, refreshTrigger]);

  const overview = analytics?.overview;
  const hasData = overview && overview.total_purchases > 0;

  return (
    <PageTransition className="space-y-6 max-w-7xl mx-auto">
      {/* Top Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937] tracking-tight">Spending Analytics</h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
            Transform your purchase transactions into clear visual trends and insights.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Period selector */}
          <div className="inline-flex items-center p-1 bg-[#F1F2F3] border border-[#E5E7EB] rounded-xl text-xs font-medium">
            {(['7d', '30d', '90d', 'all'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  period === p
                    ? 'bg-white text-[#1F2937] font-bold shadow-xs border border-[#D1D5DB]'
                    : 'text-[#6B7280] hover:text-[#1F2937]'
                }`}
              >
                {p === '7d' ? '7D' : p === '30d' ? '30D' : p === '90d' ? '90D' : 'All'}
              </button>
            ))}
          </div>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value ? Number(e.target.value) : '')}
            className="px-3 py-2 bg-white border border-[#E5E7EB] rounded-xl text-xs font-medium text-[#374151] focus:outline-none focus:border-[#4B5563] focus:ring-2 focus:ring-[#9CA3AF]/20"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading && !analytics ? (
        <div className="py-20 flex flex-col items-center justify-center text-[#6B7280]">
          <div className="w-8 h-8 border-3 border-[#374151] border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs font-medium">Computing analytics data...</p>
        </div>
      ) : !hasData ? (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-12 text-center max-w-lg mx-auto mt-8 shadow-silver-sm">
          <BarChart3 className="w-12 h-12 text-[#D1D5DB] mx-auto mb-3" />
          <h3 className="text-base font-bold text-[#1F2937]">No Analytics Data Available</h3>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            There are no purchases matching the active period and filters. Add purchases to unlock detailed charts.
          </p>
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ y: 0 }}
            onClick={openAddPurchase}
            className="mt-5 px-5 py-2.5 bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] text-white rounded-xl text-xs font-medium shadow-xs transition-all inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4 text-[#D1D5DB]" />
            <span>Add Purchase</span>
          </motion.button>
        </div>
      ) : (
        <>
          {/* Key Metric Highlights with CardHover */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CardHover className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-silver-sm">
              <span className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">Filtered Spending</span>
              <p className="mt-2 text-2xl font-bold text-[#1F2937]">
                {formatCurrency(overview?.total_spending || 0, settings.currency_code, settings.currency_symbol)}
              </p>
              <p className="mt-1 text-xs text-[#9CA3AF]">Total in selected timeframe</p>
            </CardHover>

            <CardHover className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-silver-sm">
              <span className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">Average Ticket</span>
              <p className="mt-2 text-2xl font-bold text-[#1F2937]">
                {formatCurrency(overview?.average_purchase_value || 0, settings.currency_code, settings.currency_symbol)}
              </p>
              <p className="mt-1 text-xs text-[#9CA3AF]">Across {overview?.total_purchases} items</p>
            </CardHover>

            <CardHover className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-silver-sm">
              <span className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">Top Category</span>
              <p className="mt-2 text-2xl font-bold text-[#1F2937] truncate">
                {overview?.most_purchased_category || 'N/A'}
              </p>
              <p className="mt-1 text-xs text-[#9CA3AF]">{overview?.most_purchased_category_count} purchases logged</p>
            </CardHover>
          </div>

          {/* Chart Row 1: Monthly Spending & Category Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Monthly Spending Bar Chart */}
            <ScrollReveal className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm flex flex-col">
              <div className="mb-4">
                <h3 className="font-bold text-[#1F2937] text-base">Monthly Spending Trend</h3>
                <p className="text-xs text-[#6B7280]">Expenditures aggregated by calendar month</p>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.monthly_spending || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis
                      dataKey="month_name"
                      tickLine={false}
                      axisLine={{ stroke: '#E5E7EB' }}
                      tick={{ fontSize: 11, fill: '#6B7280' }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={{ stroke: '#E5E7EB' }}
                      tick={{ fontSize: 11, fill: '#6B7280' }}
                      tickFormatter={(v) => `${settings.currency_symbol}${v}`}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload as MonthlySpendingItem;
                          return (
                            <div className="bg-white p-3 rounded-xl shadow-silver-md border border-[#D1D5DB] text-xs">
                              <p className="font-semibold text-[#1F2937]">{data.month_name}</p>
                              <p className="text-[#374151] font-bold text-sm mt-0.5">
                                {formatCurrency(data.total_amount, settings.currency_code, settings.currency_symbol)}
                              </p>
                              <p className="text-[#9CA3AF] mt-0.5">{data.purchase_count} purchase(s)</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="total_amount" fill="#374151" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ScrollReveal>

            {/* Category Breakdown Pie */}
            <ScrollReveal delay={0.1} className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm flex flex-col">
              <div className="mb-4">
                <h3 className="font-bold text-[#1F2937] text-base">Category Spending Allocation</h3>
                <p className="text-xs text-[#6B7280]">Breakdown and percentage share across categories</p>
              </div>

              <div className="flex-1 flex flex-col justify-between">
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics?.category_breakdown || []}
                        cx="50%"
                        cy="50%"
                        outerRadius={75}
                        innerRadius={45}
                        dataKey="total_amount"
                        paddingAngle={2}
                      >
                        {analytics?.category_breakdown.map((entry, index) => (
                          <Cell key={`cat-${entry.category_id}`} fill={SILVER_PALETTE[index % SILVER_PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload as CategoryBreakdownItem;
                            return (
                              <div className="bg-white p-2.5 rounded-xl shadow-silver-md border border-[#D1D5DB] text-xs">
                                <p className="font-semibold text-[#1F2937]">{data.category_name}</p>
                                <p className="text-[#374151] font-bold mt-0.5">
                                  {formatCurrency(data.total_amount, settings.currency_code, settings.currency_symbol)}
                                </p>
                                <p className="text-[#9CA3AF] mt-0.5">{data.percentage}% share</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-4 space-y-2 max-h-36 overflow-y-auto pr-1">
                  {analytics?.category_breakdown.map((c, index) => {
                    const sliceColor = SILVER_PALETTE[index % SILVER_PALETTE.length];
                    return (
                      <div key={c.category_id} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sliceColor }} />
                          <span className="text-[#374151] font-medium">{c.category_name}</span>
                        </div>
                        <div className="flex items-center gap-2 font-semibold">
                          <span className="text-[#1F2937]">
                            {formatCurrency(c.total_amount, settings.currency_code, settings.currency_symbol)}
                          </span>
                          <span className="text-[#9CA3AF] w-10 text-right">{c.percentage}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* Chart Row 2: Top Purchases & Store/Vendor breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top 5 Purchases */}
            <ScrollReveal className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm">
              <div className="flex items-center gap-2 mb-4">
                <Award className="w-5 h-5 text-[#C5A880]" />
                <div>
                  <h3 className="font-bold text-[#1F2937] text-base">Highest Value Purchases</h3>
                  <p className="text-xs text-[#6B7280]">Largest individual purchase transactions</p>
                </div>
              </div>

              <div className="space-y-2.5">
                {analytics?.highest_value_purchases.map((p, idx) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#FAFAF9] border border-[#E5E7EB] text-xs hover:border-[#D1D5DB] transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#E5E7EB] text-[#1F2937] font-bold flex items-center justify-center text-xs">
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="font-bold text-[#1F2937]">{p.item_name}</p>
                        <p className="text-[#9CA3AF] text-[11px] mt-0.5">
                          {p.category_name} • {formatDate(p.purchase_date, settings.date_format)}
                        </p>
                      </div>
                    </div>
                    <span className="font-extrabold text-[#1F2937] text-sm">
                      {formatCurrency(p.total_amount, settings.currency_code, settings.currency_symbol)}
                    </span>
                  </div>
                ))}
              </div>
            </ScrollReveal>

            {/* Store / Vendor Spending */}
            <ScrollReveal delay={0.1} className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm">
              <div className="flex items-center gap-2 mb-4">
                <Store className="w-5 h-5 text-[#4B5563]" />
                <div>
                  <h3 className="font-bold text-[#1F2937] text-base">Spending by Store / Vendor</h3>
                  <p className="text-xs text-[#6B7280]">Distribution across recurring shopping vendors</p>
                </div>
              </div>

              {analytics?.vendor_spending.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#9CA3AF]">No vendor information recorded</div>
              ) : (
                <div className="space-y-2.5">
                  {analytics?.vendor_spending.map((v, i) => (
                    <div key={i} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[#FAFAF9] border border-[#E5E7EB] hover:border-[#D1D5DB] transition-all">
                      <div>
                        <p className="font-semibold text-[#1F2937]">{v.vendor}</p>
                        <p className="text-[#9CA3AF] text-[11px]">{v.count} purchase(s)</p>
                      </div>
                      <span className="font-bold text-[#374151]">
                        {formatCurrency(v.total_amount, settings.currency_code, settings.currency_symbol)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </ScrollReveal>
          </div>
        </>
      )}
    </PageTransition>
  );
};
