import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';
import AppButton from '../../../components/AppButton';
import AppHeader from '../../../components/AppHeader';
import AppInput from '../../../components/AppInput';
import { productApi, UpdateProductInput } from '../../../services/api/productApi';
import { productFormSchema, ProductFormValues } from '../../../validators/productSchema';

export default function EditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: details, isLoading } = useQuery({
    queryKey: ['product-details', id],
    queryFn: () => productApi.getDetails(id!),
    enabled: !!id,
  });

  const {
    control,
    handleSubmit,
    reset,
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

  useEffect(() => {
    if (!details?.product) {
      return;
    }

    const { product } = details;
    reset({
      name: product.name,
      sku: product.sku,
      category: product.category || 'General',
      unit: product.unit || 'Pcs',
      purchasePrice: product.purchasePrice,
      sellingPrice: product.sellingPrice,
      currentStock: product.currentStock,
      lowStockThreshold: product.lowStockThreshold,
    });
  }, [details, reset]);

  const mutation = useMutation({
    mutationFn: (payload: UpdateProductInput) => productApi.update(id!, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['product-details', id] });
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      Alert.alert('Success', 'Product details successfully updated.');
      router.back();
    },
    onError: (error: any) => {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to update product details.');
    },
  });

  const onSubmit = (values: ProductFormValues) => {
    const { currentStock, category, unit, ...updatePayload } = values;
    mutation.mutate(updatePayload);
  };

  if (isLoading || !details) {
    return (
      <View className="flex-1 bg-slate-50 justify-center items-center">
        <ActivityIndicator size="large" color="#F97316" />
        <Text className="text-slate-400 text-xs font-bold mt-3">Loading product details...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title="Edit Product" subtitle={details.product.name} showBack={true} />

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

          <AppButton
            title={mutation.isPending ? 'Saving...' : 'Update Details'}
            onPress={handleSubmit(onSubmit)}
            loading={mutation.isPending}
            className="mt-6"
          />
        </View>
      </ScrollView>
    </View>
  );
}
