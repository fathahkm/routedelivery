import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import AppHeader from '../../components/AppHeader';
import EmptyState from '../../components/EmptyState';
import ExpenseFormScreen from '../../components/ExpenseFormScreen';
import LoadingSpinner from '../../components/LoadingSpinner';
import { expenseApi } from '../../services/api/expenseApi';

export default function EditExpenseScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const expenseId = params.id;

  const { data: expenses, isLoading } = useQuery({
    queryKey: ['expensesList'],
    queryFn: expenseApi.list,
  });

  const expense = useMemo(() => {
    return (expenses ?? []).find((item: any) => item._id === expenseId || item.id === expenseId);
  }, [expenses, expenseId]);

  if (isLoading) {
    return <LoadingSpinner message="Loading expense..." />;
  }

  if (!expense) {
    return (
      <View className="flex-1 bg-[#F8FAFC]">
        <AppHeader title="Edit Expense" subtitle="Expense not found" showBack={true} />
        <EmptyState
          icon="file-document-alert-outline"
          title="Expense not found"
          description="The selected expense could not be loaded."
          actionTitle="Go Back"
          onActionPress={() => router.back()}
        />
      </View>
    );
  }

  return <ExpenseFormScreen mode="edit" expense={expense} />;
}
