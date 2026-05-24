import { MaterialCommunityIcons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import AmountRow from '../../components/AmountRow';
import AppButton from '../../components/AppButton';
import AppCard from '../../components/AppCard';
import AppHeader from '../../components/AppHeader';
import AppInput from '../../components/AppInput';
import SearchBar from '../../components/SearchBar';
import { productApi } from '../../services/api/productApi';
import { purchaseApi } from '../../services/api/purchaseApi';
import { supplierApi } from '../../services/api/supplierApi';
import { ProductSummary, PurchaseItemInput, Supplier } from '../../types/api';
import { PurchaseFormValues, purchaseSchema } from '../../validators/purchaseSchema';

type PurchaseDraftItem = {
  product: ProductSummary;
  quantity: string;
  purchasePrice: string;
};

export default function CreatePurchaseScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ supplierId?: string }>();
  const initialSupplierId = params.supplierId ?? '';

  const [productQuery, setProductQuery] = useState('');
  const [items, setItems] = useState<PurchaseDraftItem[]>([]);

  const { data: suppliers } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => supplierApi.list(),
  });

  const { data: products } = useQuery({
    queryKey: ['products'],
    queryFn: () => productApi.list(),
  });

  const supplierOptions = suppliers ?? [];
  const productOptions = products ?? [];

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PurchaseFormValues>({
    resolver: zodResolver(purchaseSchema),
    defaultValues: {
      supplierId: initialSupplierId,
      invoiceNumber: '',
      paidAmount: '',
      notes: '',
    },
  });

  const selectedSupplier = useMemo(() => {
    return supplierOptions.find((supplier) => supplier.id === watch('supplierId'));
  }, [supplierOptions, watch]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return productOptions;
    return productOptions.filter((product) =>
      product.name.toLowerCase().includes(q) || product.sku.toLowerCase().includes(q)
    );
  }, [productOptions, productQuery]);

  const addProduct = (product: ProductSummary) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: String(Number(item.quantity || '0') + 1) }
            : item
        );
      }
      return [
        ...prev,
        {
          product,
          quantity: '1',
          purchasePrice: String(product.purchasePrice ?? 0),
        },
      ];
    });
  };

  const updateItem = (productId: string, field: 'quantity' | 'purchasePrice', value: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, [field]: value } : item
      )
    );
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const totals = useMemo(() => {
    const totalAmount = items.reduce((sum, item) => {
      const quantity = Number(item.quantity) || 0;
      const price = Number(item.purchasePrice) || 0;
      return sum + quantity * price;
    }, 0);

    const paidAmount = Number(watch('paidAmount')) || 0;
    const dueAmount = Math.max(0, totalAmount - paidAmount);

    return { totalAmount, paidAmount, dueAmount };
  }, [items, watch]);

  const mutation = useMutation({
    mutationFn: purchaseApi.create,
    onSuccess: async (purchase) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['purchases'] }),
        queryClient.invalidateQueries({ queryKey: ['suppliers'] }),
      ]);
      router.replace(`/purchases/${purchase.id}`);
    },
    onError: (error: any) => {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to create purchase');
    },
  });

  const onSubmit = (values: PurchaseFormValues) => {
    if (!values.supplierId) {
      Alert.alert('Validation', 'Please select a supplier.');
      return;
    }

    if (items.length === 0) {
      Alert.alert('Validation', 'Add at least one product.');
      return;
    }

    const payloadItems: PurchaseItemInput[] = items.map((item) => ({
      product: item.product.id,
      quantity: Number(item.quantity) || 0,
      purchasePrice: Number(item.purchasePrice) || 0,
    }));

    if (payloadItems.some((item) => item.quantity <= 0 || item.purchasePrice < 0)) {
      Alert.alert('Validation', 'Ensure quantities and prices are valid.');
      return;
    }

    if (totals.paidAmount > totals.totalAmount) {
      Alert.alert('Validation', 'Paid amount exceeds total.');
      return;
    }

    mutation.mutate({
      supplier: values.supplierId,
      items: payloadItems,
      paidAmount: totals.paidAmount,
      invoiceNumber: values.invoiceNumber,
      notes: values.notes,
    });
  };

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title="Create Purchase" subtitle="Stock intake" showBack={true} />

      <ScrollView className="flex-1 px-4 pt-4" showsVerticalScrollIndicator={false}>
        <AppCard>
          <Text className="text-slate-600 text-xs font-semibold mb-1.5">Supplier</Text>
          <View className="border border-slate-200 rounded-xl bg-white px-3.5">
            <Controller
              control={control}
              name="supplierId"
              render={({ field: { value } }) => (
                <TouchableOpacity
                  onPress={() => {
                    if (supplierOptions.length === 0) {
                      Alert.alert('Suppliers', 'No suppliers available.');
                      return;
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Text className="text-slate-800 text-sm py-3">
                    {selectedSupplier
                      ? `${selectedSupplier.name} (${selectedSupplier.phone})`
                      : 'Select supplier'}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
          {errors.supplierId?.message ? (
            <Text className="text-red-500 text-xs mt-1 ml-1 font-medium">
              {errors.supplierId?.message}
            </Text>
          ) : null}

          <View className="mt-3">
            <Text className="text-slate-600 text-xs font-semibold mb-1.5 ml-1">
              Choose supplier
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {supplierOptions.map((supplier: Supplier) => (
                <TouchableOpacity
                  key={supplier.id}
                  onPress={() => setValue('supplierId', supplier.id)}
                  className={`px-3 py-2 rounded-xl border mr-2 ${
                    watch('supplierId') === supplier.id
                      ? 'bg-slate-900 border-slate-900'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <Text
                    className={`text-[10px] font-bold ${
                      watch('supplierId') === supplier.id ? 'text-white' : 'text-slate-600'
                    }`}
                  >
                    {supplier.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </AppCard>

        <AppCard>
          <Text className="text-slate-700 text-xs font-extrabold uppercase tracking-wider mb-2">
            Add Products
          </Text>
          <SearchBar
            value={productQuery}
            onChangeText={setProductQuery}
            placeholder="Search products"
          />

          <ScrollView className="mt-3" style={{ maxHeight: 220 }}>
            {filteredProducts.map((product) => (
              <TouchableOpacity
                key={product.id}
                onPress={() => addProduct(product)}
                className="flex-row items-center justify-between p-3 border border-slate-100 rounded-xl mb-2"
              >
                <View>
                  <Text className="text-slate-800 text-xs font-bold">
                    {product.name}
                  </Text>
                  <Text className="text-slate-400 text-[10px] font-semibold mt-1">
                    {product.sku} · Stock {product.currentStock}
                  </Text>
                </View>
                <View className="flex-row items-center">
                  <Text className="text-slate-600 text-[10px] font-semibold mr-2">
                    ₹{product.purchasePrice.toFixed(0)}
                  </Text>
                  <MaterialCommunityIcons name="plus-circle" size={20} color="#F97316" />
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </AppCard>

        <AppCard>
          <Text className="text-slate-700 text-xs font-extrabold uppercase tracking-wider mb-2">
            Items
          </Text>
          {items.length === 0 ? (
            <Text className="text-slate-400 text-xs font-semibold">No items added.</Text>
          ) : (
            items.map((item) => (
              <View key={item.product.id} className="border border-slate-100 rounded-xl p-3 mb-2">
                <View className="flex-row justify-between items-center">
                  <Text className="text-slate-800 text-xs font-bold">
                    {item.product.name}
                  </Text>
                  <TouchableOpacity onPress={() => removeItem(item.product.id)}>
                    <MaterialCommunityIcons name="close" size={16} color="#94A3B8" />
                  </TouchableOpacity>
                </View>

                <View className="flex-row justify-between mt-2">
                  <View className="w-[48%]">
                    <AppInput
                      label="Qty"
                      keyboardType="numeric"
                      value={item.quantity}
                      onChangeText={(value) => updateItem(item.product.id, 'quantity', value)}
                    />
                  </View>
                  <View className="w-[48%]">
                    <AppInput
                      label="Price"
                      keyboardType="numeric"
                      value={item.purchasePrice}
                      onChangeText={(value) => updateItem(item.product.id, 'purchasePrice', value)}
                    />
                  </View>
                </View>
                <Text className="text-slate-400 text-[10px] font-semibold mt-1">
                  Subtotal: ₹{(
                    (Number(item.quantity) || 0) * (Number(item.purchasePrice) || 0)
                  ).toFixed(0)}
                </Text>
              </View>
            ))
          )}
        </AppCard>

        <AppCard>
          <Text className="text-slate-700 text-xs font-extrabold uppercase tracking-wider mb-2">
            Totals
          </Text>
          <AmountRow label="Total" value={`₹${totals.totalAmount.toFixed(0)}`} emphasize />
          <AmountRow label="Paid" value={`₹${totals.paidAmount.toFixed(0)}`} />
          <AmountRow label="Due" value={`₹${totals.dueAmount.toFixed(0)}`} />
        </AppCard>

        <AppCard>
          <Controller
            control={control}
            name="invoiceNumber"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Invoice number"
                placeholder="Optional"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
              />
            )}
          />

          <Controller
            control={control}
            name="paidAmount"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Paid amount"
                placeholder="0"
                keyboardType="numeric"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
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
            title={mutation.isPending ? 'Saving...' : 'Save Purchase'}
            onPress={handleSubmit(onSubmit)}
            loading={mutation.isPending}
          />
        </AppCard>
        <View className="h-10" />
      </ScrollView>
    </View>
  );
}
