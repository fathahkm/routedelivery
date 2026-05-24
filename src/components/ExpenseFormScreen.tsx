import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Calendar } from 'react-native-calendars/src/index.js';
import { Expense, expenseApi } from '../services/api/expenseApi';
import { useDataStore } from '../store/dataStore';
import AppButton from './AppButton';
import AppCard from './AppCard';
import AppHeader from './AppHeader';
import AppInput from './AppInput';

const CATEGORIES = [
  { value: 'fuel', label: 'Fuel & Oil' },
  { value: 'salary', label: 'Salary / Wages' },
  { value: 'transport', label: 'Transport / Toll' },
  { value: 'maintenance', label: 'Vehicle Repairs' },
  { value: 'miscellaneous', label: 'Miscellaneous' },
];

type ExpenseFormMode = 'create' | 'edit';

type ExpenseFormScreenProps = {
  mode: ExpenseFormMode;
  expense?: Expense | null;
};

function normalizeDate(value?: string) {
  if (!value) return new Date();
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) {
    return new Date();
  }

  const parsed = new Date(year, month - 1, day);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function formatLocalDate(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function ExpenseFormScreen({ mode, expense }: ExpenseFormScreenProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addExpense: localAddExpense } = useDataStore();
  const isEdit = mode === 'edit';

  const [title, setTitle] = useState(expense?.title ?? '');
  const [category, setCategory] = useState(expense?.category ?? 'fuel');
  const [amount, setAmount] = useState(expense ? String(expense.amount ?? '') : '');
  const [notes, setNotes] = useState(expense?.notes ?? '');
  const [date, setDate] = useState(
    expense?.date ? formatLocalDate(new Date(expense.date)) : formatLocalDate(new Date())
  );
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const createMutation = useMutation({
    mutationFn: expenseApi.create,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['expensesList'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Expense> }) => expenseApi.update(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['expensesList'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
    },
  });

  const selectedCategoryLabel = useMemo(() => {
    return CATEGORIES.find((item) => item.value === category)?.label ?? 'Select Category';
  }, [category]);

  const formattedDate = useMemo(() => {
    return normalizeDate(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }, [date]);

  const handleSubmit = async () => {
    const parsedAmount = parseFloat(amount) || 0;

    if (!title.trim()) {
      Alert.alert('Validation Error', 'Please enter an expense title.');
      return;
    }

    if (parsedAmount <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid expense amount.');
      return;
    }

    const payload = {
      title: title.trim(),
      category,
      amount: parsedAmount,
      date,
      notes: notes.trim(),
    };

    try {
      if (isEdit) {
        const id = expense?._id || expense?.id || '';
        await updateMutation.mutateAsync({ id, payload });
        Alert.alert('Success', 'Expense updated successfully.');
      } else {
        await createMutation.mutateAsync(payload);

        try {
          const localId = `e_${Math.random().toString(36).substr(2, 9)}`;
          await localAddExpense({
            id: localId,
            category: CATEGORIES.find((item) => item.value === category)?.label || 'Miscellaneous',
            amount: parsedAmount,
            expense_date: date,
            remarks: `${title.trim()}${notes.trim() ? ` - ${notes.trim()}` : ''}`,
          });
        } catch (sqliteErr) {
          console.log('SQLite backup write skipped:', sqliteErr);
        }

        Alert.alert('Success', 'Expense logged successfully.');
      }

      router.back();
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to save expense.');
    }
  };

  return (
    <View className="flex-1 bg-[#F8FAFC]">
      <AppHeader
        title={isEdit ? 'Edit Expense' : 'Add Expense'}
        subtitle={isEdit ? 'Update expense details' : 'Log a new operational cost'}
        showBack={true}
      />

      <ScrollView className="flex-1 px-4 pt-4" showsVerticalScrollIndicator={false}>
        <AppCard className="p-4 mb-4">
          <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">
            Expense Details
          </Text>

          <AppInput
            label="Expense Title / Particulars"
            placeholder="e.g. Fuel refills for distribution van"
            value={title}
            onChangeText={setTitle}
          />

          <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1.5 ml-1 mt-1">
            Category
          </Text>
          <TouchableOpacity
            onPress={() => setCategoryOpen((open) => !open)}
            activeOpacity={0.8}
            className="flex-row items-center justify-between border border-slate-200 bg-white rounded-xl p-3.5 mb-3"
          >
            <View>
              <Text className="text-slate-800 text-xs font-semibold">{selectedCategoryLabel}</Text>
              <Text className="text-slate-400 text-[10px] font-semibold mt-0.5">Tap to change</Text>
            </View>
            <MaterialCommunityIcons name="chevron-down" size={16} color="#64748B" />
          </TouchableOpacity>

          {categoryOpen ? (
            <View className="mb-3 border border-slate-200 rounded-xl overflow-hidden bg-white">
              {CATEGORIES.map((item) => (
                <TouchableOpacity
                  key={item.value}
                  onPress={() => {
                    setCategory(item.value);
                    setCategoryOpen(false);
                  }}
                  className={`px-3 py-3 border-b border-slate-100 flex-row items-center justify-between ${category === item.value ? 'bg-rose-50' : ''}`}
                  activeOpacity={0.75}
                >
                  <Text className={`text-xs font-bold ${category === item.value ? 'text-rose-600' : 'text-slate-800'}`}>
                    {item.label}
                  </Text>
                  {category === item.value ? <MaterialCommunityIcons name="check" size={16} color="#E11D48" /> : null}
                </TouchableOpacity>
              ))}
            </View>
          ) : null}

          <AppInput
            label="Amount Expended (₹)"
            placeholder="e.g. 850"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />

          <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1.5 ml-1 mt-1">
            Date
          </Text>
          <TouchableOpacity
            onPress={() => setShowDatePicker(true)}
            activeOpacity={0.8}
            className="flex-row items-center justify-between border border-slate-200 bg-white rounded-xl p-3.5 mb-4"
          >
            <View>
              <Text className="text-slate-800 text-xs font-semibold">{formattedDate}</Text>
              <Text className="text-slate-400 text-[10px] font-semibold mt-0.5">Tap to open calendar</Text>
            </View>
            <MaterialCommunityIcons name="calendar-month" size={18} color="#64748B" />
          </TouchableOpacity>

          {showDatePicker ? (
            <Modal transparent animationType="fade" visible={showDatePicker} onRequestClose={() => setShowDatePicker(false)}>
              <View className="flex-1 bg-black/40 justify-center items-center px-4">
                <View className="w-full max-w-md bg-white rounded-[28px] p-4">
                  <View className="flex-row justify-between items-center mb-3">
                    <Text className="text-slate-800 text-sm font-black uppercase tracking-wider">Select Date</Text>
                    <TouchableOpacity onPress={() => setShowDatePicker(false)} className="p-1 bg-slate-100 rounded-full">
                      <MaterialCommunityIcons name="close" size={16} color="#64748B" />
                    </TouchableOpacity>
                  </View>
                  <Calendar
                    current={date}
                    onDayPress={(day) => {
                      setDate(day.dateString);
                    }}
                    markedDates={{
                      [date]: {
                        selected: true,
                        selectedColor: '#E11D48',
                        selectedTextColor: '#FFFFFF',
                      },
                    }}
                    theme={{
                      todayTextColor: '#E11D48',
                      arrowColor: '#E11D48',
                      monthTextColor: '#0F172A',
                      textMonthFontWeight: '800',
                      textDayFontWeight: '600',
                      textDayHeaderFontWeight: '700',
                    }}
                    enableSwipeMonths={true}
                  />
                  <View className="flex-row gap-3 mt-4">
                    <AppButton title="Done" onPress={() => setShowDatePicker(false)} className="flex-1" />
                  </View>
                </View>
              </View>
            </Modal>
          ) : null}

          <AppInput
            label="Supplementary Notes"
            placeholder="e.g. Station receipt #938481"
            value={notes}
            onChangeText={setNotes}
          />

          <View className="flex-row gap-3 mt-3">
            <AppButton
              title={isEdit ? 'Update Expense' : 'Save Expense'}
              onPress={handleSubmit}
              variant="primary"
              size="lg"
              className="flex-1 bg-rose-500 shadow-sm"
            />
          </View>
        </AppCard>
      </ScrollView>
    </View>
  );
}
