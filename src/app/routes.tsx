import { MaterialCommunityIcons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, FlatList, Modal, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import AppButton from '../components/AppButton';
import AppCard from '../components/AppCard';
import AppHeader from '../components/AppHeader';
import AppInput from '../components/AppInput';
import { routeApi } from '../services/api/routeApi';
import { routeFormSchema, RouteFormValues } from '../validators/customerSchema';

export default function RoutesScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Add Route Modal State
  const [addVisible, setAddVisible] = useState(false);

  // Fetch routes with dynamic metrics (client count + pending dues sum)
  const {
    data: routes = [],
    isLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['routes'],
    queryFn: routeApi.list,
  });

  // React Hook Form for Route creation
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RouteFormValues>({
    resolver: zodResolver(routeFormSchema),
    defaultValues: {
      name: '',
      description: '',
    },
  });

  // Create Route Mutation
  const createMutation = useMutation({
    mutationFn: routeApi.create,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['routes'] });
      Alert.alert('Success', 'Delivery Route registered successfully.');
      setAddVisible(false);
      reset({ name: '', description: '' });
    },
    onError: (error: any) => {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to create route');
    },
  });

  const onSubmit = (values: RouteFormValues) => {
    createMutation.mutate(values);
  };

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader
        title="Delivery Routes"
        subtitle="Distribution sectors & logistics"
        showBack={true}
        onBackPress={() => router.back()}
        rightAction={
          <TouchableOpacity
            onPress={() => setAddVisible(true)}
            className="flex-row items-center bg-orange-50 border border-orange-100 px-3 py-1.5 rounded-xl"
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="plus" size={16} color="#F97316" className="mr-1" />
            <Text className="text-primary text-[10px] font-bold uppercase tracking-wider">New Route</Text>
          </TouchableOpacity>
        }
      />

      <View className="flex-1 p-4 pb-0">
        <FlatList
          data={routes}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isLoading || isRefetching} onRefresh={refetch} colors={["#F97316"]} />}
          ListEmptyComponent={
            <View className="items-center justify-center p-8 bg-white border border-slate-100 rounded-3xl mt-4">
              <MaterialCommunityIcons name="routes" size={40} color="#94A3B8" />
              <Text className="text-slate-700 text-sm font-bold mt-2">No delivery routes set up</Text>
              <Text className="text-slate-400 text-xs text-center mt-1">
                Routes allow delivery guys to filter invoicing and schedule payment collections easily.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <AppCard className="py-4 border border-slate-100/80 bg-white">
              <TouchableOpacity onPress={() => router.push(`/routes/${item.id}`)} activeOpacity={0.7} className="flex-1">
                {/* Header info */}
                <View className="flex-row justify-between items-start mb-2">
                  <View className="flex-1 mr-3">
                    <Text className="text-slate-800 text-sm font-extrabold leading-tight">
                      {item.name}
                    </Text>
                    {item.description ? (
                      <Text className="text-slate-400 text-[10px] font-semibold mt-1 leading-normal" numberOfLines={2}>
                        {item.description}
                      </Text>
                    ) : null}
                  </View>
                  <View className="bg-orange-50 px-2 py-0.5 rounded border border-orange-100">
                    <Text className="text-primary text-[9px] font-bold uppercase tracking-wider">
                      {item.customerCount} {item.customerCount === 1 ? 'Client' : 'Clients'}
                    </Text>
                  </View>
                </View>

                {/* Dues summary */}
                <View className="flex-row justify-between items-center mt-3 pt-3 border-t border-slate-50">
                  <Text className="text-slate-400 text-[9px] font-bold uppercase">
                    Outstanding Receivables
                  </Text>
                  <Text className={`text-xs font-black ${item.totalPendingDues > 0 ? 'text-rose-500' : 'text-slate-400'}`}>
                    ₹{item.totalPendingDues.toLocaleString('en-IN')}
                  </Text>
                </View>
              </TouchableOpacity>
            </AppCard>
          )}
        />
      </View>

      {/* Add Route Bottom Sheet Modal */}
      <Modal visible={addVisible} animationType="fade" transparent={true} onRequestClose={() => setAddVisible(false)}>
        <View className="flex-1 bg-black/50 items-center justify-center px-4">
          <View className="w-full max-w-md bg-white rounded-[28px] px-4 pt-6 pb-6">
            <View className="flex-row justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <View className="flex-row items-center">
                <MaterialCommunityIcons name="map-marker-path" size={22} color="#F97316" className="mr-2" />
                <Text className="text-slate-800 text-base font-extrabold">Register Delivery Route</Text>
              </View>
              <TouchableOpacity onPress={() => setAddVisible(false)} className="p-1 bg-slate-100 rounded-full">
                <MaterialCommunityIcons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Controller
              control={control}
              name="name"
              render={({ field: { onChange, value, onBlur } }) => (
                <AppInput
                  label="Route Network Name *"
                  placeholder="e.g. Highways North Sector"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={errors.name?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, value, onBlur } }) => (
                <AppInput
                  label="Coverage / Details (Optional)"
                  placeholder="e.g. Lanes 3 to 9, wholesale market complexes"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  multiline={true}
                  numberOfLines={2}
                  error={errors.description?.message}
                />
              )}
            />

            <AppButton
              title={createMutation.isPending ? 'Registering...' : 'Register Delivery Route'}
              onPress={handleSubmit(onSubmit)}
              loading={createMutation.isPending}
              className="mt-2 mb-4"
            />
          </View>
        </View>
      </Modal>

    </View>
  );
}
