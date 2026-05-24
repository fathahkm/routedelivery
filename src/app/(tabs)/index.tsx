import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { reportApi } from '../../services/api/reportApi';
import { useDataStore } from '../../store/dataStore';
import AppHeader from '../../components/AppHeader';
import AppCard from '../../components/AppCard';
import SyncStatusHeader from '../../components/SyncStatusHeader';

export default function HomeScreen() {
  const router = useRouter();
  const [activeTrend, setActiveTrend] = useState<'sales' | 'collections'>('sales');

  // Zustand local store (for SQLite database sync and offline fallback)
  const { products, customers, bills, expenses, suppliers, fetchData } = useDataStore();

  // TanStack Query for cloud dashboard API
  const { data: dashboardData, isLoading, isError, refetch } = useQuery({
    queryKey: ['dashboardSummary'],
    queryFn: reportApi.getDashboard,
    staleTime: 30000, // 30 seconds
  });

  const onRefresh = async () => {
    await Promise.all([fetchData(), refetch()]);
  };

  // --- SQLite LOCAL OFFLINE FALLBACK LOGIC ---
  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Local Today Sales
  const localTodaySales = bills
    .filter((b) => b.bill_date === todayStr)
    .reduce((sum, b) => sum + b.total_amount, 0);

  // 2. Local Today Collections
  // SQLite bills where paid_amount > 0 and bill_date === today (acting as collections)
  const localTodayCollections = bills
    .filter((b) => b.bill_date === todayStr)
    .reduce((sum, b) => sum + b.paid_amount, 0);

  // 3. Local Pending Collections
  const localPendingCollections = customers.reduce((sum, c) => sum + c.due_amount, 0);

  // 4. Local Supplier Pending
  const localSupplierPending = suppliers.reduce((sum, s) => sum + (s.due_amount || 0), 0);

  // 5. Local Low Stock Count
  const localLowStockCount = products.filter((p) => p.stock <= p.min_stock).length;

  // 6. Local Expense Summary (Today / Month)
  const localTodayExpenses = expenses
    .filter((e) => e.expense_date === todayStr)
    .reduce((sum, e) => sum + e.amount, 0);
  const localMonthlyExpenses = expenses
    .filter((e) => e.expense_date?.startsWith(todayStr.substring(0, 7)))
    .reduce((sum, e) => sum + e.amount, 0);

  // 7. Local Weekly Trends (Placeholder for chart if offline)
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const localSalesTrend = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const amount = bills
      .filter((b) => b.bill_date === dateStr)
      .reduce((sum, b) => sum + b.total_amount, 0);
    return {
      date: dateStr,
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      amount,
    };
  });

  const localCollectionsTrend = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const amount = bills
      .filter((b) => b.bill_date === dateStr)
      .reduce((sum, b) => sum + b.paid_amount, 0);
    return {
      date: dateStr,
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      amount,
    };
  });

  // 8. Local Recent Transactions
  const localRecentTransactions = [
    ...bills.slice(0, 5).map((b) => ({
      id: b.id,
      type: 'sale' as const,
      title: `Bill #${b.id.substring(0, 6).toUpperCase()}`,
      customerName: b.customer_name || 'Walk-in Customer',
      amount: b.total_amount,
      date: b.bill_date,
    })),
    ...expenses.slice(0, 3).map((e) => ({
      id: e.id,
      type: 'collection' as const, // Rendered as secondary payment out/in
      title: `Cost - ${e.category}`,
      customerName: e.remarks || 'Operational expense',
      amount: e.amount,
      date: e.expense_date,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 6);

  // --- CHOOSE DATA SOURCE ---
  const isUsingCloud = !isError && dashboardData;
  const metrics = {
    todaySales: isUsingCloud ? dashboardData.todaySales : localTodaySales,
    todayCollections: isUsingCloud ? dashboardData.todayCollections : localTodayCollections,
    pendingCollections: isUsingCloud ? dashboardData.pendingCollections : localPendingCollections,
    supplierPending: isUsingCloud ? dashboardData.supplierPending : localSupplierPending,
    lowStockCount: isUsingCloud ? dashboardData.lowStockCount : localLowStockCount,
    expenseToday: isUsingCloud ? dashboardData.expenses.today : localTodayExpenses,
    expenseMonthly: isUsingCloud ? dashboardData.expenses.monthly : localMonthlyExpenses,
    weeklySales: isUsingCloud ? dashboardData.weeklySales : localSalesTrend,
    weeklyCollections: isUsingCloud ? dashboardData.weeklyCollections : localCollectionsTrend,
    recentTransactions: isUsingCloud ? dashboardData.recentTransactions : localRecentTransactions,
  };

  // Chart Rendering calculations
  const activeTrendData = activeTrend === 'sales' ? metrics.weeklySales : metrics.weeklyCollections;
  const maxTrendAmount = Math.max(...activeTrendData.map((t) => t.amount), 1);

  return (
    <View className="flex-1 bg-[#F8FAFC]">
      <AppHeader
        title="Delivery Billing"
        subtitle={isUsingCloud ? "Connected to ERP Cloud" : "Local SQLite Database"}
        rightAction={
          <TouchableOpacity
            onPress={() => router.push('/settings')}
            className="p-2 bg-white border border-slate-100 rounded-full shadow-sm"
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="cog" size={18} color="#475569" />
          </TouchableOpacity>
        }
      />
      <SyncStatusHeader />

      <ScrollView
        className="flex-1 px-4 pt-3"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={onRefresh} colors={['#F97316']} />
        }
      >
        {/* Real-time Business Metrics Grid */}
        <View className="flex-row flex-wrap justify-between mb-1.5">
          {/* Card 1: Today's Sales */}
          <View className="w-[48%] bg-white border border-slate-100 p-3.5 rounded-2xl mb-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
            <View className="w-7 h-7 bg-orange-50 rounded-lg justify-center items-center mb-2">
              <MaterialCommunityIcons name="currency-inr" size={16} color="#F97316" />
            </View>
            <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-wide">Today's Sales</Text>
            <Text className="text-slate-800 text-base font-black mt-0.5">
              ₹{metrics.todaySales.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </Text>
          </View>

          {/* Card 2: Today's Collections */}
          <View className="w-[48%] bg-white border border-slate-100 p-3.5 rounded-2xl mb-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
            <View className="w-7 h-7 bg-emerald-50 rounded-lg justify-center items-center mb-2">
              <MaterialCommunityIcons name="cash-check" size={16} color="#10B981" />
            </View>
            <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-wide">Today's Collects</Text>
            <Text className="text-slate-800 text-base font-black mt-0.5">
              ₹{metrics.todayCollections.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </Text>
          </View>

          {/* Card 3: Pending Collections */}
          <View className="w-[48%] bg-white border border-slate-100 p-3.5 rounded-2xl mb-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
            <View className="w-7 h-7 bg-indigo-50 rounded-lg justify-center items-center mb-2">
              <MaterialCommunityIcons name="wallet-outline" size={16} color="#6366F1" />
            </View>
            <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-wide">Pending Customer</Text>
            <Text className="text-rose-500 text-base font-black mt-0.5">
              ₹{metrics.pendingCollections.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </Text>
          </View>

          {/* Card 4: Supplier Pending */}
          <View className="w-[48%] bg-white border border-slate-100 p-3.5 rounded-2xl mb-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
            <View className="w-7 h-7 bg-purple-50 rounded-lg justify-center items-center mb-2">
              <MaterialCommunityIcons name="truck-trailer" size={16} color="#A855F7" />
            </View>
            <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-wide">Supplier Dues</Text>
            <Text className="text-slate-800 text-base font-black mt-0.5">
              ₹{metrics.supplierPending.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </Text>
          </View>
        </View>

        {/* Low Stock and Expense summary double widget */}
        <View className="flex-row justify-between mb-4">
          {/* Low Stock Widget */}
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/products')}
            activeOpacity={0.8}
            className={`w-[48%] flex-row items-center border p-3 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.02)] ${
              metrics.lowStockCount > 0 ? 'bg-amber-50/40 border-amber-100' : 'bg-white border-slate-100'
            }`}
          >
            <View className={`w-8 h-8 rounded-full justify-center items-center mr-2.5 ${
              metrics.lowStockCount > 0 ? 'bg-amber-100' : 'bg-slate-50'
            }`}>
              <MaterialCommunityIcons
                name={metrics.lowStockCount > 0 ? 'alert' : 'cube-outline'}
                size={16}
                color={metrics.lowStockCount > 0 ? '#D97706' : '#64748B'}
              />
            </View>
            <View className="flex-1">
              <Text className="text-slate-400 text-[9px] font-black uppercase tracking-wide leading-tight">Low Stock Alert</Text>
              <Text className={`text-sm font-black mt-0.5 ${metrics.lowStockCount > 0 ? 'text-amber-600' : 'text-slate-700'}`}>
                {metrics.lowStockCount} items
              </Text>
            </View>
          </TouchableOpacity>

          {/* Expense Today Widget */}
          <TouchableOpacity
            onPress={() => router.push('/expenses')}
            activeOpacity={0.8}
            className="w-[48%] flex-row items-center bg-white border border-slate-100 p-3 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
          >
            <View className="w-8 h-8 bg-rose-50 rounded-full justify-center items-center mr-2.5">
              <MaterialCommunityIcons name="card-minus" size={16} color="#EF4444" />
            </View>
            <View className="flex-1">
              <Text className="text-slate-400 text-[9px] font-black uppercase tracking-wide leading-tight">Daily Expense</Text>
              <Text className="text-rose-500 text-sm font-black mt-0.5">
                ₹{metrics.expenseToday.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Weekly Trend Spark Charts */}
        <View className="bg-white border border-slate-100 rounded-3xl p-4 mb-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
          <View className="flex-row justify-between items-center mb-4 pb-2.5 border-b border-slate-50">
            <Text className="text-slate-800 text-xs font-black uppercase tracking-wider">Weekly Operations Trend</Text>
            <View className="flex-row bg-slate-50 p-1 rounded-xl">
              <TouchableOpacity
                onPress={() => setActiveTrend('sales')}
                className={`px-3 py-1 rounded-lg ${activeTrend === 'sales' ? 'bg-white shadow-[0_1px_3px_rgba(0,0,0,0.05)]' : ''}`}
                activeOpacity={0.7}
              >
                <Text className={`text-[9px] font-extrabold ${activeTrend === 'sales' ? 'text-slate-800' : 'text-slate-400'}`}>Sales</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActiveTrend('collections')}
                className={`px-3 py-1 rounded-lg ${activeTrend === 'collections' ? 'bg-white shadow-[0_1px_3px_rgba(0,0,0,0.05)]' : ''}`}
                activeOpacity={0.7}
              >
                <Text className={`text-[9px] font-extrabold ${activeTrend === 'collections' ? 'text-slate-800' : 'text-slate-400'}`}>Collects</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Micro chart view */}
          <View className="flex-row justify-between items-end h-28 pt-4 pb-1">
            {activeTrendData.map((t, idx) => {
              const heightPercent = (t.amount / maxTrendAmount) * 80 + 10; // minimum height 10%
              return (
                <View key={idx} className="items-center flex-1">
                  <View className="w-full items-center justify-end h-full">
                    {/* Tooltip on top of bar */}
                    {t.amount > 0 && (
                      <Text className="text-slate-700 text-[8px] font-black mb-1">
                        ₹{(t.amount / 1000).toFixed(0)}k
                      </Text>
                    )}
                    <View
                      className={`w-3.5 rounded-full ${activeTrend === 'sales' ? 'bg-orange-500' : 'bg-emerald-500'}`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </View>
                  <Text className="text-slate-400 text-[8px] font-bold mt-2 uppercase tracking-wide">{t.day}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Quick Touch Actions */}
        <Text className="text-slate-500 text-xs font-black tracking-wider uppercase mb-2.5 ml-1">
          Quick Workflows
        </Text>
        <View className="flex-row justify-between mb-5 bg-white border border-slate-100 p-4 rounded-3xl shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
          {/* Action 1: Create Bill */}
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/billing')}
            className="items-center w-[22%]"
            activeOpacity={0.7}
          >
            <View className="w-10 h-10 bg-orange-50 border border-orange-100/50 rounded-2xl justify-center items-center mb-2 shadow-sm">
              <MaterialCommunityIcons name="plus-box" size={20} color="#F97316" />
            </View>
            <Text className="text-slate-700 text-[10px] font-black text-center leading-tight">Create Bill</Text>
          </TouchableOpacity>

          {/* Action 2: Collect Payment */}
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/customers')}
            className="items-center w-[22%]"
            activeOpacity={0.7}
          >
            <View className="w-10 h-10 bg-emerald-50 border border-emerald-100/50 rounded-2xl justify-center items-center mb-2 shadow-sm">
              <MaterialCommunityIcons name="cash-register" size={20} color="#10B981" />
            </View>
            <Text className="text-slate-700 text-[10px] font-black text-center leading-tight">Collect Payment</Text>
          </TouchableOpacity>

          {/* Action 3: Add Purchase */}
          <TouchableOpacity
            onPress={() => router.push('/purchases')}
            className="items-center w-[22%]"
            activeOpacity={0.7}
          >
            <View className="w-10 h-10 bg-purple-50 border border-purple-100/50 rounded-2xl justify-center items-center mb-2 shadow-sm">
              <MaterialCommunityIcons name="truck-delivery" size={20} color="#A855F7" />
            </View>
            <Text className="text-slate-700 text-[10px] font-black text-center leading-tight">Add Purchase</Text>
          </TouchableOpacity>

          {/* Action 4: Add Expense */}
          <TouchableOpacity
            onPress={() => router.push('/expenses')}
            className="items-center w-[22%]"
            activeOpacity={0.7}
          >
            <View className="w-10 h-10 bg-rose-50 border border-rose-100/50 rounded-2xl justify-center items-center mb-2 shadow-sm">
              <MaterialCommunityIcons name="card-minus" size={20} color="#EF4444" />
            </View>
            <Text className="text-slate-700 text-[10px] font-black text-center leading-tight">Add Expense</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Transactions List */}
        <View className="flex-row justify-between items-center mb-3">
          <Text className="text-slate-500 text-xs font-black tracking-wider uppercase ml-1">
            Recent Business Activity
          </Text>
          <TouchableOpacity onPress={() => router.push('/reports')} activeOpacity={0.7}>
            <Text className="text-primary text-xs font-extrabold mr-1">View Reports</Text>
          </TouchableOpacity>
        </View>

        {metrics.recentTransactions.length === 0 ? (
          <AppCard className="items-center justify-center p-8 bg-white border border-slate-100 rounded-3xl">
            <MaterialCommunityIcons name="receipt-text-outline" size={32} color="#94A3B8" />
            <Text className="text-slate-500 text-xs font-black mt-2 text-center">
              No transactions logged yet
            </Text>
          </AppCard>
        ) : (
          metrics.recentTransactions.map((tx, idx) => (
            <AppCard
              key={tx.id || idx}
              className="py-3 flex-row justify-between items-center bg-white shadow-[0_1px_4px_rgba(0,0,0,0.01)]"
            >
              <View className="flex-row items-center flex-1 mr-3">
                <View className={`w-8.5 h-8.5 rounded-xl justify-center items-center mr-3 ${
                  tx.type === 'sale' ? 'bg-orange-50' : 'bg-emerald-50'
                }`}>
                  <MaterialCommunityIcons
                    name={tx.type === 'sale' ? 'receipt' : 'cash-check'}
                    size={16}
                    color={tx.type === 'sale' ? '#F97316' : '#10B981'}
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-slate-800 text-xs font-black leading-tight" numberOfLines={1}>
                    {tx.customerName}
                  </Text>
                  <Text className="text-slate-400 text-[9px] font-semibold mt-0.5 leading-tight">
                    {tx.title} • {new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </Text>
                </View>
              </View>

              <View className="items-end">
                <Text className={`text-xs font-black ${tx.type === 'sale' ? 'text-slate-800' : 'text-emerald-600'}`}>
                  {tx.type === 'sale' ? '₹' : '+₹'}{tx.amount.toFixed(0)}
                </Text>
              </View>
            </AppCard>
          ))
        )}

        {/* Extra padding at the bottom */}
        <View className="h-10" />
      </ScrollView>
    </View>
  );
}
