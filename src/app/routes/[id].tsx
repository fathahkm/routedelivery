import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import AmountCard from '../../components/AmountCard';
import AppButton from '../../components/AppButton';
import AppCard from '../../components/AppCard';
import AppHeader from '../../components/AppHeader';
import LoadingSpinner from '../../components/LoadingSpinner';
import SectionHeader from '../../components/SectionHeader';
import { routeApi } from '../../services/api/routeApi';

export default function RouteDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const routeId = params.id;

  const { data, isLoading } = useQuery({
    queryKey: ['route-details', routeId],
    queryFn: () => routeApi.getDetails(routeId),
    enabled: !!routeId,
  });

  if (isLoading) {
    return (
      <View className="flex-1 bg-slate-50">
        <AppHeader title="Route Details" subtitle="Loading route network" showBack={true} />
        <LoadingSpinner message="Loading route details..." />
      </View>
    );
  }

  if (!data) {
    return (
      <View className="flex-1 bg-slate-50 justify-center items-center p-6">
        <MaterialCommunityIcons name="map-marker-off-outline" size={48} color="#EF4444" />
        <Text className="text-slate-800 text-base font-extrabold mt-3">Route Not Found</Text>
        <Text className="text-slate-400 text-xs mt-1 text-center">
          The requested route is unavailable or has been removed.
        </Text>
        <AppButton title="Go Back" onPress={() => router.back()} className="mt-4 px-6" />
      </View>
    );
  }

  const { route, customers, totalPendingDues } = data;

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title={route.name} subtitle={route.description || 'Delivery sector'} showBack={true} />

      <View className="flex-1 px-4 pt-4">
        <AppCard className="mb-4">
          <View className="flex-row justify-between items-start">
            <View className="flex-1 mr-3">
              <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                Route Overview
              </Text>
              <Text className="text-slate-800 text-sm font-extrabold mt-1">
                {route.description || 'No description provided'}
              </Text>
            </View>
            <View className="bg-orange-50 px-2 py-0.5 rounded border border-orange-100">
              <Text className="text-primary text-[9px] font-bold uppercase tracking-wider">
                {route.isActive ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </View>

          <View className="flex-row gap-3 mt-4">
            <AmountCard
              label="Clients"
              value={`${customers.length}`}
              tone="neutral"
            />
            <AmountCard
              label="Pending"
              value={`₹${totalPendingDues.toLocaleString('en-IN')}`}
              tone="warning"
            />
          </View>
        </AppCard>

        <SectionHeader title="Assigned Clients" subtitle={`${customers.length} customer(s) on this route`} />

        {customers.length === 0 ? (
          <AppCard>
            <Text className="text-slate-500 text-xs font-semibold">No customers assigned.</Text>
          </AppCard>
        ) : (
          <View>
            {customers.map((item) => (
              <AppCard key={item.id} className="mb-3">
                <View className="flex-row justify-between items-center">
                  <TouchableOpacity
                    onPress={() => router.push(`/customers/${item.id}`)}
                    activeOpacity={0.7}
                    className="flex-1 mr-3"
                  >
                    <Text className="text-slate-800 text-xs font-bold leading-tight">
                      {item.name}
                    </Text>
                    <Text className="text-slate-400 text-[9px] mt-0.5">
                      📞 {item.phone}
                    </Text>
                    {item.address ? (
                      <Text className="text-slate-500 text-[9px] mt-0.5" numberOfLines={1}>
                        {item.address}
                      </Text>
                    ) : null}
                  </TouchableOpacity>

                  <View className="items-end">
                    <Text className="text-[8px] font-bold text-slate-400 uppercase">Due</Text>
                    <Text className={`text-xs font-bold ${item.currentDue > 0 ? 'text-rose-500' : 'text-slate-500'}`}>
                      ₹{item.currentDue.toLocaleString('en-IN')}
                    </Text>
                    {item.isActive ? (
                      <TouchableOpacity
                        onPress={() => router.push({ pathname: '/billing', params: { customerId: item.id } })}
                        className="mt-2 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg"
                        activeOpacity={0.75}
                      >
                        <Text className="text-slate-700 text-[9px] font-bold uppercase tracking-wider">
                          Invoice
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              </AppCard>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}
