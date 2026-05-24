import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';
import AppButton from '../../../components/AppButton';
import AppHeader from '../../../components/AppHeader';
import AppInput from '../../../components/AppInput';
import RouteSelector from '../../../components/RouteSelector';
import { customerApi } from '../../../services/api/customerApi';
import { customerFormSchema, CustomerFormValues } from '../../../validators/customerSchema';

export default function EditCustomerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: details, isLoading } = useQuery({
    queryKey: ['customer-details', id],
    queryFn: () => customerApi.getDetails(id!),
    enabled: !!id,
  });

  const {
    control,
    handleSubmit,
    setValue,
    reset,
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

  useEffect(() => {
    if (!details?.customer) {
      return;
    }

    reset({
      name: details.customer.name,
      phone: details.customer.phone,
      address: details.customer.address || '',
      route: details.customer.route?.id || '',
      openingBalance: details.customer.openingBalance ?? details.customer.currentDue,
      creditLimit: details.customer.creditLimit,
      notes: details.customer.notes || '',
    });
  }, [details, reset]);

  const mutation = useMutation({
    mutationFn: (values: CustomerFormValues) => customerApi.update(id!, values),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['customer-details', id] }),
        queryClient.invalidateQueries({ queryKey: ['routes'] }),
      ]);
      Alert.alert('Success', 'Customer profile updated successfully.');
      router.back();
    },
    onError: (error: any) => {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to update customer');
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

  if (isLoading || !details) {
    return (
      <View className="flex-1 bg-slate-50 justify-center items-center">
        <ActivityIndicator size="large" color="#F97316" />
        <Text className="text-slate-400 text-xs font-bold mt-3">Loading customer details...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title="Edit Customer" subtitle={details.customer.name} showBack={true} onBackPress={() => router.back()} />

      <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View className="bg-white border border-slate-100 p-5 rounded-[28px] mb-8">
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
            title={mutation.isPending ? 'Saving Profile...' : 'Save Customer Changes'}
            onPress={handleSubmit(onSubmit)}
            loading={mutation.isPending}
            className="mt-4"
          />
        </View>
      </ScrollView>
    </View>
  );
}
