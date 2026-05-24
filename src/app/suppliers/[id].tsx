import { MaterialCommunityIcons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import AmountRow from '../../components/AmountRow';
import AppButton from '../../components/AppButton';
import AppCard from '../../components/AppCard';
import AppHeader from '../../components/AppHeader';
import AppInput from '../../components/AppInput';
import LoadingSpinner from '../../components/LoadingSpinner';
import SectionHeader from '../../components/SectionHeader';
import { paymentApi } from '../../services/api/paymentApi';
import { supplierApi } from '../../services/api/supplierApi';
import { supplierPaymentSchema, SupplierPaymentValues } from '../../validators/paymentSchema';
import { SupplierFormValues, supplierSchema } from '../../validators/supplierSchema';

export default function SupplierDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const supplierId = params.id;
  const queryClient = useQueryClient();
  const [paymentModal, setPaymentModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'purchases' | 'payments'>('purchases');

  const { data, isLoading } = useQuery({
    queryKey: ['supplier-details', supplierId],
    queryFn: () => supplierApi.details(supplierId),
    enabled: !!supplierId,
  });

  const supplier = data?.supplier;

  const { data: purchaseHistory = [] } = useQuery({
    queryKey: ['supplier-purchases', supplierId],
    queryFn: () => supplierApi.purchases(supplierId, 200),
    enabled: !!supplierId,
  });

  const { data: paymentHistory = [] } = useQuery({
    queryKey: ['supplier-payments', supplierId],
    queryFn: () => paymentApi.getSupplierPaymentHistory(supplierId, 200),
    enabled: !!supplierId,
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset: resetPaymentForm,
  } = useForm<SupplierPaymentValues>({
    resolver: zodResolver(supplierPaymentSchema),
    defaultValues: {
      amount: 0,
      notes: '',
    },
  });

  const {
    control: editControl,
    handleSubmit: handleEditSubmit,
    formState: { errors: editErrors },
    reset: resetEditForm,
  } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: '',
      phone: '',
      address: '',
      notes: '',
    },
  });

  const paymentMutation = useMutation({
    mutationFn: paymentApi.paySupplier,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['supplier-details', supplierId] }),
        queryClient.invalidateQueries({ queryKey: ['supplier-purchases', supplierId] }),
        queryClient.invalidateQueries({ queryKey: ['supplier-payments', supplierId] }),
        queryClient.invalidateQueries({ queryKey: ['suppliers'] }),
      ]);
      resetPaymentForm();
      setPaymentModal(false);
    },
    onError: (error: any) => {
      Alert.alert('Payment failed', error?.response?.data?.message || 'Unable to record payment');
    },
  });

  const onSubmitPayment = (values: SupplierPaymentValues) => {
    paymentMutation.mutate({
      supplierId,
      amount: Number(values.amount),
      referenceId: `pay_${Date.now()}`,
      paymentDate: new Date().toISOString(),
      notes: values.notes,
    });
  };

  const editMutation = useMutation({
    mutationFn: (payload: Omit<SupplierFormValues, 'openingBalance'> & { openingBalance?: number }) =>
      supplierApi.update(supplierId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['supplier-details', supplierId] }),
        queryClient.invalidateQueries({ queryKey: ['suppliers'] }),
      ]);
      setEditModal(false);
    },
    onError: (error: any) => {
      Alert.alert('Update failed', error?.response?.data?.message || 'Unable to update supplier');
    },
  });

  const onSubmitEdit = (values: SupplierFormValues) => {
    const openingBalance = values.openingBalance?.trim()
      ? Number(values.openingBalance)
      : undefined;
    const { openingBalance: _openingBalance, ...rest } = values;

    editMutation.mutate({
      ...rest,
      openingBalance,
    });
  };

  useEffect(() => {
    if (!supplier) return;
    resetEditForm({
      name: supplier.name,
      phone: supplier.phone,
      address: supplier.address ?? '',
      openingBalance: supplier.totalPending?.toString() ?? '',
      notes: supplier.notes ?? '',
    });
  }, [supplier, resetEditForm]);

  if (isLoading || !supplier) {
    return (
      <View className="flex-1 bg-slate-50">
        <AppHeader title="Supplier" subtitle="Loading details" showBack={true} />
        <LoadingSpinner message="Loading supplier..." />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title={supplier.name} subtitle="Supplier details" showBack={true} />

      <ScrollView className="flex-1 px-4 pt-4" showsVerticalScrollIndicator={false}>
        <AppCard>
          <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Contact</Text>
          <View className="flex-row items-start justify-between mt-1">
            <Text className="text-slate-800 text-sm font-extrabold">{supplier.phone}</Text>
            <TouchableOpacity
              onPress={() => setEditModal(true)}
              className="px-3 py-1.5 rounded-full bg-slate-100"
              activeOpacity={0.7}
            >
              <Text className="text-slate-600 text-[10px] font-bold uppercase tracking-wider">Edit</Text>
            </TouchableOpacity>
          </View>
          {supplier.address ? (
            <Text className="text-slate-500 text-xs font-semibold mt-1">{supplier.address}</Text>
          ) : null}
          {supplier.notes ? (
            <Text className="text-slate-400 text-[10px] font-semibold mt-1">{supplier.notes}</Text>
          ) : null}

          <View className="mt-3">
            <AmountRow label="Balance" value={`₹${supplier.totalPending.toFixed(0)}`} emphasize />
          </View>

          <View className="flex-row gap-3 mt-4">
            <TouchableOpacity
              onPress={() => setPaymentModal(true)}
              className="flex-1 bg-slate-900 py-2.5 rounded-xl items-center"
            >
              <Text className="text-white text-xs font-bold uppercase tracking-wider">Record Payment</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push(`/purchases/create?supplierId=${supplier.id}`)}
              className="flex-1 bg-emerald-500 py-2.5 rounded-xl items-center"
            >
              <Text className="text-white text-xs font-bold uppercase tracking-wider">Create Purchase</Text>
            </TouchableOpacity>
          </View>
        </AppCard>

        <View className="mt-4">
          <SectionHeader title="History" subtitle="All supplier activity" />
          <View className="flex-row justify-between mb-3">
            <TouchableOpacity
              onPress={() => setHistoryFilter('purchases')}
              className={`w-[48%] items-center py-2.5 rounded-xl border ${
                historyFilter === 'purchases'
                  ? 'bg-orange-500 border-orange-600'
                  : 'bg-white border-slate-200'
              }`}
              activeOpacity={0.7}
            >
              <Text
                className={`text-[10px] font-extrabold uppercase tracking-wider ${
                  historyFilter === 'purchases' ? 'text-white' : 'text-slate-500'
                }`}
              >
                Purchases
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setHistoryFilter('payments')}
              className={`w-[48%] items-center py-2.5 rounded-xl border ${
                historyFilter === 'payments'
                  ? 'bg-orange-500 border-orange-600'
                  : 'bg-white border-slate-200'
              }`}
              activeOpacity={0.7}
            >
              <Text
                className={`text-[10px] font-extrabold uppercase tracking-wider ${
                  historyFilter === 'payments' ? 'text-white' : 'text-slate-500'
                }`}
              >
                Payments
              </Text>
            </TouchableOpacity>
          </View>

          {historyFilter === 'purchases' ? (
            purchaseHistory.length === 0 ? (
              <AppCard>
                <Text className="text-slate-500 text-xs font-semibold">No purchases yet.</Text>
              </AppCard>
            ) : (
              purchaseHistory.map((purchase) => (
                <AppCard key={purchase.id}>
                  <AmountRow
                    label={purchase.invoiceNumber ? `Invoice ${purchase.invoiceNumber}` : 'Purchase'}
                    value={`₹${purchase.totalAmount.toFixed(0)}`}
                    emphasize
                  />
                  <AmountRow label="Paid" value={`₹${purchase.paidAmount.toFixed(0)}`} />
                  <AmountRow label="Due" value={`₹${purchase.dueAmount.toFixed(0)}`} />
                  {purchase.createdAt && (
                    <Text className="text-slate-400 text-[10px] font-semibold mt-1">
                      {new Date(purchase.createdAt).toLocaleDateString()}
                    </Text>
                  )}
                </AppCard>
              ))
            )
          ) : paymentHistory.length === 0 ? (
            <AppCard>
              <Text className="text-slate-500 text-xs font-semibold">No payments recorded.</Text>
            </AppCard>
          ) : (
            paymentHistory.map((payment) => (
              <AppCard key={payment.id}>
                <AmountRow label="Payment" value={`₹${payment.amount.toFixed(0)}`} emphasize />
                <Text className="text-slate-400 text-[10px] font-semibold mt-1">
                  {new Date(payment.paymentDate).toLocaleDateString()}
                </Text>
                {payment.reference && (
                  <Text className="text-slate-500 text-[10px] font-semibold mt-1">
                    Ref: {payment.reference}
                  </Text>
                )}
                {payment.notes && (
                  <Text className="text-slate-400 text-[10px] font-semibold mt-1">
                    {payment.notes}
                  </Text>
                )}
              </AppCard>
            ))
          )}
        </View>
        <View className="h-10" />
      </ScrollView>

      <Modal
        visible={paymentModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setPaymentModal(false)}
      >
        <View className="flex-1 bg-black/45 items-center justify-center px-4">
          <View className="w-full max-w-md bg-white rounded-[28px] px-4 pt-6 pb-6">
            <View className="flex-row justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <View className="flex-row items-center">
                <MaterialCommunityIcons name="cash" size={20} color="#10B981" />
                <Text className="text-slate-800 text-base font-extrabold ml-2">
                  Record Payment
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setPaymentModal(false)}
                className="p-1 bg-slate-100 rounded-full"
              >
                <MaterialCommunityIcons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Controller
              control={control}
              name="amount"
              render={({ field: { onChange, value, onBlur } }) => (
                <AppInput
                  label="Amount"
                  placeholder="0"
                  keyboardType="numeric"
                  value={value.toString()}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={errors.amount?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="notes"
              render={({ field: { onChange, value, onBlur } }) => (
                <AppInput
                  label="Notes"
                  placeholder="Optional notes"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                />
              )}
            />

            <AppButton
              title={paymentMutation.isPending ? 'Saving...' : 'Save Payment'}
              onPress={handleSubmit(onSubmitPayment as any)}
              loading={paymentMutation.isPending}
            />
          </View>
        </View>
      </Modal>

      {editModal && (
        <View className="absolute inset-0 bg-slate-50">
          <AppHeader title="Edit Supplier" subtitle="Update supplier details" showBack={false} />

          <ScrollView className="flex-1 px-4 pt-4" keyboardShouldPersistTaps="handled">
            <View className="bg-white border border-slate-100 rounded-2xl p-4">
              <Controller
                control={editControl}
                name="name"
                render={({ field: { onChange, value, onBlur } }) => (
                  <AppInput
                    label="Supplier name"
                    placeholder="Supplier name"
                    value={value}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    error={editErrors.name?.message}
                  />
                )}
              />

              <Controller
                control={editControl}
                name="phone"
                render={({ field: { onChange, value, onBlur } }) => (
                  <AppInput
                    label="Phone"
                    placeholder="Phone number"
                    keyboardType="phone-pad"
                    value={value}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    error={editErrors.phone?.message}
                  />
                )}
              />

              <Controller
                control={editControl}
                name="address"
                render={({ field: { onChange, value, onBlur } }) => (
                  <AppInput
                    label="Address"
                    placeholder="Address"
                    value={value}
                    onBlur={onBlur}
                    onChangeText={onChange}
                  />
                )}
              />

              <Controller
                control={editControl}
                name="openingBalance"
                render={({ field: { onChange, value, onBlur } }) => (
                  <AppInput
                    label="Opening balance (optional)"
                    placeholder="0"
                    value={value}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    keyboardType="numeric"
                    error={editErrors.openingBalance?.message}
                  />
                )}
              />

              <Controller
                control={editControl}
                name="notes"
                render={({ field: { onChange, value, onBlur } }) => (
                  <AppInput
                    label="Notes"
                    placeholder="Notes"
                    value={value}
                    onBlur={onBlur}
                    onChangeText={onChange}
                  />
                )}
              />

              <AppButton
                title={editMutation.isPending ? 'Saving...' : 'Update Supplier'}
                onPress={handleEditSubmit(onSubmitEdit)}
                loading={editMutation.isPending}
              />
              <View className="h-8" />
            </View>
          </ScrollView>

          <TouchableOpacity
            onPress={() => setEditModal(false)}
            className="absolute top-6 right-4 p-2 bg-slate-100 rounded-full"
          >
            <MaterialCommunityIcons name="close" size={20} color="#64748B" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
