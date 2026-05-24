import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppHeader from '../../components/AppHeader';
import CustomerCard from '../../components/CustomerCard';
import SearchBar from '../../components/SearchBar';
import FloatingActionButton from '../../components/FloatingActionButton';
import PaymentModal from '../../components/PaymentModal';
import { customerApi, CustomerSummary } from '../../services/api/customerApi';
import { routeApi } from '../../services/api/routeApi';

import EmptyState from '../../components/EmptyState';

export default function CustomersScreen() {
  const router = useRouter();

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [pendingOnly, setPendingOnly] = useState(false);

  // Payment Collection Modal State
  const [collectModalVisible, setCollectModalVisible] = useState(false);
  const [paymentCustomer, setPaymentCustomer] = useState<CustomerSummary | null>(null);

  // Fetch Routes for Filtering
  const { data: routes = [] } = useQuery({
    queryKey: ['routes'],
    queryFn: routeApi.list,
  });

  // Fetch Customers with Active Filters
  const {
    data: customers = [],
    isLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['customers', { search, route: selectedRouteId, pendingOnly }],
    queryFn: () =>
      customerApi.list({
        search: search || undefined,
        route: selectedRouteId || undefined,
        pendingOnly: pendingOnly || undefined,
      }),
  });

  const handleOpenPayment = (customer: CustomerSummary) => {
    setPaymentCustomer(customer);
    setCollectModalVisible(true);
  };

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title="Customers & Routes" subtitle="Receivable ledger accounts & collections" />

      {/* Filtering and Search Section */}
      <View className="p-4 pb-2">
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search by customer name, store, or phone..."
          className="mb-3.5"
        />

        {/* Dynamic Route Sliding Selector */}
        <View className="mb-2">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
            <TouchableOpacity
              onPress={() => setSelectedRouteId(null)}
              className={`px-4 py-2 rounded-xl mr-2.5 border ${
                selectedRouteId === null
                  ? 'bg-primary border-primary'
                  : 'bg-white border-slate-200'
              }`}
              activeOpacity={0.7}
            >
              <Text
                className={`text-xs font-extrabold ${
                  selectedRouteId === null ? 'text-white' : 'text-slate-500'
                }`}
              >
                All Routes
              </Text>
            </TouchableOpacity>

            {routes.map((route) => {
              const isSelected = selectedRouteId === route.id;
              return (
                <TouchableOpacity
                  key={route.id}
                  onPress={() => setSelectedRouteId(route.id)}
                  className={`px-4 py-2 rounded-xl mr-2.5 border flex-row items-center ${
                    isSelected
                      ? 'bg-primary border-primary'
                      : 'bg-white border-slate-200'
                  }`}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons
                    name="map-marker-distance"
                    size={12}
                    color={isSelected ? '#FFFFFF' : '#64748B'}
                    className="mr-1.5"
                  />
                  <Text
                    className={`text-xs font-extrabold ${
                      isSelected ? 'text-white' : 'text-slate-500'
                    }`}
                  >
                    {route.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Credit Dues Status Filter Row */}
        <View className="flex-row justify-between items-center mt-1 pb-1">
          <TouchableOpacity
            onPress={() => setPendingOnly(!pendingOnly)}
            className={`flex-row items-center px-3 py-1.5 rounded-lg border ${
              pendingOnly
                ? 'bg-rose-50 border-rose-100'
                : 'bg-white border-slate-200'
            }`}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name={pendingOnly ? 'checkbox-marked' : 'checkbox-blank-outline'}
              size={16}
              color={pendingOnly ? '#EF4444' : '#64748B'}
              className="mr-1.5"
            />
            <Text
              className={`text-[10px] font-extrabold uppercase tracking-wide ${
                pendingOnly ? 'text-rose-600' : 'text-slate-500'
              }`}
            >
              Outstanding Dues Only
            </Text>
          </TouchableOpacity>

          <Text className="text-slate-400 text-[10px] font-bold">
            Showing {customers.length} Accounts
          </Text>
        </View>
      </View>

      {/* Customers List */}
      <FlatList
        data={customers}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: 90 }}
        refreshControl={<RefreshControl refreshing={isLoading || isRefetching} onRefresh={refetch} colors={['#F97316']} tintColor="#F97316" />}
        ListEmptyComponent={
          <EmptyState
            icon="account-multiple-outline"
            title="No Customers Found"
            description="Could not find any accounts matching search keywords or route parameters. Register a customer to start."
            actionTitle="Register Customer"
            onActionPress={() => router.push('/customers/add')}
          />
        }
        renderItem={({ item }) => (
          <CustomerCard
            customer={item}
            onPress={() => router.push(`/customers/${item.id}`)}
            onCollectPress={() => handleOpenPayment(item)}
          />
        )}
      />

      {/* Add Customer FAB */}
      <FloatingActionButton
        icon="account-plus"
        onPress={() => router.push('/customers/add')}
      />

      {/* Collection Payment Modal */}
      {paymentCustomer && (
        <PaymentModal
          visible={collectModalVisible}
          onClose={() => {
            setCollectModalVisible(false);
            setPaymentCustomer(null);
          }}
          customerId={paymentCustomer.id}
          customerName={paymentCustomer.name}
          currentDue={paymentCustomer.currentDue}
          onSuccess={refetch}
        />
      )}
    </View>
  );
}
