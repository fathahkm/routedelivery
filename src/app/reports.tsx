import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import React, { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import AppCard from '../components/AppCard';
import AppHeader from '../components/AppHeader';
import { reportApi } from '../services/api/reportApi';
import { useDataStore } from '../store/dataStore';

type ReportTab = 'sales' | 'collections' | 'dues' | 'stock' | 'expenses' | 'profit';
type DateFilter = 'today' | 'weekly' | 'monthly';

type ReportMetricProps = {
  label: string;
  value: string;
  tone: 'slate' | 'emerald' | 'rose' | 'amber' | 'purple';
  helper?: string;
};

function ReportMetric({ label, value, tone, helper }: ReportMetricProps) {
  const toneMap = {
    slate: { bg: 'bg-slate-50', text: 'text-slate-900', accent: 'text-slate-500' },
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-700', accent: 'text-emerald-500' },
    rose: { bg: 'bg-rose-50', text: 'text-rose-700', accent: 'text-rose-500' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-700', accent: 'text-amber-500' },
    purple: { bg: 'bg-purple-50', text: 'text-purple-700', accent: 'text-purple-500' },
  }[tone];

  return (
    <View className={`flex-1 rounded-2xl p-3 ${toneMap.bg}`}>
      <Text className={`text-[9px] font-black uppercase tracking-wider ${toneMap.accent}`}>{label}</Text>
      <Text className={`text-base font-black mt-1 ${toneMap.text}`}>{value}</Text>
      {helper ? <Text className="text-slate-400 text-[9px] font-semibold mt-0.5">{helper}</Text> : null}
    </View>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View className="mb-2 mt-1 px-1">
      <Text className="text-slate-900 text-sm font-black uppercase tracking-wider">{title}</Text>
      {subtitle ? <Text className="text-slate-400 text-[10px] font-medium mt-1">{subtitle}</Text> : null}
    </View>
  );
}

export default function ReportsScreen() {
  const [activeTab, setActiveTab] = useState<ReportTab>('sales');
  const [dateFilter, setDateFilter] = useState<DateFilter>('weekly');

  // Local SQLite Zustand backup state
  const { bills, customers, expenses, purchases, suppliers, products, fetchData } = useDataStore();

  // --- API QUERIES (TANSTACK QUERY) ---
  const salesQuery = useQuery({
    queryKey: ['salesReport', dateFilter],
    queryFn: () => reportApi.getSales(dateFilter),
    enabled: activeTab === 'sales',
  });

  const collectionsQuery = useQuery({
    queryKey: ['collectionsReport', dateFilter],
    queryFn: () => reportApi.getCollections(dateFilter),
    enabled: activeTab === 'collections',
  });

  const duesQuery = useQuery({
    queryKey: ['duesReport'],
    queryFn: reportApi.getDues,
    enabled: activeTab === 'dues',
  });

  const stockQuery = useQuery({
    queryKey: ['stockReport'],
    queryFn: reportApi.getStock,
    enabled: activeTab === 'stock',
  });

  const expensesQuery = useQuery({
    queryKey: ['expensesReport', dateFilter],
    queryFn: () => reportApi.getExpenses(dateFilter),
    enabled: activeTab === 'expenses',
  });

  const profitQuery = useQuery({
    queryKey: ['profitReport', dateFilter],
    queryFn: () => reportApi.getProfitEstimate(dateFilter),
    enabled: activeTab === 'profit',
  });

  const isCloudLoading = 
    (activeTab === 'sales' && salesQuery.isLoading) ||
    (activeTab === 'collections' && collectionsQuery.isLoading) ||
    (activeTab === 'dues' && duesQuery.isLoading) ||
    (activeTab === 'stock' && stockQuery.isLoading) ||
    (activeTab === 'expenses' && expensesQuery.isLoading) ||
    (activeTab === 'profit' && profitQuery.isLoading);

  const isCloudError =
    (activeTab === 'sales' && salesQuery.isError) ||
    (activeTab === 'collections' && collectionsQuery.isError) ||
    (activeTab === 'dues' && duesQuery.isError) ||
    (activeTab === 'stock' && stockQuery.isError) ||
    (activeTab === 'expenses' && expensesQuery.isError) ||
    (activeTab === 'profit' && profitQuery.isError);

  const handleRefresh = async () => {
    await fetchData();
    if (activeTab === 'sales') salesQuery.refetch();
    if (activeTab === 'collections') collectionsQuery.refetch();
    if (activeTab === 'dues') duesQuery.refetch();
    if (activeTab === 'stock') stockQuery.refetch();
    if (activeTab === 'expenses') expensesQuery.refetch();
    if (activeTab === 'profit') profitQuery.refetch();
  };

  // --- LOCAL SQLite FALLBACK COMPUTATIONS ---
  const todayStr = new Date().toISOString().split('T')[0];
  const getPeriodFilteredBills = () => {
    return bills.filter(b => {
      if (dateFilter === 'today') return b.bill_date === todayStr;
      if (dateFilter === 'weekly') {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        return new Date(b.bill_date) >= sevenDaysAgo;
      }
      // monthly
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      return new Date(b.bill_date) >= thirtyDaysAgo;
    });
  };

  const getPeriodFilteredExpenses = () => {
    return expenses.filter(e => {
      if (dateFilter === 'today') return e.expense_date === todayStr;
      if (dateFilter === 'weekly') {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        return new Date(e.expense_date) >= sevenDaysAgo;
      }
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      return new Date(e.expense_date) >= thirtyDaysAgo;
    });
  };

  const getPeriodFilteredPurchases = () => {
    return purchases.filter(p => {
      if (dateFilter === 'today') return p.purchase_date === todayStr;
      if (dateFilter === 'weekly') {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        return new Date(p.purchase_date) >= sevenDaysAgo;
      }
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      return new Date(p.purchase_date) >= thirtyDaysAgo;
    });
  };

  // Render Category Sub-tabs
  const renderSubTabs = () => {
    const tabs: { key: ReportTab; label: string; icon: string }[] = [
      { key: 'sales', label: 'Sales', icon: 'chart-bar' },
      { key: 'collections', label: 'Collections', icon: 'cash-check' },
      { key: 'dues', label: 'Dues', icon: 'scale-balance' },
      { key: 'stock', label: 'Stock', icon: 'package-variant' },
      { key: 'expenses', label: 'Expenses', icon: 'card-minus' },
      { key: 'profit', label: 'Profit', icon: 'calculator' },
    ];

    return (
      <View className="px-4 mb-2.5">
        <View className="bg-white border border-slate-100 rounded-[28px] p-3 shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
          <Text className="text-slate-500 text-[9px] font-black uppercase tracking-[0.22em] mb-3 px-1">
            Report Sections
          </Text>
          <View className="flex-row flex-wrap gap-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.7}
              className={`flex-row items-center justify-center px-3 py-3 rounded-2xl border flex-1 min-w-[31%] ${
                isActive ? 'bg-slate-900 border-slate-900 shadow-sm' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <View className="items-center">
                <MaterialCommunityIcons
                  name={tab.icon as any}
                  size={16}
                  color={isActive ? '#FFFFFF' : '#64748B'}
                />
                <Text className={`text-[10px] font-black uppercase tracking-wider mt-1 text-center ${isActive ? 'text-white' : 'text-slate-600'}`}>
                  {tab.label}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
          </View>
        </View>
      </View>
    );
  };

  // Render Date Filter Selector
  const renderDateFilters = () => {
    if (activeTab === 'dues' || activeTab === 'stock') return null; // No date filter for static balances
    const filters: { key: DateFilter; label: string }[] = [
      { key: 'today', label: 'Today' },
      { key: 'weekly', label: 'Last 7 Days' },
      { key: 'monthly', label: 'Last 30 Days' },
    ];
    return (
      <View className="flex-row justify-between bg-white border border-slate-100 px-3 py-3 mb-4 rounded-3xl mx-4 shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
        {filters.map((f) => {
          const isActive = dateFilter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              onPress={() => setDateFilter(f.key)}
              className={`px-3 py-2 rounded-xl ${isActive ? 'bg-orange-500' : 'bg-slate-50'}`}
              activeOpacity={0.7}
            >
              <Text className={`text-[10px] font-black uppercase tracking-wider ${isActive ? 'text-white' : 'text-slate-400'}`}>
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  // --- RENDER INNER ACTIVE REPORT ---
  const renderActiveReport = () => {
    if (isCloudLoading) {
      return (
        <View className="py-20 items-center justify-center">
          <ActivityIndicator size="large" color="#F97316" />
          <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-3">Aggregating Cloud Ledgers...</Text>
        </View>
      );
    }

    const modeBadge = (
      <View className="flex-row justify-between items-center mb-3 px-1">
        <View className={`flex-row items-center px-3 py-1.5 rounded-full ${!isCloudError ? 'bg-emerald-50' : 'bg-amber-50'}`}>
          <View className={`w-2 h-2 rounded-full mr-2 ${!isCloudError ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          <Text className={`text-[9px] font-black uppercase tracking-wider ${!isCloudError ? 'text-emerald-700' : 'text-amber-700'}`}>
            {!isCloudError ? 'Cloud sync active' : 'Local fallback active'}
          </Text>
        </View>
        <Text className="text-slate-400 text-[9px] font-bold uppercase tracking-wider">
          {dateFilter === 'today' ? 'Today' : dateFilter === 'weekly' ? '7 days' : '30 days'}
        </Text>
      </View>
    );

    switch (activeTab) {
      case 'sales': {
        // 1. SALES REPORT VIEW
        const data = !isCloudError && salesQuery.data ? salesQuery.data : {
          totalBilled: getPeriodFilteredBills().reduce((sum, b) => sum + b.total_amount, 0),
          totalCollected: getPeriodFilteredBills().reduce((sum, b) => sum + b.paid_amount, 0),
          totalDue: getPeriodFilteredBills().reduce((sum, b) => sum + (b.total_amount - b.paid_amount), 0),
          salesList: getPeriodFilteredBills().map(b => ({
            _id: b.id,
            billNumber: b.id.substring(0, 6).toUpperCase(),
            totalAmount: b.total_amount,
            paidAmount: b.paid_amount,
            dueAmount: b.total_amount - b.paid_amount,
            createdAt: b.bill_date,
            customer: { name: b.customer_name || 'Walk-in Customer' }
          }))
        };

        return (
          <View className="px-4">
            {modeBadge}
            <View className="bg-slate-900 rounded-[28px] p-4 mb-4 shadow-[0_8px_24px_rgba(15,23,42,0.18)]">
              <Text className="text-slate-400 text-[9px] font-bold uppercase tracking-[0.22em]">Sales snapshot</Text>
              <Text className="text-white text-2xl font-black mt-1">₹{data.totalBilled.toFixed(0)}</Text>
              <Text className="text-slate-300 text-[10px] mt-1">Billing, collections, and dues for the selected period.</Text>
              <View className="flex-row gap-2 mt-4">
                <ReportMetric label="Collected" value={`₹${data.totalCollected.toFixed(0)}`} tone="emerald" helper="Cash-in" />
                <ReportMetric label="Due" value={`₹${data.totalDue.toFixed(0)}`} tone="rose" helper="Pending" />
              </View>
            </View>

            <SectionTitle title="Period Invoices" subtitle="Latest invoices in the selected range" />
            {data.salesList.length === 0 ? (
              <AppCard className="items-center justify-center p-8 bg-white"><Text className="text-slate-400 text-[10px] font-bold uppercase">No Invoices</Text></AppCard>
            ) : (
              data.salesList.map((item: any, idx: number) => (
                <AppCard key={item._id || idx} className="p-3 flex-row justify-between items-center bg-white shadow-[0_1px_4px_rgba(0,0,0,0.01)] mb-2.5">
                  <View>
                    <Text className="text-slate-900 text-xs font-black">{(item.customer as any)?.name || 'Walk-in Customer'}</Text>
                    <Text className="text-slate-400 text-[9px] font-semibold mt-0.5">Inv #{item.billNumber} • {new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-slate-800 text-xs font-black">₹{item.totalAmount.toFixed(0)}</Text>
                    {item.dueAmount > 0 ? (
                      <Text className="text-rose-500 text-[8px] font-extrabold mt-0.5">DUE: ₹{item.dueAmount.toFixed(0)}</Text>
                    ) : (
                      <Text className="text-emerald-500 text-[8px] font-extrabold mt-0.5">PAID</Text>
                    )}
                  </View>
                </AppCard>
              ))
            )}
          </View>
        );
      }
      case 'collections': {
        // 2. COLLECTIONS REPORT VIEW
        const data = !isCloudError && collectionsQuery.data ? collectionsQuery.data : {
          collectedAmount: getPeriodFilteredBills().reduce((sum, b) => sum + b.paid_amount, 0),
          pendingCollections: customers.reduce((sum, c) => sum + c.due_amount, 0),
          recentCollections: getPeriodFilteredBills().filter(b => b.paid_amount > 0).map(b => ({
            _id: b.id,
            amount: b.paid_amount,
            paymentMethod: b.payment_method || 'Cash',
            paymentDate: b.bill_date,
            customer: { name: b.customer_name || 'Walk-in Customer' }
          }))
        };

        return (
          <View className="px-4">
            {modeBadge}
            <View className="bg-white rounded-[28px] p-4 mb-4 border border-slate-100 shadow-sm">
              <Text className="text-slate-500 text-[9px] font-black uppercase tracking-[0.22em]">Collections snapshot</Text>
              <Text className="text-slate-900 text-2xl font-black mt-1">₹{data.collectedAmount.toFixed(0)}</Text>
              <Text className="text-slate-400 text-[10px] mt-1">Money received during the active period.</Text>
              <View className="flex-row gap-2 mt-4">
                <ReportMetric label="Receivables" value={`₹${data.pendingCollections.toFixed(0)}`} tone="amber" helper="Outstanding" />
              </View>
            </View>

            <SectionTitle title="Recent Collections" subtitle="Payments received in the period" />
            {data.recentCollections.length === 0 ? (
              <AppCard className="items-center justify-center p-8 bg-white"><Text className="text-slate-400 text-[10px] font-bold uppercase">No collections</Text></AppCard>
            ) : (
              data.recentCollections.map((item: any, idx: number) => (
                <AppCard key={item._id || idx} className="p-3 flex-row justify-between items-center bg-white shadow-[0_1px_4px_rgba(0,0,0,0.01)] mb-2.5">
                  <View>
                    <Text className="text-slate-900 text-xs font-black">{(item.customer as any)?.name}</Text>
                    <Text className="text-slate-400 text-[9px] font-semibold mt-0.5">{item.paymentMethod} • {new Date(item.paymentDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Text>
                  </View>
                  <Text className="text-emerald-600 text-xs font-black">+₹{item.amount.toFixed(0)}</Text>
                </AppCard>
              ))
            )}
          </View>
        );
      }
      case 'dues': {
        // 3. DUES REPORT (CUSTOMER & SUPPLIER DUE)
        const data = !isCloudError && duesQuery.data ? duesQuery.data : {
          customers: customers.filter(c => c.due_amount > 0).map(c => ({ _id: c.id, name: c.name, phone: c.phone, currentDue: c.due_amount, route: { name: 'Main Route' } })),
          totalCustomerDue: customers.reduce((sum, c) => sum + c.due_amount, 0),
          suppliers: suppliers.filter(s => s.due_amount > 0).map(s => ({ _id: s.id, name: s.name, phone: s.phone, totalPending: s.due_amount })),
          totalSupplierDue: suppliers.reduce((sum, s) => sum + (s.due_amount || 0), 0)
        };

        return (
          <View className="px-4">
            {modeBadge}
            <View className="bg-rose-500 rounded-[28px] p-4 mb-4 shadow-[0_8px_24px_rgba(239,68,68,0.14)]">
              <Text className="text-rose-100 text-[9px] font-black uppercase tracking-[0.22em]">Customer receivables</Text>
              <Text className="text-white text-2xl font-black mt-1">₹{data.totalCustomerDue.toFixed(0)}</Text>
              <Text className="text-rose-100/80 text-[10px] mt-1">Outstanding balances from customers.</Text>
            </View>

            <SectionTitle title="Debtor Stores" subtitle="Customers with pending balances" />
            {data.customers.length === 0 ? (
              <AppCard className="items-center justify-center p-6 bg-white"><Text className="text-emerald-600 text-[10px] font-bold uppercase">All collections cleared!</Text></AppCard>
            ) : (
              data.customers.map((c: any, idx: number) => (
                <AppCard key={c._id || idx} className="p-3 flex-row justify-between items-center bg-white shadow-[0_1px_4px_rgba(0,0,0,0.01)] mb-2.5">
                  <View>
                    <Text className="text-slate-900 text-xs font-black">{c.name}</Text>
                    <Text className="text-slate-400 text-[8px] font-bold uppercase mt-0.5">{c.route?.name || 'Local Route'} • {c.phone}</Text>
                  </View>
                  <Text className="text-rose-500 text-xs font-black">₹{c.currentDue.toFixed(0)}</Text>
                </AppCard>
              ))
            )}

            <View className="bg-purple-500 rounded-[28px] p-4 mt-4 mb-4 shadow-[0_8px_24px_rgba(168,85,247,0.14)]">
              <Text className="text-purple-100 text-[9px] font-black uppercase tracking-[0.22em]">Supplier payables</Text>
              <Text className="text-white text-2xl font-black mt-1">₹{data.totalSupplierDue.toFixed(0)}</Text>
              <Text className="text-purple-100/80 text-[10px] mt-1">Money due to suppliers from procurement.</Text>
            </View>

            <SectionTitle title="Wholesale Suppliers" subtitle="Supplier balances requiring settlement" />
            {data.suppliers.length === 0 ? (
              <AppCard className="items-center justify-center p-6 bg-white"><Text className="text-emerald-600 text-[10px] font-bold uppercase">No supplier debts!</Text></AppCard>
            ) : (
              data.suppliers.map((s: any, idx: number) => (
                <AppCard key={s._id || idx} className="p-3 flex-row justify-between items-center bg-white shadow-[0_1px_4px_rgba(0,0,0,0.01)] mb-2.5">
                  <View>
                    <Text className="text-slate-900 text-xs font-black">{s.name}</Text>
                    <Text className="text-slate-400 text-[8px] font-bold uppercase mt-0.5">{s.phone}</Text>
                  </View>
                  <Text className="text-purple-600 text-xs font-black">₹{s.totalPending.toFixed(0)}</Text>
                </AppCard>
              ))
            )}
          </View>
        );
      }
      case 'stock': {
        // 4. STOCK STATUS REPORT VIEW
        const data = !isCloudError && stockQuery.data ? stockQuery.data : {
          currentStockList: products.map(p => ({ _id: p.id, name: p.name, sku: p.code, currentStock: p.stock, lowStockThreshold: p.min_stock, unit: p.unit || 'pcs' })),
          lowStockItems: products.filter(p => p.stock <= p.min_stock).map(p => ({ _id: p.id, name: p.name, sku: p.code, currentStock: p.stock, unit: p.unit || 'pcs' })),
          lowStockCount: products.filter(p => p.stock <= p.min_stock).length,
          totalProducts: products.length,
          totalStockQuantity: products.reduce((sum, p) => sum + p.stock, 0)
        };

        return (
          <View className="px-4">
            {modeBadge}
            <View className="bg-slate-900 rounded-[28px] p-4 mb-4 shadow-[0_8px_24px_rgba(15,23,42,0.18)]">
              <Text className="text-slate-400 text-[9px] font-bold uppercase tracking-[0.22em]">Stock snapshot</Text>
              <View className="flex-row gap-2 mt-4">
                <ReportMetric label="Total SKUs" value={`${data.totalProducts}`} tone="slate" helper="Tracked items" />
                <ReportMetric label="Total stock" value={data.totalStockQuantity.toFixed(0)} tone="emerald" helper="Units in hand" />
                <ReportMetric label="Low threshold" value={`${data.lowStockCount}`} tone="amber" helper="Needs restock" />
              </View>
            </View>

            {/* Low Stock Warners */}
            {data.lowStockItems.length > 0 && (
              <View className="mb-4">
                <SectionTitle title="Critical Stock Warnings" subtitle="Items below threshold" />
                {data.lowStockItems.map((item: any, idx: number) => (
                  <View key={item._id || idx} className="flex-row justify-between items-center bg-amber-50/50 border border-amber-100 p-3 rounded-2xl mb-2">
                    <Text className="text-slate-900 text-xs font-bold">{item.name}</Text>
                    <Text className="text-amber-600 text-xs font-black">{item.currentStock} {item.unit} left</Text>
                  </View>
                ))}
              </View>
            )}

            <SectionTitle title="Full Stock Ledger" subtitle="Current inventory levels by SKU" />
            {data.currentStockList.map((item: any, idx: number) => {
              const isLow = item.currentStock <= item.lowStockThreshold;
              return (
                <AppCard key={item._id || idx} className="p-3 flex-row justify-between items-center bg-white shadow-[0_1px_4px_rgba(0,0,0,0.01)] mb-2.5">
                  <View>
                    <Text className="text-slate-900 text-xs font-black">{item.name}</Text>
                    <Text className="text-slate-400 text-[8px] font-bold uppercase mt-0.5">SKU: {item.sku}</Text>
                  </View>
                  <Text className={`text-xs font-black ${isLow ? 'text-amber-600' : 'text-slate-800'}`}>
                    {item.currentStock} {item.unit}
                  </Text>
                </AppCard>
              );
            })}
          </View>
        );
      }
      case 'expenses': {
        // 5. EXPENSE REPORT VIEW
        const data = !isCloudError && expensesQuery.data ? expensesQuery.data : {
          totalExpenses: getPeriodFilteredExpenses().reduce((sum, e) => sum + e.amount, 0),
          categoryTotals: Object.entries(
            getPeriodFilteredExpenses().reduce((acc, e) => {
              acc[e.category] = (acc[e.category] || 0) + e.amount;
              return acc;
            }, {} as Record<string, number>)
          ).map(([category, amount]) => ({ category, amount })),
          recentExpenses: getPeriodFilteredExpenses().map(e => ({
            _id: e.id,
            title: e.category,
            category: e.category.toLowerCase().includes('fuel') ? 'fuel' : 'miscellaneous',
            amount: e.amount,
            date: e.expense_date,
            notes: e.remarks
          }))
        };

        return (
          <View className="px-4">
            {modeBadge}
            <View className="bg-rose-500 rounded-[28px] p-4 mb-4 shadow-[0_8px_24px_rgba(239,68,68,0.14)]">
              <Text className="text-rose-100 text-[9px] font-black uppercase tracking-[0.22em]">Expense snapshot</Text>
              <Text className="text-white text-2xl font-black mt-1">₹{data.totalExpenses.toFixed(0)}</Text>
              <Text className="text-rose-100/80 text-[10px] mt-1">Running overhead cost for the selected period.</Text>
            </View>

            {/* Category breakdown */}
            <SectionTitle title="Category Breakdowns" subtitle="Grouped by expense type" />
            {data.categoryTotals.length === 0 ? (
              <AppCard className="items-center justify-center p-6 bg-white"><Text className="text-slate-400 text-[10px] font-bold uppercase">No expenses</Text></AppCard>
            ) : (
              data.categoryTotals.map((c: any, idx: number) => (
                <View key={idx} className="bg-white border border-slate-100 rounded-2xl p-3.5 mb-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.01)] flex-row justify-between items-center">
                  <Text className="text-slate-900 text-xs font-black capitalize">{c.category}</Text>
                  <Text className="text-rose-500 text-xs font-black">₹{c.amount.toFixed(0)}</Text>
                </View>
              ))
            )}

            {/* Expense logs */}
            <SectionTitle title="Expenditure Ledger Logs" subtitle="Latest logged expenses in the period" />
            {data.recentExpenses.length === 0 ? (
              <AppCard className="items-center justify-center p-6 bg-white">
                <Text className="text-slate-400 text-[10px] font-bold uppercase">No expense logs</Text>
              </AppCard>
            ) : (
              data.recentExpenses.map((item: any, idx: number) => {
                const titleText = String(item.title || item.notes || 'Untitled expense');
                const noteText = item.notes ? String(item.notes) : '';
                const showNote = noteText.length > 0 && titleText !== noteText;
                const amountValue = Number(item.amount || 0);
                const dateValue = item.date ? new Date(item.date) : null;
                const dateLabel = dateValue && !Number.isNaN(dateValue.getTime())
                  ? dateValue.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                  : 'Unknown date';

                return (
                  <AppCard key={item._id || idx} className="p-3 flex-row justify-between items-center bg-white shadow-[0_1px_4px_rgba(0,0,0,0.01)] mb-2.5">
                    <View className="flex-1 mr-2">
                      <Text className="text-slate-900 text-xs font-black leading-tight">{titleText}</Text>
                      {showNote ? (
                        <Text className="text-slate-400 text-[9px] font-semibold mt-0.5" numberOfLines={1}>{noteText}</Text>
                      ) : null}
                      <Text className="text-slate-400 text-[8px] font-bold uppercase mt-1 tracking-wider">{dateLabel}</Text>
                    </View>
                    <Text className="text-rose-500 text-xs font-black">-₹{amountValue.toFixed(0)}</Text>
                  </AppCard>
                );
              })
            )}
          </View>
        );
      }
      case 'profit': {
        // 6. PROFIT ESTIMATE VIEW
        const data = !isCloudError && profitQuery.data ? profitQuery.data : {
          sales: getPeriodFilteredBills().reduce((sum, b) => sum + b.total_amount, 0),
          purchases: getPeriodFilteredPurchases().reduce((sum, p) => sum + p.total_amount, 0),
          expenses: getPeriodFilteredExpenses().reduce((sum, e) => sum + e.amount, 0),
          estimatedProfit:
            getPeriodFilteredBills().reduce((sum, b) => sum + b.total_amount, 0) -
            getPeriodFilteredPurchases().reduce((sum, p) => sum + p.total_amount, 0) -
            getPeriodFilteredExpenses().reduce((sum, e) => sum + e.amount, 0)
        };

        const isPositive = data.estimatedProfit >= 0;

        return (
          <View className="px-4">
            {modeBadge}
            <View className={`rounded-[28px] p-4 mb-4 border shadow-sm ${
              isPositive ? 'bg-emerald-500 border-emerald-400 shadow-[0_4px_14px_rgba(16,185,129,0.15)]' : 'bg-rose-500 border-rose-400 shadow-[0_4px_14px_rgba(239,68,68,0.15)]'
            }`}>
              <Text className="text-white/80 text-[9px] font-bold uppercase tracking-[0.22em]">Net operational profit estimate</Text>
              <Text className="text-white text-3xl font-black mt-2">
                {isPositive ? '₹' : '-₹'}{Math.abs(data.estimatedProfit).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </Text>
              <Text className="text-white/70 text-[10px] mt-2 font-medium leading-relaxed">
                Simple Accounting Formula: Total Billing Sales (₹{data.sales.toFixed(0)}) - Procurement Purchases (₹{data.purchases.toFixed(0)}) - On-Road Costs (₹{data.expenses.toFixed(0)}).
              </Text>
            </View>

            {/* Calculations Breakdown */}
            <SectionTitle title="Calculation Ledger" subtitle="How the estimate is built" />

            <View className="bg-white border border-slate-100 rounded-[28px] p-4 shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
              {/* Row 1: Sales */}
              <View className="flex-row justify-between items-center py-2.5 border-b border-slate-50">
                <View className="flex-row items-center">
                  <MaterialCommunityIcons name="arrow-down-bold-circle" size={16} color="#10B981" className="mr-2" />
                  <Text className="text-slate-700 text-xs font-bold">Billing Sales Inflow</Text>
                </View>
                <Text className="text-slate-800 text-xs font-black">+₹{data.sales.toFixed(0)}</Text>
              </View>

              {/* Row 2: Purchases */}
              <View className="flex-row justify-between items-center py-2.5 border-b border-slate-50">
                <View className="flex-row items-center">
                  <MaterialCommunityIcons name="arrow-up-bold-circle" size={16} color="#EF4444" className="mr-2" />
                  <Text className="text-slate-700 text-xs font-bold">Procurement Purchases Out</Text>
                </View>
                <Text className="text-slate-800 text-xs font-black">-₹{data.purchases.toFixed(0)}</Text>
              </View>

              {/* Row 3: Expenses */}
              <View className="flex-row justify-between items-center py-2.5">
                <View className="flex-row items-center">
                  <MaterialCommunityIcons name="card-minus" size={16} color="#EF4444" className="mr-2" />
                  <Text className="text-slate-700 text-xs font-bold">On-Road Delivery Costs</Text>
                </View>
                <Text className="text-slate-800 text-xs font-black">-₹{data.expenses.toFixed(0)}</Text>
              </View>
            </View>
          </View>
        );
      }
      default:
        return null;
    }
  };

  return (
    <View className="flex-1 bg-[#F8FAFC]">
      <AppHeader
        title="Business Summary"
        subtitle="Operations & Finance Console"
        showBack={true}
      />

      <View className="px-4 pt-3 pb-1">
        <View className="bg-slate-900 rounded-[28px] p-4 shadow-[0_8px_24px_rgba(15,23,42,0.18)]">
          <Text className="text-slate-400 text-[9px] font-black uppercase tracking-[0.24em]">Reports dashboard</Text>
          <Text className="text-white text-xl font-black mt-1">Mobile-friendly business overview</Text>
          <Text className="text-slate-300 text-[10px] mt-1.5 leading-relaxed">
            Switch between sales, collections, dues, stock, expenses, and profit using compact tabs optimized for small screens.
          </Text>
        </View>
      </View>

      {/* Tabs list at the top */}
      {renderSubTabs()}

      {/* Date filter row */}
      {renderDateFilters()}

      {/* Main scrolling viewport */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isCloudLoading} onRefresh={handleRefresh} colors={['#F97316']} />
        }
      >
        {renderActiveReport()}
        
        {/* Extra spacer */}
        <View className="h-10" />
      </ScrollView>
    </View>
  );
}
