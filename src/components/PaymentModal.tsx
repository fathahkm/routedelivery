import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, Alert, ScrollView } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { paymentApi } from '../services/api/paymentApi';
import { paymentCollectionFormSchema, PaymentCollectionFormValues } from '../validators/customerSchema';
import AppInput from './AppInput';
import AppButton from './AppButton';

interface PaymentModalProps {
  visible: boolean;
  onClose: () => void;
  customerId: string;
  customerName: string;
  currentDue: number;
  onSuccess?: () => void;
}

export default function PaymentModal({
  visible,
  onClose,
  customerId,
  customerName,
  currentDue,
  onSuccess,
}: PaymentModalProps) {
  const queryClient = useQueryClient();

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<PaymentCollectionFormValues>({
    resolver: zodResolver(paymentCollectionFormSchema),
    defaultValues: {
      amount: currentDue,
      paymentMethod: 'Cash',
      reference: '',
      notes: '',
    },
  });

  // Reset values when visible changes
  useEffect(() => {
    if (visible) {
      reset({
        amount: currentDue,
        paymentMethod: 'Cash',
        reference: '',
        notes: '',
      });
    }
  }, [visible, currentDue, reset]);

  const mutation = useMutation({
    mutationFn: paymentApi.collectCustomerPayment,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['customer-details', customerId] }),
        queryClient.invalidateQueries({ queryKey: ['routes'] }),
      ]);
      Alert.alert('Success', 'Payment collection logged successfully.');
      if (onSuccess) onSuccess();
      onClose();
    },
    onError: (error: any) => {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to collect payment');
    },
  });

  const onSubmit = (values: any) => {
    if (values.amount > currentDue) {
      Alert.alert('Validation Error', 'Collection amount cannot exceed the customer outstanding due.');
      return;
    }

    mutation.mutate({
      customerId,
      amount: values.amount,
      paymentMethod: values.paymentMethod,
      reference: values.reference || undefined,
      notes: values.notes || undefined,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-[32px] h-[75%] px-4 pt-6 pb-6">
          {/* Header */}
          <View className="flex-row justify-between items-center mb-4 pb-2 border-b border-slate-100">
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="cash-register" size={20} color="#F97316" className="mr-2" />
              <Text className="text-slate-800 text-base font-extrabold">Collect Dues: {customerName}</Text>
            </View>
            <TouchableOpacity onPress={onClose} className="p-1 bg-slate-100 rounded-full">
              <MaterialCommunityIcons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView className="flex-1" showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Outstanding balance info panel */}
            <View className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex-row justify-between items-center mb-4">
              <View>
                <Text className="text-slate-500 text-[10px] font-extrabold uppercase">
                  Pending Dues Balance
                </Text>
                <Text className="text-slate-400 text-[9px] mt-0.5">
                  Collection will immediately credit ledger balance
                </Text>
              </View>
              <Text className="text-slate-800 text-lg font-extrabold">
                ₹{currentDue.toLocaleString('en-IN')}
              </Text>
            </View>

            {/* Collection Amount Input */}
            <Controller
              control={control}
              name="amount"
              render={({ field: { onChange, value, onBlur } }) => (
                <AppInput
                  label="Collection Amount (₹)"
                  placeholder="500"
                  value={value.toString()}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  keyboardType="numeric"
                  error={errors.amount?.message}
                />
              )}
            />

            {/* Quick pre-fill shortcuts */}
            <View className="flex-row mb-4">
              <TouchableOpacity
                onPress={() => setValue('amount', currentDue)}
                className="bg-orange-50 border border-orange-100 px-3 py-1.5 rounded-lg mr-2"
              >
                <Text className="text-primary text-[10px] font-bold uppercase">Pay Full</Text>
              </TouchableOpacity>
              {currentDue > 500 && (
                <TouchableOpacity
                  onPress={() => setValue('amount', 500)}
                  className="bg-slate-100 px-3 py-1.5 rounded-lg mr-2"
                >
                  <Text className="text-slate-600 text-[10px] font-bold uppercase">₹500</Text>
                </TouchableOpacity>
              )}
              {currentDue > 1000 && (
                <TouchableOpacity
                  onPress={() => setValue('amount', 1000)}
                  className="bg-slate-100 px-3 py-1.5 rounded-lg"
                >
                  <Text className="text-slate-600 text-[10px] font-bold uppercase">₹1000</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Payment Method Selector */}
            <Controller
              control={control}
              name="paymentMethod"
              render={({ field: { onChange, value } }) => (
                <View className="mb-4">
                  <Text className="text-slate-700 text-xs font-bold mb-1.5 ml-1">Payment Method</Text>
                  <View className="flex-row border border-slate-200 rounded-xl overflow-hidden" style={{ height: 48 }}>
                    {(['Cash', 'UPI', 'Credit'] as const).map((method) => (
                      <TouchableOpacity
                        key={method}
                        onPress={() => onChange(method)}
                        className={`flex-1 justify-center items-center ${
                          value === method ? 'bg-primary' : 'bg-white'
                        }`}
                        activeOpacity={0.8}
                      >
                        <Text
                          className={`text-xs font-bold ${
                            value === method ? 'text-white' : 'text-slate-600'
                          }`}
                        >
                          {method}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            />

            {/* Reference */}
            <Controller
              control={control}
              name="reference"
              render={({ field: { onChange, value, onBlur } }) => (
                <AppInput
                  label="Txn Reference (Optional)"
                  placeholder="e.g. Txn ID, Chq No."
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={errors.reference?.message}
                />
              )}
            />

            {/* Notes */}
            <Controller
              control={control}
              name="notes"
              render={({ field: { onChange, value, onBlur } }) => (
                <AppInput
                  label="Collection Notes"
                  placeholder="e.g. Paid weekly dues"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={errors.notes?.message}
                />
              )}
            />

            <AppButton
              title={mutation.isPending ? 'Logging Collection...' : 'Log Payment Collection'}
              onPress={handleSubmit(onSubmit)}
              loading={mutation.isPending}
              className="mt-2 mb-8"
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
