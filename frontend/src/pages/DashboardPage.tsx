import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { DashboardSummary, SpendingTrendPoint, CategoryBreakdownItem } from '../types';
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters';
import { CategoryIcon } from '../components/CategoryIcon';
import { PageTransition, ScrollReveal, CardHover } from '../components/AnimatedContainer';
import { motion } from 'framer-motion';
import {
  Wallet,
  ShoppingBag,
  TrendingUp,
  Tag,
  ArrowRight,
  Plus,
  Sparkles,
  Calendar,
  AlertCircle,
  HelpCircle,
  BarChart2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const SILVER_CHART_PALETTE = [
  '#374151', // Graphite
  '#64748B', // Slate
  '#4B5563', // Charcoal Mid
  '#C5A880', // Muted Champagne
  '#84A98C', // Soft Sage
  '#9CA3AF', // Platinum Grey
  '#71717A', // Zinc
  '#94A3B8', // Soft Silver
  '#A88B74', // Muted Bronze
  '#6B7280', // Classic Grey
];

export const DashboardPage: React.FC = () => {
  const { openAddPurchase, setActiveTab, settings, refreshTrigger } = useApp();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trends, setTrends] = useState<SpendingTrendPoint[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryBreakdownItem[]>([]);
  const [period, setPeriod] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setError(null);

    Promise.all([
      api.getDashboardSummary(),
      api.getAnalyticsOverview({ period }),
    ])
      .then(([dashRes, overviewRes]) => {
        if (!isMounted) return;
        setSummary(dashRes);
        setTrends(overviewRes.spending_trends);
        setCategoryBreakdown(overviewRes.category_breakdown);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || 'Failed to load dashboard metrics');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [period, refreshTrigger]);

  if (isLoading && !summary) {
    return (
      <div className="py-24 flex flex-col items-center justify-center text-[#6B7280]">
        <div className="w-9 h-9 border-3 border-[#374151] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-medium">Calculating verified metrics from persistent database...</p>
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="p-8 bg-white border border-red-200 rounded-2xl text-center max-w-lg mx-auto mt-12 shadow-silver-md">
        <AlertCircle className="w-10 h-10 text-red-600 mx-auto mb-3" />
        <h3 className="text-base font-bold text-[#1F2937]">Unable to Load Dashboard</h3>
        <p className="text-xs text-[#6B7280] mt-1 mb-4">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-[#1F2937] text-white rounded-xl text-xs font-semibold hover:bg-black transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  const hasPurchases = summary && summary.total_purchases > 0;

  return (
    <PageTransition className="space-y-7 max-w-7xl mx-auto">
      {/* A. Welcome Banner - Refined Pearl White, Mist Grey & Subtle Metallic Border */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-[#FAFAF9] to-[#F1F2F3] border border-[#D1D5DB] text-[#1F2937] p-6 sm:p-8 shadow-silver-sm">
        {/* Subtle metallic reflection line */}
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#E5E7EB] to-transparent" />

        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E5E7EB]/70 text-[11px] font-semibold text-[#374151] mb-3.5 border border-[#D1D5DB]">
            <Sparkles className="w-3.5 h-3.5 text-[#6B7280]" />
            <span>Smart Financial Optimizer</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2937]">
            Welcome to ShopSmart
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#4B5563] leading-relaxed max-w-xl">
            Understand your spending. Organize your purchases. Make smarter decisions through structured tracking and persistent storage.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ y: 0 }}
              onClick={openAddPurchase}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] text-white font-medium text-xs sm:text-sm border border-neutral-700/40 shadow-xs hover:shadow-silver-md transition-all"
            >
              <Plus className="w-4 h-4 text-[#D1D5DB]" />
              <span>Add Purchase</span>
            </motion.button>
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ y: 0 }}
              onClick={() => setActiveTab('reports')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#F3F4F6] text-[#374151] font-medium text-xs sm:text-sm border border-[#D1D5DB] shadow-xs transition-all"
            >
              <span>View Reports</span>
            </motion.button>
          </div>
        </div>

        {/* Ambient subtle decorative shape */}
        <div className="absolute -right-8 -bottom-8 w-60 h-60 bg-gradient-to-br from-[#E5E7EB]/40 to-transparent rounded-full pointer-events-none blur-2xl" />
      </div>

      {/* B. Summary Cards - Silver Minimalist Surfaces with Lift Hover Effect */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* 1. Total Spending */}
        <CardHover className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-silver-sm hover:border-[#D1D5DB] transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">Total Spending</span>
              <div className="w-8 h-8 rounded-lg bg-[#F1F2F3] border border-[#E5E7EB] text-[#374151] flex items-center justify-center">
                <Wallet className="w-4 h-4 text-[#4B5563]" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#1F2937] tracking-tight">
              {formatCurrency(summary?.total_spending || 0, settings.currency_code, settings.currency_symbol)}
            </p>
          </div>
          <p className="mt-2 text-[11px] text-[#9CA3AF]">Calculated cumulative expenses</p>
        </CardHover>

        {/* 2. Total Purchases */}
        <CardHover className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-silver-sm hover:border-[#D1D5DB] transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">Total Purchases</span>
              <div className="w-8 h-8 rounded-lg bg-[#F1F2F3] border border-[#E5E7EB] text-[#374151] flex items-center justify-center">
                <ShoppingBag className="w-4 h-4 text-[#4B5563]" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#1F2937] tracking-tight">
              {formatNumber(summary?.total_purchases || 0)}
            </p>
          </div>
          <p className="mt-2 text-[11px] text-[#9CA3AF]">Logged purchase transactions</p>
        </CardHover>

        {/* 3. Average Purchase Value */}
        <CardHover className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-silver-sm hover:border-[#D1D5DB] transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">Avg Purchase Value</span>
              <div className="w-8 h-8 rounded-lg bg-[#F1F2F3] border border-[#E5E7EB] text-[#374151] flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-[#4B5563]" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#1F2937] tracking-tight">
              {formatCurrency(summary?.average_purchase_value || 0, settings.currency_code, settings.currency_symbol)}
            </p>
          </div>
          <p className="mt-2 text-[11px] text-[#9CA3AF]">Per recorded transaction</p>
        </CardHover>

        {/* 4. Most Purchased Category */}
        <CardHover className="bg-white p-5 rounded-2xl border border-[#E5E7EB] shadow-silver-sm hover:border-[#D1D5DB] transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">Top Category</span>
              <div className="w-8 h-8 rounded-lg bg-[#F1F2F3] border border-[#E5E7EB] text-[#374151] flex items-center justify-center">
                <Tag className="w-4 h-4 text-[#4B5563]" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#1F2937] tracking-tight truncate">
              {summary?.most_purchased_category || 'None yet'}
            </p>
          </div>
          <p className="mt-2 text-[11px] text-[#9CA3AF]">
            {summary?.most_purchased_category
              ? `${summary.most_purchased_category_count} purchase${summary.most_purchased_category_count > 1 ? 's' : ''}`
              : 'Add purchases to determine'}
          </p>
        </CardHover>
      </div>

      {/* Main Grid: C. Spending Overview & D. Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* C. Spending Overview (2 cols) */}
        <ScrollReveal className="lg:col-span-2 bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-[#4B5563]" />
                <h3 className="font-bold text-[#1F2937] text-base">Spending Overview</h3>
              </div>
              <p className="text-xs text-[#6B7280] mt-0.5">Purchasing patterns and cumulative daily expenses</p>
            </div>

            {/* Period Filter Buttons in Silver/Platinum pill style */}
            <div className="inline-flex items-center p-1 bg-[#F1F2F3] border border-[#E5E7EB] rounded-xl text-xs font-medium self-start sm:self-auto">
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
                  {p === '7d' ? '7 Days' : p === '30d' ? '30 Days' : p === '90d' ? '90 Days' : 'All Time'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 min-h-[260px] flex items-center justify-center">
            {trends.length === 0 ? (
              <div className="text-center py-10 px-4">
                <Calendar className="w-9 h-9 text-[#D1D5DB] mx-auto mb-2" />
                <p className="text-xs font-semibold text-[#374151]">No purchases in this time period</p>
                <p className="text-[11px] text-[#9CA3AF] mt-1 max-w-xs mx-auto">
                  Add transactions to view interactive daily spending curves.
                </p>
                <button
                  onClick={openAddPurchase}
                  className="mt-4 px-3.5 py-1.5 bg-[#F1F2F3] hover:bg-[#E5E7EB] text-[#374151] border border-[#D1D5DB] rounded-xl text-xs font-medium transition-all inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add First Purchase</span>
                </button>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="silverSpendingGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4B5563" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#9CA3AF" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={{ stroke: '#E5E7EB' }}
                    tick={{ fontSize: 11, fill: '#6B7280' }}
                    tickFormatter={(val) => formatDate(val, settings.date_format)}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={{ stroke: '#E5E7EB' }}
                    tick={{ fontSize: 11, fill: '#6B7280' }}
                    tickFormatter={(val) => `${settings.currency_symbol}${val}`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload as SpendingTrendPoint;
                        return (
                          <div className="bg-white p-3 rounded-xl shadow-silver-md border border-[#D1D5DB] text-xs">
                            <p className="text-[#6B7280] font-medium">{formatDate(data.date, settings.date_format)}</p>
                            <p className="text-[#1F2937] font-bold text-sm mt-0.5">
                              {formatCurrency(data.amount, settings.currency_code, settings.currency_symbol)}
                            </p>
                            <p className="text-[#9CA3AF] mt-0.5">{data.count} purchase(s)</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#374151"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#silverSpendingGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </ScrollReveal>

        {/* D. Category Breakdown (1 col) */}
        <ScrollReveal delay={0.1} className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm flex flex-col">
          <div className="mb-4">
            <h3 className="font-bold text-[#1F2937] text-base">Category Breakdown</h3>
            <p className="text-xs text-[#6B7280]">Proportional spending by category</p>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-[#9CA3AF]">
              <Tag className="w-8 h-8 text-[#D1D5DB] mb-2" />
              <p className="text-xs font-medium">No category spending available</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={3}
                      dataKey="total_amount"
                    >
                      {categoryBreakdown.map((entry, index) => {
                        const sliceColor = SILVER_CHART_PALETTE[index % SILVER_CHART_PALETTE.length];
                        return <Cell key={`cell-${entry.category_id}`} fill={sliceColor} />;
                      })}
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
                              <p className="text-[#9CA3AF] mt-0.5">{data.percentage}% of total</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Category Legend List */}
              <div className="mt-4 space-y-2 max-h-40 overflow-y-auto pr-1">
                {categoryBreakdown.slice(0, 5).map((cat, index) => {
                  const sliceColor = SILVER_CHART_PALETTE[index % SILVER_CHART_PALETTE.length];
                  return (
                    <div key={cat.category_id} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: sliceColor }} />
                        <span className="font-medium text-[#374151] truncate">{cat.category_name}</span>
                      </div>
                      <div className="flex items-center gap-2 font-semibold">
                        <span className="text-[#1F2937]">
                          {formatCurrency(cat.total_amount, settings.currency_code, settings.currency_symbol)}
                        </span>
                        <span className="text-[#9CA3AF] font-normal w-10 text-right">{cat.percentage}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </ScrollReveal>
      </div>

      {/* Grid: E. Recent Purchases & F. Useful Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* E. Recent Purchases (2 cols) */}
        <ScrollReveal className="lg:col-span-2 bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-[#1F2937] text-base">Recent Purchases</h3>
              <p className="text-xs text-[#6B7280]">Latest 5 transactions added to your records</p>
            </div>
            <button
              onClick={() => setActiveTab('purchases')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#374151] hover:text-[#111827] transition-colors"
            >
              <span>View All Purchases</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {!hasPurchases || (summary?.recent_purchases && summary.recent_purchases.length === 0) ? (
            <div className="py-12 text-center">
              <ShoppingBag className="w-10 h-10 text-[#D1D5DB] mx-auto mb-2" />
              <p className="text-xs font-semibold text-[#374151]">No purchases yet</p>
              <p className="text-[11px] text-[#9CA3AF] mt-1">Start tracking your spending by adding your first purchase.</p>
              <button
                onClick={openAddPurchase}
                className="mt-4 px-4 py-2 bg-gradient-to-b from-[#374151] to-[#1F2937] text-white rounded-xl text-xs font-medium hover:from-[#2D3748] hover:to-[#111827] shadow-xs transition-all inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add First Purchase</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-[#6B7280] font-semibold uppercase tracking-wider text-[11px]">
                    <th className="pb-3 pl-1">Item</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3">Date</th>
                    <th className="pb-3 text-right">Qty</th>
                    <th className="pb-3 text-right pr-1">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F2F3]">
                  {summary?.recent_purchases.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F8F9FA] transition-colors">
                      <td className="py-3 pl-1 font-semibold text-[#1F2937]">
                        {p.item_name}
                        {p.vendor && <span className="block text-[11px] font-normal text-[#9CA3AF]">{p.vendor}</span>}
                      </td>
                      <td className="py-3">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F1F2F3] text-[#374151] border border-[#E5E7EB]">
                          <CategoryIcon name={p.category_icon || 'Tag'} size={12} />
                          {p.category_name}
                        </span>
                      </td>
                      <td className="py-3 text-[#6B7280] whitespace-nowrap">
                        {formatDate(p.purchase_date, settings.date_format)}
                      </td>
                      <td className="py-3 text-right text-[#4B5563]">{p.quantity}</td>
                      <td className="py-3 text-right pr-1 font-bold text-[#1F2937] whitespace-nowrap">
                        {formatCurrency(p.total_amount, settings.currency_code, settings.currency_symbol)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ScrollReveal>

        {/* F. Useful Insights (1 col) */}
        <ScrollReveal delay={0.1} className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-silver-sm flex flex-col">
          <div className="mb-4">
            <h3 className="font-bold text-[#1F2937] text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#4B5563]" />
              <span>Smart Insights</span>
            </h3>
            <p className="text-xs text-[#6B7280]">Explainable metrics from actual purchases</p>
          </div>

          {!summary?.insights || summary.insights.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-[#9CA3AF]">
              <HelpCircle className="w-8 h-8 text-[#D1D5DB] mb-2" />
              <p className="text-xs font-medium">Add more transactions to unlock spending insights</p>
            </div>
          ) : (
            <div className="space-y-3 flex-1 overflow-y-auto max-h-[380px] pr-1">
              {summary.insights.map((insight) => {
                let badgeClass = 'bg-[#F1F2F3] text-[#374151] border border-[#E5E7EB]';
                if (insight.status === 'positive') badgeClass = 'bg-emerald-50 text-emerald-700 border border-emerald-200';
                if (insight.status === 'negative') badgeClass = 'bg-red-50 text-red-700 border border-red-200';

                return (
                  <div
                    key={insight.id}
                    className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#FAFAF9] hover:bg-white hover:border-[#D1D5DB] hover:shadow-xs transition-all"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-[#1F2937]">{insight.title}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeClass}`}>
                        {insight.badge}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B7280] leading-relaxed">{insight.description}</p>
                    <p className="mt-2 text-sm font-bold text-[#1F2937]">
                      {formatCurrency(insight.value, settings.currency_code, settings.currency_symbol)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollReveal>
      </div>
    </PageTransition>
  );
};
