import { MaterialCommunityIcons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, ScrollView, Text, View } from 'react-native';
import AppButton from '../../components/AppButton';
import AppHeader from '../../components/AppHeader';
import AppInput from '../../components/AppInput';
import RouteSelector from '../../components/RouteSelector';
import { customerApi } from '../../services/api/customerApi';
import { customerFormSchema, CustomerFormValues } from '../../validators/customerSchema';

export default function AddCustomerScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      name: '',
      phone: '',
      address: '',
      route: '',
      openingBalance: 0,
      creditLimit: 0,
      notes: '',
    },
  });

  const mutation = useMutation({
    mutationFn: customerApi.create,
    onSuccess: async () => {
      // Invalidate queries to reload listing
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['routes'] }),
      ]);
      Alert.alert('Success', 'Customer registered successfully.');
      router.back();
    },
    onError: (error: any) => {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to create customer');
    },
  });

  const onSubmit = (values: CustomerFormValues) => {
    mutation.mutate({
      name: values.name,
      phone: values.phone,
      address: values.address || undefined,
      route: values.route || undefined,
      openingBalance: values.openingBalance,
      creditLimit: values.creditLimit,
      notes: values.notes || undefined,
    });
  };

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader
        title="Register Customer"
        subtitle="Add a new store or billing credit line"
        showBack={true}
        onBackPress={() => router.back()}
      />

      <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View className="bg-white border border-slate-100 p-5 rounded-[28px] mb-8">
          <View className="flex-row items-center mb-4 pb-2 border-b border-slate-50">
            <MaterialCommunityIcons name="store-plus" size={18} color="#F97316" className="mr-2" />
            <Text className="text-slate-800 text-sm font-extrabold">Store & Contact Profile</Text>
          </View>

          {/* Store Name */}
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Customer / Business Name *"
                placeholder="e.g. Laxmi Retail Store"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.name?.message}
              />
            )}
          />

          {/* Phone Number */}
          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Mobile Phone Number *"
                placeholder="e.g. 9876543210"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                keyboardType="phone-pad"
                maxLength={10}
                error={errors.phone?.message}
              />
            )}
          />

          {/* Address */}
          <Controller
            control={control}
            name="address"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Delivery Address"
                placeholder="e.g. Lane 3, Subhash Chowk"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.address?.message}
              />
            )}
          />

          <View className="flex-row items-center mt-3.5 mb-4 pb-2 border-b border-slate-50">
            <MaterialCommunityIcons name="map-marker-distance" size={18} color="#F97316" className="mr-2" />
            <Text className="text-slate-800 text-sm font-extrabold">Delivery Routing & Limits</Text>
          </View>

          {/* Route selector dropdown */}
          <Controller
            control={control}
            name="route"
            render={({ field: { value } }) => (
              <RouteSelector
                selectedRouteId={value}
                onSelect={(route) => setValue('route', route ? route.id : '')}
                error={errors.route?.message}
              />
            )}
          />

          {/* Credit Limit */}
          <Controller
            control={control}
            name="openingBalance"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Opening Balance (₹)"
                placeholder="e.g. 5000"
                value={value === 0 ? '' : value.toString()}
                onBlur={onBlur}
                onChangeText={onChange}
                keyboardType="numeric"
                error={errors.openingBalance?.message}
              />
            )}
          />

          {/* Credit Limit */}
          <Controller
            control={control}
            name="creditLimit"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Maximum Approved Credit Limit (₹)"
                placeholder="e.g. 20000"
                value={value === 0 ? '' : value.toString()}
                onBlur={onBlur}
                onChangeText={onChange}
                keyboardType="numeric"
                error={errors.creditLimit?.message}
              />
            )}
          />

          {/* Notes */}
          <Controller
            control={control}
            name="notes"
            render={({ field: { onChange, value, onBlur } }) => (
              <AppInput
                label="Internal Collection Notes"
                placeholder="e.g. Weekly collection on Mondays"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.notes?.message}
              />
            )}
          />

          <AppButton
            title={mutation.isPending ? 'Registering...' : 'Register Store Customer'}
            onPress={handleSubmit(onSubmit)}
            loading={mutation.isPending}
            className="mt-4"
          />
        </View>
      </ScrollView>
    </View>
  );
}
