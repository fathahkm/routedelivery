import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, Text, View, TouchableOpacity, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AmountRow from '../../components/AmountRow';
import AppCard from '../../components/AppCard';
import AppHeader from '../../components/AppHeader';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import AppButton from '../../components/AppButton';
import { billApi } from '../../services/api/billApi';
import printerService from '../../services/printerService';
import { usePrinterStore } from '../../store/printerStore';
import PrinterConnectionModal from '../../components/PrinterConnectionModal';

export default function BillDetailsScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const billId = params.id;
  const [printerModalVisible, setPrinterModalVisible] = useState(false);

  const connectedPrinter = usePrinterStore((state) => state.connectedPrinter);

  const { data, isLoading } = useQuery({
    queryKey: ['bill-details', billId],
    queryFn: () => billApi.getDetails(billId),
    enabled: !!billId,
  });

  const handleReprint = async () => {
    if (!data) return;

    // Check if printer is connected
    if (!printerService.isPrinterConnected()) {
      Alert.alert(
        'Printer Offline',
        'Your Bluetooth thermal printer is not connected. Connect now?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Pair Printer', onPress: () => setPrinterModalVisible(true) },
        ]
      );
      return;
    }

    try {
      // Map backend products and quantities to match printer service format
      const printerItems = data.items.map((item) => {
        const prodName = typeof item.product === 'object' ? (item.product as any).name : 'Product';
        const prodSku = typeof item.product === 'object' ? (item.product as any).sku : '';
        const prodId = typeof item.product === 'object' ? (item.product as any).id : String(item.product);
        return {
          product: {
            id: prodId,
            name: prodName,
            sku: prodSku,
            sellingPrice: item.sellingPrice,
            purchasePrice: 0,
            currentStock: 0,
            lowStockThreshold: 0,
            isActive: true
          },
          quantity: item.quantity,
          sellingPrice: item.sellingPrice,
        };
      });

      const receiptText = printerService.formatReceipt({
        shopName: 'SPEEDY DISTRIBUTORS',
        shopPhone: '9876543210',
        billNumber: data.billNumber,
        date: new Date(data.createdAt),
        customerName: data.customer.name,
        routeName: data.customer.route?.name || 'General Route',
        items: printerItems,
        subtotal: data.subtotal,
        discount: data.discount,
        total: data.totalAmount,
        paid: data.paidAmount,
        due: data.dueAmount,
        previousBalance: data.customer.currentDue - data.dueAmount, // Running due before this invoice
      });

      const success = await printerService.printRaw(receiptText);
      if (success) {
        Alert.alert('Reprint Success', 'Receipt successfully transmitted to thermal printer.');
      } else {
        Alert.alert('Print Error', 'Failed to communicate with printer terminal.');
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to print receipt.');
    }
  };

  if (isLoading || !data) {
    return (
      <View className="flex-1 bg-slate-50">
        <AppHeader title="Bill Details" subtitle="Loading invoice info" showBack={true} />
        <LoadingSpinner message="Fetching delivery bill..." />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader
        title="Bill Invoice Details"
        subtitle={data.billNumber}
        showBack={true}
        rightAction={
          <TouchableOpacity
            onPress={() => setPrinterModalVisible(true)}
            className={`px-3 py-1.5 rounded-full border flex-row items-center justify-center ${
              connectedPrinter ? 'bg-emerald-50 border-emerald-100' : 'bg-orange-50 border-orange-100'
            }`}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name={connectedPrinter ? 'printer-check' : 'printer-wireless'}
              size={13}
              color={connectedPrinter ? '#10B981' : '#F97316'}
            />
            <Text
              className={`text-[9px] font-extrabold ml-1.5 uppercase ${
                connectedPrinter ? 'text-emerald-700' : 'text-primary'
              }`}
            >
              {connectedPrinter ? 'Online' : 'Offline'}
            </Text>
          </TouchableOpacity>
        }
      />

      <ScrollView className="flex-1 px-4 pt-4" showsVerticalScrollIndicator={false}>
        {/* Customer & Route Details */}
        <AppCard>
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-slate-800 text-sm font-extrabold">{data.customer.name}</Text>
            <StatusBadge status={data.paymentStatus === 'PAID' ? 'Paid' : data.paymentStatus === 'PARTIAL' ? 'Partially Paid' : 'Pending'} />
          </View>
          <View className="flex-row items-center mb-1.5">
            <MaterialCommunityIcons name="phone" size={13} color="#94A3B8" className="mr-1.5" />
            <Text className="text-slate-500 text-xs font-semibold">{data.customer.phone}</Text>
          </View>
          <View className="flex-row items-center mb-1.5">
            <MaterialCommunityIcons name="map-marker-outline" size={13} color="#94A3B8" className="mr-1.5" />
            <Text className="text-slate-500 text-xs font-semibold">
              Route: {data.customer.route?.name || 'General Route'}
            </Text>
          </View>
          {data.customer.address && (
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="home-outline" size={13} color="#94A3B8" className="mr-1.5" />
              <Text className="text-slate-500 text-xs font-semibold">{data.customer.address}</Text>
            </View>
          )}
        </AppCard>

        {/* Invoice Meta */}
        <AppCard>
          <View className="flex-row justify-between mb-2">
            <Text className="text-slate-400 text-[10px] font-bold uppercase">Invoice No:</Text>
            <Text className="text-slate-800 text-xs font-bold">{data.billNumber}</Text>
          </View>
          <View className="flex-row justify-between mb-2">
            <Text className="text-slate-400 text-[10px] font-bold uppercase">Billing Date:</Text>
            <Text className="text-slate-800 text-xs font-bold">
              {new Date(data.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
          </View>
          {data.createdBy && (
            <View className="flex-row justify-between">
              <Text className="text-slate-400 text-[10px] font-bold uppercase">Created By:</Text>
              <Text className="text-slate-800 text-xs font-bold">{(data.createdBy as any).name}</Text>
            </View>
          )}
        </AppCard>

        {/* Billed Items List */}
        <AppCard>
          <Text className="text-slate-700 text-xs font-extrabold uppercase tracking-wider mb-3">
            Billed Items
          </Text>
          {data.items.map((item, idx) => {
            const prodName = typeof item.product === 'object' ? (item.product as any).name : 'Product';
            const prodSku = typeof item.product === 'object' ? (item.product as any).sku : '';
            return (
              <View key={idx} className="border-b border-slate-100 pb-2 mb-2 last:border-b-0 last:pb-0 last:mb-0">
                <View className="flex-row justify-between">
                  <Text className="text-slate-800 text-xs font-bold leading-tight flex-1 mr-2">{prodName}</Text>
                  <Text className="text-slate-800 text-xs font-extrabold">₹{item.subtotal.toFixed(0)}</Text>
                </View>
                <View className="flex-row justify-between mt-1">
                  <Text className="text-slate-400 text-[10px] font-semibold">SKU: {prodSku || 'N/A'}</Text>
                  <Text className="text-slate-500 text-[10px] font-semibold">
                    ₹{item.sellingPrice.toFixed(0)} x {item.quantity}
                  </Text>
                </View>
              </View>
            );
          })}
        </AppCard>

        {/* Totals Summary */}
        <AppCard>
          <Text className="text-slate-700 text-xs font-extrabold uppercase tracking-wider mb-2">
            Invoice Totals
          </Text>
          <AmountRow label="Subtotal" value={`₹${data.subtotal.toFixed(0)}`} />
          {data.discount > 0 && (
            <AmountRow label="Discount" value={`-₹${data.discount.toFixed(0)}`} />
          )}
          <AmountRow label="Grand Total" value={`₹${data.totalAmount.toFixed(0)}`} emphasize />
          <AmountRow label="Cash Collected" value={`₹${data.paidAmount.toFixed(0)}`} />
          <AmountRow label="Outstanding Due" value={`₹${data.dueAmount.toFixed(0)}`} emphasize={data.dueAmount > 0} />
          
          <View className="border-t border-slate-100 mt-2 pt-2 flex-row justify-between items-center">
            <Text className="text-slate-500 text-[10px] font-bold uppercase">Store Pending Balance:</Text>
            <Text className="text-slate-800 text-xs font-extrabold">₹{data.customer.currentDue.toFixed(0)}</Text>
          </View>
        </AppCard>

        {/* Notes Section */}
        {data.notes && (
          <AppCard>
            <Text className="text-slate-700 text-xs font-extrabold uppercase tracking-wider mb-1">
              Billing Remarks
            </Text>
            <Text className="text-slate-600 text-xs font-medium leading-relaxed">{data.notes}</Text>
          </AppCard>
        )}

        {/* Print Receipt Action */}
        <AppButton
          title="Print Thermal Receipt"
          onPress={handleReprint}
          variant="primary"
          size="lg"
          icon="printer"
          className="mb-8 mt-2"
          style={{ boxShadow: '0 4px 14px rgba(249, 115, 22, 0.25)' } as any}
        />
      </ScrollView>

      {/* Printer Modal connection configure */}
      <PrinterConnectionModal
        visible={printerModalVisible}
        onClose={() => setPrinterModalVisible(false)}
      />
    </View>
  );
}
