import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import AppCard from '../../components/AppCard';
import AppHeader from '../../components/AppHeader';
import EmptyState from '../../components/EmptyState';
import { expenseApi } from '../../services/api/expenseApi';

const CATEGORIES = [
  { value: 'fuel', label: 'Fuel & Oil' },
  { value: 'salary', label: 'Salary / Wages' },
  { value: 'transport', label: 'Transport / Toll' },
  { value: 'maintenance', label: 'Vehicle Repairs' },
  { value: 'miscellaneous', label: 'Miscellaneous' },
];

export default function ExpensesScreen() {
  const router = useRouter();
  const [periodFilter, setPeriodFilter] = useState<'all' | 'month' | '7days' | 'today'>('month');
  const [categoryFilter, setCategoryFilter] = useState<'all' | string>('all');
  const [categoryFilterOpen, setCategoryFilterOpen] = useState(false);

  const { data: cloudExpenses, isLoading, refetch } = useQuery({
    queryKey: ['expensesList'],
    queryFn: expenseApi.list,
  });

  const sortedExpenses = useMemo(() => {
    return (cloudExpenses ?? []).slice().sort((a: any, b: any) => {
      const da = new Date(a.date || a.expense_date || a.createdAt || 0).getTime();
      const db = new Date(b.date || b.expense_date || b.createdAt || 0).getTime();
      return db - da;
    });
  }, [cloudExpenses]);

  const filteredExpenses = useMemo(() => {
    const now = new Date();

    return sortedExpenses.filter((e: any) => {
      const d = new Date(e.createdAt || e.date || e.expense_date || 0);

      if (periodFilter === 'today') {
        if (d.toDateString() !== now.toDateString()) return false;
      } else if (periodFilter === '7days') {
        const diff = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
        if (diff > 7) return false;
      } else if (periodFilter === 'month') {
        if (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) return false;
      }

      if (categoryFilter !== 'all' && (e.category || '').toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }

      return true;
    });
  }, [sortedExpenses, periodFilter, categoryFilter]);

  const totalExpenseAmount = filteredExpenses.reduce((acc: number, cur: any) => acc + (cur.amount || 0), 0) || 0;

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'fuel': return '#F97316';
      case 'salary': return '#10B981';
      case 'transport': return '#3B82F6';
      case 'maintenance': return '#EF4444';
      default: return '#8B5CF6';
    }
  };

  const getCategoryIcon = (cat: string): keyof typeof MaterialCommunityIcons.glyphMap => {
    switch (cat) {
      case 'fuel': return 'gas-station';
      case 'salary': return 'account-cash';
      case 'transport': return 'bridge';
      case 'maintenance': return 'wrench';
      default: return 'card-bulleted';
    }
  };

  return (
    <View className="flex-1 bg-[#F8FAFC]">
      <AppHeader
        title="Delivery Expenses"
        subtitle="Operational Outlay Ledger"
        showBack={true}
        rightAction={
          <TouchableOpacity
            onPress={() => router.push('/expenses/add')}
            className="flex-row items-center bg-rose-50 border border-rose-100 px-3 py-1.5 rounded-lg shadow-sm"
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="plus" size={16} color="#EF4444" className="mr-1" />
            <Text className="text-rose-500 text-[10px] font-black uppercase tracking-wider">Log Expense</Text>
          </TouchableOpacity>
        }
      />

      <View className="flex-1 p-4">
        <View className="mb-3">
          <View className="mb-3">
            <FlatList
              data={[
                { key: 'all', label: 'All' },
                { key: 'month', label: 'This Month' },
                { key: '7days', label: 'Last 7 days' },
                { key: 'today', label: 'Today' },
              ]}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.key}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => setPeriodFilter(item.key as any)}
                  className={`mr-2 px-3 py-2 rounded-xl border ${periodFilter === item.key ? 'bg-rose-500 border-rose-600' : 'bg-white border-slate-200'}`}
                  activeOpacity={0.8}
                >
                  <Text className={`${periodFilter === item.key ? 'text-white' : 'text-slate-600'} text-[11px] font-bold`}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>

          <TouchableOpacity
            onPress={() => setCategoryFilterOpen((open) => !open)}
            activeOpacity={0.8}
            className="flex-row items-center justify-between bg-white border border-slate-200 rounded-xl px-3 py-3"
          >
            <View>
              <Text className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Category Filter</Text>
              <Text className="text-slate-800 text-xs font-extrabold mt-0.5">
                {categoryFilter === 'all'
                  ? 'All Categories'
                  : CATEGORIES.find((c) => c.value === categoryFilter)?.label || 'Select Category'}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-down" size={18} color="#64748B" />
          </TouchableOpacity>

          {categoryFilterOpen ? (
            <View className="mt-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <TouchableOpacity
                onPress={() => {
                  setCategoryFilter('all');
                  setCategoryFilterOpen(false);
                }}
                className={`px-3 py-3 border-b border-slate-100 flex-row items-center justify-between ${categoryFilter === 'all' ? 'bg-rose-50' : ''}`}
                activeOpacity={0.75}
              >
                <Text className={`text-xs font-bold ${categoryFilter === 'all' ? 'text-rose-600' : 'text-slate-800'}`}>
                  All Categories
                </Text>
                {categoryFilter === 'all' ? <MaterialCommunityIcons name="check" size={16} color="#E11D48" /> : null}
              </TouchableOpacity>
              {CATEGORIES.map((item) => (
                <TouchableOpacity
                  key={item.value}
                  onPress={() => {
                    setCategoryFilter(item.value);
                    setCategoryFilterOpen(false);
                  }}
                  className={`px-3 py-3 border-b border-slate-100 flex-row items-center justify-between ${categoryFilter === item.value ? 'bg-rose-50' : ''}`}
                  activeOpacity={0.75}
                >
                  <Text className={`text-xs font-bold ${categoryFilter === item.value ? 'text-rose-600' : 'text-slate-800'}`}>
                    {item.label}
                  </Text>
                  {categoryFilter === item.value ? <MaterialCommunityIcons name="check" size={16} color="#E11D48" /> : null}
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </View>

        <AppCard className="flex-row items-center justify-between p-3 mb-4">
          <View className="flex-row items-center">
            <View className="w-12 h-12 rounded-xl mr-3 flex items-center justify-center" style={{ backgroundColor: '#FEE2E2' }}>
              <MaterialCommunityIcons name="chart-bar" size={20} color="#EF4444" />
            </View>
            <View>
              <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Gross Expenditure</Text>
              <Text className="text-slate-900 text-xl font-black mt-1">₹{totalExpenseAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</Text>
              <Text className="text-slate-400 text-[10px] mt-0.5">{filteredExpenses.length} entries</Text>
            </View>
          </View>
          <View className="items-end">
            <Text className="text-[10px] text-slate-500">Period</Text>
            <Text className="text-slate-800 font-black text-sm mt-1">
              {periodFilter === 'all' ? 'All time' : periodFilter === 'month' ? 'This month' : periodFilter === '7days' ? 'Last 7 days' : 'Today'}
            </Text>
          </View>
        </AppCard>

        <FlatList
          data={filteredExpenses}
          keyExtractor={(item) => item._id || item.id || Math.random().toString()}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} colors={['#EF4444']} />}
          ListEmptyComponent={
            <EmptyState
              icon="card-bulleted-off"
              title="No Expenses Logged"
              description={periodFilter === 'all' ? 'No expenses recorded yet.' : 'No expenses match the selected filters.'}
              actionTitle="Log Cost Center Entry"
              onActionPress={() => router.push('/expenses/add')}
            />
          }
          renderItem={({ item }) => {
            const catColor = getCategoryColor(item.category);
            const catIcon = getCategoryIcon(item.category);
            const displayDate = item.date || item.expense_date || item.createdAt;
            const dateStr = displayDate
              ? new Date(displayDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
              : '';
            const expenseId = item._id || item.id;

            return (
              <AppCard
                onPress={() => expenseId ? router.push(`/expenses/${expenseId}`) : undefined}
                className="py-3 flex-row justify-between items-center bg-white shadow-[0_1px_4px_rgba(0,0,0,0.01)]"
              >
                <View className="flex-row items-center flex-1 mr-3">
                  <View
                    className="w-10 h-10 rounded-2xl justify-center items-center mr-3 shadow-sm"
                    style={{ backgroundColor: `${catColor}12` }}
                  >
                    <MaterialCommunityIcons name={catIcon} size={20} color={catColor} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-slate-800 text-xs font-black leading-tight" numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text className="text-slate-400 text-[9px] font-semibold mt-0.5" numberOfLines={1}>
                      {CATEGORIES.find((c) => c.value === item.category)?.label || 'Miscellaneous'}
                      {item.notes ? ` • ${item.notes}` : ''}
                    </Text>
                    <Text className="text-slate-400 text-[8px] font-bold mt-1 uppercase tracking-wider">
                      {dateStr}
                    </Text>
                  </View>
                </View>

                <View className="items-end">
                  <Text className="text-rose-500 text-xs font-black">-₹{item.amount.toFixed(0)}</Text>
                  <MaterialCommunityIcons name="pencil-outline" size={10} color="#94A3B8" className="mt-1" />
                </View>
              </AppCard>
            );
          }}
        />
      </View>
    </View>
  );
}
