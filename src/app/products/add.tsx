import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, ScrollView, View } from 'react-native';
import AppButton from '../../components/AppButton';
import AppHeader from '../../components/AppHeader';
import AppInput from '../../components/AppInput';
import { productApi } from '../../services/api/productApi';
import { productFormSchema, ProductFormValues } from '../../validators/productSchema';

export default function AddProductScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      sku: '',
      category: 'General',
      unit: 'Pcs',
      purchasePrice: 0,
      sellingPrice: 0,
      currentStock: 0,
      lowStockThreshold: 5,
    },
  });

  const mutation = useMutation({
    mutationFn: productApi.create,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      await queryClient.invalidateQueries({ queryKey: ['all-products-for-categories'] });
      Alert.alert('Success', 'Product SKU successfully registered in catalog.');
      router.back();
    },
    onError: (error: any) => {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to register product SKU.');
    },
  });

  const onSubmit = (values: ProductFormValues) => {
    mutation.mutate(values);
  };

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title="Register SKU" subtitle="Add new catalog product" showBack={true} />

      <ScrollView className="flex-1 px-4 pt-4" keyboardShouldPersistTaps="handled">
        <View className="bg-white border border-slate-100 rounded-2xl p-4 pb-8 mb-10">
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Product Name"
                placeholder="e.g. Farm Fresh Yogurt 200g"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.name?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="sku"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="SKU Code / Barcode ID"
                placeholder="e.g. SKU-YOGURT-200"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.sku?.message}
              />
            )}
          />

          <View className="flex-row justify-between">
            <View className="w-[48%]">
              <Controller
                control={control}
                name="purchasePrice"
                render={({ field: { onChange, value, onBlur } }) => (
                  <AppInput
                    label="Purchase Price (₹)"
                    placeholder="40"
                    value={value.toString()}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    keyboardType="numeric"
                    error={errors.purchasePrice?.message}
                  />
                )}
              />
            </View>
            <View className="w-[48%]">
              <Controller
                control={control}
                name="sellingPrice"
                render={({ field: { onChange, value, onBlur } }) => (
                  <AppInput
                    label="Selling M.R.P. (₹)"
                    placeholder="50"
                    value={value.toString()}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    keyboardType="numeric"
                    error={errors.sellingPrice?.message}
                  />
                )}
              />
            </View>
          </View>

          <View className="flex-row justify-between">
            <View className="w-[48%]">
              <Controller
                control={control}
                name="currentStock"
                render={({ field: { onChange, value, onBlur } }) => (
                  <AppInput
                    label="Opening Stock"
                    placeholder="100"
                    value={value.toString()}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    keyboardType="numeric"
                    error={errors.currentStock?.message}
                  />
                )}
              />
            </View>
            <View className="w-[48%]">
              <Controller
                control={control}
                name="lowStockThreshold"
                render={({ field: { onChange, value, onBlur } }) => (
                  <AppInput
                    label="Min Alert Stock"
                    placeholder="5"
                    value={value.toString()}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    keyboardType="numeric"
                    error={errors.lowStockThreshold?.message}
                  />
                )}
              />
            </View>
          </View>

          <AppButton
            title={mutation.isPending ? 'Registering...' : 'Add Catalog Product'}
            onPress={handleSubmit(onSubmit)}
            loading={mutation.isPending}
            className="mt-6"
          />
        </View>
      </ScrollView>
    </View>
  );
}
