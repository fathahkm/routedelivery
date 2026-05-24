import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import AppButton from '../../components/AppButton';
import AppHeader from '../../components/AppHeader';
import DueBadge from '../../components/DueBadge';
import LedgerItem from '../../components/LedgerItem';
import PaymentModal from '../../components/PaymentModal';
import { customerApi } from '../../services/api/customerApi';

export default function CustomerDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Modals & Tabs State
  const [activeTab, setActiveTab] = useState<'overview' | 'bills' | 'payments'>('overview');
  const [collectVisible, setCollectVisible] = useState(false);

  // Fetch Customer details via TanStack Query
  const {
    data: details,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['customer-details', id],
    queryFn: () => customerApi.getDetails(id!),
    enabled: !!id,
  });

  // Deactivate/Reactivate Customer Mutation
  const toggleActiveMutation = useMutation({
    mutationFn: (isActive: boolean) => customerApi.update(id!, { isActive }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['customer-details', id] }),
      ]);
      Alert.alert('Success', 'Status toggled successfully.');
    },
    onError: (error: any) => {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to toggle status');
    },
  });

  if (isLoading) {
    return (
      <View className="flex-1 bg-slate-50 justify-center items-center">
        <ActivityIndicator size="large" color="#F97316" />
        <Text className="text-slate-500 text-xs font-semibold mt-2">Loading customer ledger...</Text>
      </View>
    );
  }

  if (!details) {
    return (
      <View className="flex-1 bg-slate-50 justify-center items-center p-6">
        <MaterialCommunityIcons name="alert-circle" size={48} color="#EF4444" />
        <Text className="text-slate-800 text-base font-extrabold mt-3">Customer Not Found</Text>
        <Text className="text-slate-400 text-xs mt-1 text-center">
          The requested customer registry was removed or is inaccessible.
        </Text>
        <AppButton title="Go Back" onPress={() => router.back()} className="mt-4 px-6" />
      </View>
    );
  }

  const { customer, recentBills, recentPayments, ledgerEntries, metrics } = details;

  const handleToggleActive = () => {
    const nextState = !customer.isActive;
    Alert.alert(
      nextState ? 'Activate Client?' : 'Deactivate Client?',
      nextState
        ? 'Activating this client will allow logging deliveries and processing collections.'
        : 'Deactivating this client prevents placing new delivery bills, but pending dues remain active.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: nextState ? 'Activate' : 'Deactivate',
          onPress: () => toggleActiveMutation.mutate(nextState),
          style: nextState ? 'default' : 'destructive',
        },
      ]
    );
  };

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader
        title={customer.name}
        subtitle={customer.route?.name || 'Unassigned Route'}
        showBack={true}
        onBackPress={() => router.back()}
      />

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Balance credit metrics card */}
        <View className="p-4">
          <View className="bg-white border border-slate-100 rounded-[28px] p-5">
            {/* Top row with Route & Active Status */}
            <View className="flex-row justify-between items-center mb-3">
              <View className="flex-row items-center bg-slate-50 border border-slate-100 px-2.5 py-0.5 rounded-lg">
                <MaterialCommunityIcons name="map-marker-distance" size={12} color="#64748B" className="mr-1" />
                <Text className="text-slate-500 text-[10px] font-extrabold uppercase tracking-wide">
                  {customer.route?.name || 'No Route'}
                </Text>
              </View>

              <DueBadge due={customer.currentDue} creditLimit={customer.creditLimit} />
            </View>

            {/* Dues and Contact Grid */}
            <View className="flex-row justify-between items-end mt-2 pt-2 border-t border-slate-50">
              <View>
                <Text className="text-slate-400 text-[9px] font-bold uppercase tracking-wide">
                  Current Receivable
                </Text>
                <Text className="text-slate-800 text-2xl font-black mt-0.5">
                  ₹{customer.currentDue.toLocaleString('en-IN')}
                </Text>
              </View>

              <View className="items-end">
                <Text className="text-slate-400 text-[9px] font-bold uppercase tracking-wide">
                  Credit Limit
                </Text>
                <Text className="text-slate-600 text-sm font-extrabold mt-0.5">
                  ₹{customer.creditLimit.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            {/* Available credit progress indicator */}
            <View className="mt-4 pt-3 border-t border-slate-50 flex-row justify-between items-center">
              <View className="flex-row items-center">
                <MaterialCommunityIcons name="wallet-outline" size={14} color="#64748B" />
                <Text className="text-slate-500 text-[10px] font-semibold ml-1">Available Credit Limit</Text>
              </View>
              <Text className="text-emerald-600 text-xs font-bold">
                ₹{metrics.availableCredit.toLocaleString('en-IN')}
              </Text>
            </View>

            <View className="mt-2 pt-2 border-t border-slate-50 flex-row justify-between items-center">
              <Text className="text-slate-500 text-[10px] font-semibold uppercase tracking-wide">Opening Due</Text>
              <Text className="text-slate-700 text-xs font-bold">
                ₹{((customer as any).openingBalance ?? customer.currentDue).toLocaleString('en-IN')}
              </Text>
            </View>

            {/* Store Notes */}
            {customer.notes ? (
              <View className="mt-4 bg-amber-50 border border-amber-100/50 rounded-xl p-3.5 flex-row">
                <MaterialCommunityIcons name="notebook-outline" size={14} color="#D97706" className="mr-2 mt-0.5" />
                <Text className="text-amber-800 text-[10px] leading-relaxed font-semibold italic flex-1">
                  "{customer.notes}"
                </Text>
              </View>
            ) : null}
          </View>

          {/* Quick Actions Panel */}
          <View className="flex-row justify-between mt-4">
            {/* Create Bill */}
            {customer.isActive && (
              <TouchableOpacity
                onPress={() => router.push({ pathname: '/billing', params: { customerId: customer.id } })}
                className="w-[31%] bg-white border border-slate-100 py-3 rounded-2xl items-center"
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons name="cart-plus" size={18} color="#F97316" />
                <Text className="text-slate-700 text-[9px] font-bold uppercase mt-1">Create Invoice</Text>
              </TouchableOpacity>
            )}

            {/* Collect Payment */}
            {customer.isActive && customer.currentDue > 0 && (
              <TouchableOpacity
                onPress={() => setCollectVisible(true)}
                className="w-[31%] bg-orange-50 border border-orange-100 py-3 rounded-2xl items-center"
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons name="cash-multiple" size={18} color="#F97316" />
                <Text className="text-primary text-[9px] font-bold uppercase mt-1">Collect cash</Text>
              </TouchableOpacity>
            )}

            {/* Edit Profile */}
            <TouchableOpacity
              onPress={() => router.push(`/customers/${customer.id}/edit`)}
              className="w-[31%] bg-white border border-slate-100 py-3 rounded-2xl items-center"
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="account-edit" size={18} color="#64748B" />
              <Text className="text-slate-600 text-[9px] font-bold uppercase mt-1">Edit Client</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tab Selection */}
        <View className="px-4 mt-2">
          <View className="flex-row bg-slate-100/80 p-1 rounded-xl">
            {(['overview', 'bills', 'payments'] as const).map((tab) => (
              <TouchableOpacity
                key={tab}
                onPress={() => setActiveTab(tab)}
                className={`flex-1 py-2 rounded-lg items-center ${
                  activeTab === tab ? 'bg-white border-b border-slate-100' : ''
                }`}
                activeOpacity={0.8}
              >
                <Text
                  className={`text-[10px] font-bold uppercase tracking-wider ${
                    activeTab === tab ? 'text-slate-800' : 'text-slate-400'
                  }`}
                >
                  {tab === 'overview' ? 'Ledger Overview' : tab === 'bills' ? 'Recent Bills' : 'Collections'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Dynamic Tab Contents */}
        <View className="p-4">
          {activeTab === 'overview' && (
            <View>
              {/* Ledger Summary */}
              <View className="bg-white border border-slate-100 rounded-3xl p-4 mb-4">
                <Text className="text-slate-800 text-xs font-extrabold mb-3">Lifetime Credit Aggregates</Text>
                <View className="flex-row justify-between mb-2">
                  <Text className="text-slate-500 text-xs font-semibold">Total Purchases (Debit)</Text>
                  <Text className="text-slate-700 text-xs font-bold">₹{metrics.totalPurchases.toLocaleString('en-IN')}</Text>
                </View>
                <View className="flex-row justify-between mb-2">
                  <Text className="text-slate-500 text-xs font-semibold">Total Collections (Credit)</Text>
                  <Text className="text-slate-700 text-xs font-bold text-emerald-600">₹{metrics.totalPayments.toLocaleString('en-IN')}</Text>
                </View>
                <View className="flex-row justify-between border-t border-slate-100 pt-2 mt-2">
                  <Text className="text-slate-600 text-xs font-bold">Outstanding Ledger Balance</Text>
                  <Text className="text-slate-800 text-xs font-black">₹{metrics.outstandingBalance.toLocaleString('en-IN')}</Text>
                </View>
              </View>

              {/* Ledger Timeline entries (Short preview list) */}
              <View className="flex-row justify-between items-center mb-3">
                <Text className="text-slate-800 text-xs font-extrabold">Recent Ledger Timeline</Text>
                <TouchableOpacity onPress={() => router.push(`/customers/${customer.id}/ledger`)} className="flex-row items-center">
                  <Text className="text-primary text-[10px] font-bold uppercase mr-1">View Full Ledger</Text>
                  <MaterialCommunityIcons name="arrow-right" size={10} color="#F97316" />
                </TouchableOpacity>
              </View>

              {ledgerEntries.length === 0 ? (
                <View className="bg-white border border-slate-100 rounded-2xl p-6 items-center">
                  <MaterialCommunityIcons name="swap-horizontal" size={24} color="#94A3B8" />
                  <Text className="text-slate-400 text-xs font-semibold mt-1">No ledger logs recorded</Text>
                </View>
              ) : (
                ledgerEntries.slice(0, 5).map((entry) => <LedgerItem key={entry.id} entry={entry} />)
              )}
            </View>
          )}

          {activeTab === 'bills' && (
            <View>
              <Text className="text-slate-800 text-xs font-extrabold mb-3">Invoiced Delivery Bills</Text>
              {recentBills.length === 0 ? (
                <View className="bg-white border border-slate-100 rounded-2xl p-6 items-center">
                  <MaterialCommunityIcons name="receipt" size={24} color="#94A3B8" />
                  <Text className="text-slate-400 text-xs font-semibold mt-1">No invoices registered</Text>
                </View>
              ) : (
                recentBills.map((bill) => (
                  <View key={bill.id} className="bg-white border border-slate-100 p-3.5 rounded-2xl mb-3 flex-row justify-between items-center">
                    <View>
                      <Text className="text-slate-800 text-xs font-bold">Bill Reference: #{bill.id.slice(-6).toUpperCase()}</Text>
                      <Text className="text-slate-400 text-[9px] mt-0.5">
                        {new Date(bill.bill_date).toLocaleDateString('en-IN')}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-xs font-extrabold text-slate-800">₹{bill.total_amount.toLocaleString('en-IN')}</Text>
                      <View className={`px-1.5 py-0.5 rounded mt-1 ${bill.status === 'PAID' ? 'bg-emerald-50' : 'bg-rose-50'}`}>
                        <Text className={`text-[8px] font-bold ${bill.status === 'PAID' ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {bill.status}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}

          {activeTab === 'payments' && (
            <View>
              <Text className="text-slate-800 text-xs font-extrabold mb-3">Collection Payments Logs</Text>
              {recentPayments.length === 0 ? (
                <View className="bg-white border border-slate-100 rounded-2xl p-6 items-center">
                  <MaterialCommunityIcons name="cash-check" size={24} color="#94A3B8" />
                  <Text className="text-slate-400 text-xs font-semibold mt-1">No cash collections logged</Text>
                </View>
              ) : (
                recentPayments.map((p) => (
                  <View key={p.id} className="bg-white border border-slate-100 p-3.5 rounded-2xl mb-3 flex-row justify-between items-center">
                    <View>
                      <Text className="text-slate-800 text-xs font-bold">Collected: ₹{p.amount.toLocaleString('en-IN')}</Text>
                      <Text className="text-slate-400 text-[9px] mt-0.5">
                        {p.paymentMethod} on {new Date(p.paymentDate).toLocaleDateString('en-IN')}
                      </Text>
                    </View>
                    {p.notes ? (
                      <View className="bg-slate-50 px-2 py-1 rounded max-w-[150px]">
                        <Text className="text-slate-500 text-[8px] font-medium" numberOfLines={1}>
                          {p.notes}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ))
              )}
            </View>
          )}
        </View>

        {/* Deactivation Toggle Button */}
        <View className="px-4 mt-2">
          <TouchableOpacity
            onPress={handleToggleActive}
            className={`border rounded-2xl py-3 items-center flex-row justify-center ${
              customer.isActive
                ? 'bg-rose-50/50 border-rose-100'
                : 'bg-emerald-50/50 border-emerald-100'
            }`}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name={customer.isActive ? 'account-remove-outline' : 'account-check-outline'}
              size={18}
              color={customer.isActive ? '#EF4444' : '#10B981'}
              className="mr-2"
            />
            <Text className={`text-xs font-bold ${customer.isActive ? 'text-rose-600' : 'text-emerald-600'}`}>
              {customer.isActive ? 'Deactivate Client Account' : 'Reactivate Client Account'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Cash collector overlay */}
      <PaymentModal
        visible={collectVisible}
        onClose={() => setCollectVisible(false)}
        customerId={customer.id}
        customerName={customer.name}
        currentDue={customer.currentDue}
        onSuccess={refetch}
      />
    </View>
  );
}
