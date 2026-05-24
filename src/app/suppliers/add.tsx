import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, ScrollView, View } from 'react-native';
import AppButton from '../../components/AppButton';
import AppHeader from '../../components/AppHeader';
import AppInput from '../../components/AppInput';
import { supplierApi } from '../../services/api/supplierApi';
import { SupplierFormValues, supplierSchema } from '../../validators/supplierSchema';

export default function AddSupplierScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: '',
      phone: '',
      address: '',
      notes: '',
      openingBalance: '',
    },
  });

  const mutation = useMutation({
    mutationFn: supplierApi.create,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      router.back();
    },
    onError: (error: any) => {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to add supplier');
    },
  });

  const onSubmit = (values: SupplierFormValues) => {
    const openingBalance = values.openingBalance?.trim()
      ? Number(values.openingBalance)
      : undefined;

    mutation.mutate({
      ...values,
      openingBalance,
    });
  };

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title="Add Supplier" subtitle="New vendor profile" showBack={true} />

      <ScrollView className="flex-1 px-4 pt-4" keyboardShouldPersistTaps="handled">
        <View className="bg-white border border-slate-100 rounded-2xl p-4">
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Supplier name"
                placeholder="Apex Packaging"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.name?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Phone number"
                placeholder="+91"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                keyboardType="phone-pad"
                error={errors.phone?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="address"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Address"
                placeholder="Street, City"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
              />
            )}
          />

          <Controller
            control={control}
            name="openingBalance"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Opening balance (optional)"
                placeholder="0"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                keyboardType="numeric"
                error={errors.openingBalance?.message}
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
            title={mutation.isPending ? 'Saving...' : 'Save Supplier'}
            onPress={handleSubmit(onSubmit)}
            loading={mutation.isPending}
          />
        </View>
      </ScrollView>
    </View>
  );
}
