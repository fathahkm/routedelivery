import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { productApi } from '../../../services/api/productApi';
import AppHeader from '../../../components/AppHeader';
import AppCard from '../../../components/AppCard';
import AppInput from '../../../components/AppInput';
import AppButton from '../../../components/AppButton';
import StockBadge from '../../../components/StockBadge';
import { stockAdjustmentFormSchema, StockAdjustmentFormValues } from '../../../validators/productSchema';

export default function StockAdjustmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Stock change direction state (Increase / Reduce)
  const [direction, setDirection] = useState<'add' | 'remove'>('add');

  // Fetch product data to display current stock levels
  const { data: details, isLoading } = useQuery({
    queryKey: ['product-details', id],
    queryFn: () => productApi.getDetails(id!),
    enabled: !!id,
  });

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<StockAdjustmentFormValues>({
    resolver: zodResolver(stockAdjustmentFormSchema),
    defaultValues: {
      quantity: 1,
      movementType: 'ADJUSTMENT',
      notes: '',
    },
  });

  // Watch values to preview stock calculation
  const enteredQty = watch('quantity') || 0;

  const adjustmentMutation = useMutation({
    mutationFn: (payload: { quantity: number; movementType: 'ADJUSTMENT' | 'DAMAGE'; notes: string }) =>
      productApi.adjustStock(id!, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['product-details', id] });
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      Alert.alert('Success', 'Stock successfully adjusted and logged.');
      router.back();
    },
    onError: (error: any) => {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to adjust stock.');
    },
  });

  if (isLoading || !details) {
    return (
      <View className="flex-1 bg-slate-50 justify-center items-center">
        <ActivityIndicator size="large" color="#F97316" />
        <Text className="text-slate-400 text-xs font-bold mt-3">Loading product details...</Text>
      </View>
    );
  }

  const { product } = details;

  // Calculate projected stock for instant feedback preview
  const currentStock = product.currentStock;
  const changeValue = direction === 'add' ? enteredQty : -enteredQty;
  const projectedStock = currentStock + changeValue;

  const onSubmit = (values: StockAdjustmentFormValues) => {
    const finalQty = direction === 'add' ? values.quantity : -values.quantity;

    if (projectedStock < 0) {
      Alert.alert('Validation Error', 'Insufficient stock! Adjusted stock cannot fall below 0.');
      return;
    }

    adjustmentMutation.mutate({
      quantity: finalQty,
      movementType: values.movementType,
      notes: values.notes,
    });
  };

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title="Adjust Stock" subtitle={product.name} showBack={true} />

      <ScrollView className="flex-1 px-4 pt-4" keyboardShouldPersistTaps="handled">
        {/* SKU Info Card */}
        <AppCard className="mb-4 bg-white border border-slate-100/80 flex-row justify-between items-center py-3.5">
          <View>
            <Text className="text-slate-800 text-sm font-extrabold">{product.name}</Text>
            <Text className="text-slate-400 text-[10px] font-bold mt-0.5 uppercase tracking-wide">
              SKU: {product.sku}
            </Text>
          </View>
          <StockBadge stock={product.currentStock} minStock={product.lowStockThreshold} unit={product.unit} />
        </AppCard>

        {/* Adjustment Form Card */}
        <View className="bg-white border border-slate-100 rounded-2xl p-4 pb-8 mb-10">
          <Text className="text-slate-400 text-[10px] font-extrabold uppercase tracking-wider mb-2">
            Adjustment Action
          </Text>

          {/* Action Direction Toggles */}
          <View className="flex-row justify-between mb-4">
            <TouchableOpacity
              onPress={() => setDirection('add')}
              className={`w-[48%] flex-row items-center justify-center py-3 rounded-xl border ${
                direction === 'add'
                  ? 'bg-emerald-50 border-emerald-500'
                  : 'bg-slate-50 border-slate-150'
              }`}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name="plus-circle-outline"
                size={16}
                color={direction === 'add' ? '#059669' : '#64748B'}
                className="mr-1.5"
              />
              <Text
                className={`text-xs font-bold ${
                  direction === 'add' ? 'text-emerald-700' : 'text-slate-600'
                }`}
              >
                Increase Stock
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setDirection('remove')}
              className={`w-[48%] flex-row items-center justify-center py-3 rounded-xl border ${
                direction === 'remove'
                  ? 'bg-rose-50 border-rose-500'
                  : 'bg-slate-50 border-slate-150'
              }`}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name="minus-circle-outline"
                size={16}
                color={direction === 'remove' ? '#DC2626' : '#64748B'}
                className="mr-1.5"
              />
              <Text
                className={`text-xs font-bold ${
                  direction === 'remove' ? 'text-rose-700' : 'text-slate-600'
                }`}
              >
                Reduce Stock
              </Text>
            </TouchableOpacity>
          </View>

          {/* Form Fields */}
          <Controller
            control={control}
            name="quantity"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label={`Quantity to ${direction === 'add' ? 'Add' : 'Reduce'}`}
                placeholder="10"
                value={value.toString()}
                onBlur={onBlur}
                onChangeText={(text) => onChange(parseInt(text) || 0)}
                keyboardType="numeric"
                error={errors.quantity?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="movementType"
            render={({ field: { onChange, value } }) => (
              <View className="mb-4">
                <Text className="text-slate-700 text-xs font-bold mb-1.5">Adjustment Type</Text>
                <View className="flex-row">
                  <TouchableOpacity
                    onPress={() => onChange('ADJUSTMENT')}
                    className={`flex-row items-center px-4 py-2 border rounded-lg mr-3 ${
                      value === 'ADJUSTMENT'
                        ? 'bg-orange-50 border-orange-500'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <MaterialCommunityIcons
                      name="ballot-recount-outline"
                      size={14}
                      color={value === 'ADJUSTMENT' ? '#F97316' : '#94A3B8'}
                      className="mr-1.5"
                    />
                    <Text
                      className={`text-xs font-bold ${
                        value === 'ADJUSTMENT' ? 'text-primary' : 'text-slate-500'
                      }`}
                    >
                      Adjustment
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => onChange('DAMAGE')}
                    className={`flex-row items-center px-4 py-2 border rounded-lg ${
                      value === 'DAMAGE'
                        ? 'bg-rose-50 border-rose-500'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <MaterialCommunityIcons
                      name="alert-octagon-outline"
                      size={14}
                      color={value === 'DAMAGE' ? '#EF4444' : '#94A3B8'}
                      className="mr-1.5"
                    />
                    <Text
                      className={`text-xs font-bold ${
                        value === 'DAMAGE' ? 'text-rose-700' : 'text-slate-500'
                      }`}
                    >
                      Damage
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />

          <Controller
            control={control}
            name="notes"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Reason / Notes"
                placeholder="e.g. Received new stock batch / Damaged in transport"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                multiline={true}
                numberOfLines={2}
                error={errors.notes?.message}
              />
            )}
          />

          {/* Interactive Live Stock Projection Preview */}
          <View className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex-row justify-between items-center mb-5">
            <View>
              <Text className="text-slate-500 text-[9px] font-extrabold uppercase">
                Stock Calculation Preview
              </Text>
              <Text className="text-slate-400 text-[10px] mt-0.5">
                Current Stock: {currentStock} | Projected: {projectedStock}
              </Text>
            </View>
            <View className="items-end">
              <Text
                className={`text-xs font-extrabold ${
                  projectedStock < 0
                    ? 'text-rose-600'
                    : direction === 'add'
                      ? 'text-emerald-600'
                      : 'text-rose-600'
                }`}
              >
                {projectedStock < 0 ? 'Invalid' : `${projectedStock} ${product.unit}`}
              </Text>
            </View>
          </View>

          <AppButton
            title={adjustmentMutation.isPending ? 'Saving...' : 'Apply Stock Correction'}
            onPress={handleSubmit(onSubmit)}
            loading={adjustmentMutation.isPending}
          />
        </View>
      </ScrollView>
    </View>
  );
}
