import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    FlatList,
    Modal,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import AppButton from '../../components/AppButton';
import AppHeader from '../../components/AppHeader';
import AppInput from '../../components/AppInput';
import { billApi } from '../../services/api/billApi';
import { customerApi } from '../../services/api/customerApi';
import { routeApi } from '../../services/api/routeApi';
import printerService from '../../services/printerService';
import { useBillingStore } from '../../store/billingStore';
import { useDataStore } from '../../store/dataStore';
import { usePrinterStore } from '../../store/printerStore';
import type { Customer, Route } from '../../types';

export default function BillingCheckoutScreen() {
  const router = useRouter();
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [customerSelectVisible, setCustomerSelectVisible] = useState(false);
  const [quantityDrafts, setQuantityDrafts] = useState<Record<string, string>>({});

  const { customers: localCustomers, routes: localRoutes, addBill } = useDataStore();
  const {
    cartItems,
    selectedCustomer,
    discount,
    paymentMethod,
    paidAmount,
    notes,
    updateQuantity,
    updatePrice,
    setSelectedCustomer,
    setDiscount,
    setPaymentMethod,
    setPaidAmount,
    setNotes,
    clearCart,
    getCartTotal,
    getFinalTotal,
  } = useBillingStore();

  const connectedPrinter = usePrinterStore((state) => state.connectedPrinter);

  const { data: webCustomers = [] } = useQuery({
    queryKey: ['checkout-customers'],
    queryFn: () => customerApi.list(),
    enabled: Platform.OS === 'web',
  });

  const { data: webRoutes = [] } = useQuery({
    queryKey: ['checkout-routes'],
    queryFn: routeApi.list,
    enabled: Platform.OS === 'web',
  });

  const customers: Customer[] = useMemo(() => {
    if (Platform.OS !== 'web') {
      return localCustomers;
    }

    return webCustomers.map((customer) => ({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      route_id: customer.route?.id || '',
      due_amount: customer.currentDue,
    }));
  }, [localCustomers, webCustomers]);

  const routes: Route[] = useMemo(() => {
    if (Platform.OS !== 'web') {
      return localRoutes;
    }

    return webRoutes.map((route) => ({
      id: route.id,
      name: route.name,
      description: route.description || '',
    }));
  }, [localRoutes, webRoutes]);

  const filteredCustomers = customers.filter(
    (customer) =>
      (selectedRouteId === null || customer.route_id === selectedRouteId) &&
      (customer.name.toLowerCase().includes(customerSearchQuery.toLowerCase()) ||
        customer.phone.includes(customerSearchQuery))
  );

  useEffect(() => {
    setQuantityDrafts((currentDrafts) => {
      const nextDrafts: Record<string, string> = {};

      for (const item of cartItems) {
        const currentDraft = currentDrafts[item.product.id];
        nextDrafts[item.product.id] =
          currentDraft !== undefined && currentDraft.trim().length > 0
            ? currentDraft
            : String(item.quantity);
      }

      return nextDrafts;
    });
  }, [cartItems]);

  const commitQuantityDraft = (productId: string, fallbackQuantity: number) => {
    const draftValue = quantityDrafts[productId] ?? String(fallbackQuantity);
    const parsedQuantity = Number.parseInt(draftValue, 10);

    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setQuantityDrafts((currentDrafts) => ({
        ...currentDrafts,
        [productId]: String(fallbackQuantity),
      }));
      return;
    }

    const errorMessage = updateQuantity(productId, parsedQuantity);
    if (errorMessage) {
      Alert.alert('Quantity Control', errorMessage);
      setQuantityDrafts((currentDrafts) => ({
        ...currentDrafts,
        [productId]: String(fallbackQuantity),
      }));
      return;
    }

    setQuantityDrafts((currentDrafts) => ({
      ...currentDrafts,
      [productId]: String(parsedQuantity),
    }));
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0) {
      Alert.alert('Empty Cart', 'Please add at least one product to the cart.');
      return;
    }

    if (!selectedCustomer) {
      Alert.alert('Customer Required', 'Please select a customer before checkout.');
      return;
    }

    const billId = 'BILL-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
    const today = new Date().toISOString().split('T')[0];
    const total = getFinalTotal();

    let status: 'Paid' | 'Pending' | 'Partially Paid' = 'Paid';
    if (paymentMethod === 'Credit') {
      status = 'Pending';
    } else if (paidAmount < total && paidAmount > 0) {
      status = 'Partially Paid';
    } else if (paidAmount === 0) {
      status = 'Pending';
    }

    const newBill = {
      id: billId,
      customer_id: selectedCustomer.id,
      bill_date: today,
      total_amount: total,
      discount,
      paid_amount: paymentMethod === 'Credit' ? 0 : paidAmount,
      payment_method: paymentMethod,
      status,
    };

    const newBillItems = cartItems.map((item) => ({
      product: item.product.id,
      quantity: item.quantity,
      sellingPrice: item.sellingPrice,
    }));

    try {
      if (Platform.OS === 'web') {
        await billApi.create({
          billNumber: billId,
          customer: selectedCustomer.id,
          items: newBillItems,
          discount,
          paidAmount: paymentMethod === 'Credit' ? 0 : paidAmount,
          notes: notes || undefined,
        });
      } else {
        await addBill(newBill as any, newBillItems as any);
      }

      const routeObj = routes.find((route) => route.id === selectedCustomer.route_id);
      const formattedItems = cartItems.map((item) => ({
        product: {
          id: item.product.id,
          name: item.product.name,
          sku: item.product.code,
          currentStock: item.product.stock,
          sellingPrice: item.sellingPrice,
          purchasePrice: item.product.purchase_price,
          lowStockThreshold: item.product.min_stock,
          isActive: true,
        },
        quantity: item.quantity,
        sellingPrice: item.sellingPrice,
      }));

      const receiptText = printerService.formatReceipt({
        shopName: 'SPEEDY DISTRIBUTORS',
        shopPhone: '9876543210',
        billNumber: billId,
        date: new Date(),
        customerName: selectedCustomer.name,
        routeName: routeObj ? routeObj.name : 'General Route',
        items: formattedItems,
        subtotal: getCartTotal(),
        discount,
        total,
        paid: newBill.paid_amount,
        due: total - newBill.paid_amount,
        previousBalance: selectedCustomer.due_amount,
      });

      let printed = false;
      if (printerService.isPrinterConnected()) {
        printed = await printerService.printRaw(receiptText);
      }

      Alert.alert(
        'Billing Success',
        `Invoice ${billId} generated successfully!\n\n` +
          (printed
            ? 'Thermal receipt printed successfully!'
            : connectedPrinter
              ? 'Failed to print, check connection.'
              : 'Printer offline. Bluetooth receipt skipped.'),
        [
          {
            text: 'OK',
            onPress: () => {
              clearCart();
              router.back();
            },
          },
          {
            text: 'Pair Printer',
            style: 'default',
            onPress: () => {
              clearCart();
              router.push('/settings');
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save billing.');
    }
  };

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title="Checkout" subtitle="Finalize delivery bill" showBack={true} onBackPress={() => router.back()} />

      <ScrollView className="flex-1 p-4 pb-6" showsVerticalScrollIndicator={false}>
        <View className="bg-white rounded-[28px] border border-slate-100 p-4 mb-4 shadow-sm">
          <Text className="text-slate-500 text-[9px] font-black uppercase tracking-[0.22em]">Checkout Summary</Text>
          <Text className="text-slate-900 text-2xl font-black mt-1">₹{getFinalTotal().toFixed(0)}</Text>
          <Text className="text-slate-400 text-[10px] mt-1">Review cart, select customer, and complete billing.</Text>
        </View>

        <View className="bg-white rounded-[28px] border border-slate-100 p-4 mb-4 shadow-sm">
          <Text className="text-slate-600 text-xs font-bold mb-2 ml-1">Cart Items Review</Text>
          {cartItems.map((item) => (
            <View key={item.product.id} className="bg-slate-50 border border-slate-100 p-3 rounded-xl mb-2">
              <View className="flex-row justify-between items-center mb-2.5">
                <View className="flex-1 mr-3">
                  <Text className="text-slate-800 text-xs font-bold leading-tight">{item.product.name}</Text>
                  <Text className="text-slate-400 text-[10px] mt-0.5 font-semibold">
                    SKU: {item.product.code} | Total: ₹{(item.sellingPrice * item.quantity).toFixed(0)}
                  </Text>
                </View>

                <View className="flex-row items-center">
                  <TouchableOpacity
                    onPress={() => updateQuantity(item.product.id, item.quantity - 1)}
                    className="w-7 h-7 bg-white border border-slate-200 rounded-lg justify-center items-center"
                    activeOpacity={0.7}
                  >
                    <MaterialCommunityIcons name="minus" size={14} color="#64748B" />
                  </TouchableOpacity>
                  <View className="mx-2 w-16">
                    <TextInput
                      value={quantityDrafts[item.product.id] ?? String(item.quantity)}
                      onChangeText={(value) =>
                        setQuantityDrafts((currentDrafts) => ({
                          ...currentDrafts,
                          [item.product.id]: value.replace(/[^0-9]/g, ''),
                        }))
                      }
                      onBlur={() => commitQuantityDraft(item.product.id, item.quantity)}
                      onSubmitEditing={() => commitQuantityDraft(item.product.id, item.quantity)}
                      keyboardType="number-pad"
                      returnKeyType="done"
                      textAlign="center"
                      className="text-slate-800 text-xs font-bold border border-slate-200 rounded-lg bg-white py-1.5 px-2"
                    />
                  </View>
                  <TouchableOpacity
                    onPress={() => updateQuantity(item.product.id, item.quantity + 1)}
                    className="w-7 h-7 bg-white border border-slate-200 rounded-lg justify-center items-center"
                    activeOpacity={0.7}
                  >
                    <MaterialCommunityIcons name="plus" size={14} color="#64748B" />
                  </TouchableOpacity>
                </View>
              </View>

              <View className="flex-row items-center justify-between pt-2 border-t border-slate-200/50">
                <Text className="text-slate-500 text-[10px] font-semibold">Edit Unit Price (Rate):</Text>
                <View className="flex-row items-center bg-white border border-slate-200 rounded-lg px-2 py-1 w-28">
                  <Text className="text-slate-500 text-[10px] font-bold mr-1">₹</Text>
                  <TextInput
                    value={item.sellingPrice.toString()}
                    onChangeText={(val) => {
                      const price = parseFloat(val) || 0;
                      updatePrice(item.product.id, price);
                    }}
                    keyboardType="numeric"
                    className="text-slate-800 text-[10px] font-extrabold p-0 flex-1"
                  />
                </View>
              </View>
            </View>
          ))}
        </View>

        <View className="bg-white rounded-[28px] border border-slate-100 p-4 mb-4 shadow-sm">
          <Text className="text-slate-600 text-xs font-bold mb-1.5 ml-1">Assign Customer</Text>
          <TouchableOpacity
            onPress={() => setCustomerSelectVisible(true)}
            activeOpacity={0.7}
            className="flex-row items-center justify-between border border-slate-200 bg-white rounded-xl p-3.5 mb-4"
          >
            <View className="flex-row items-center flex-1 mr-2">
              <MaterialCommunityIcons name="account-circle-outline" size={20} color="#F97316" className="mr-2" />
              <Text className="text-slate-800 text-xs font-semibold flex-1" numberOfLines={1}>
                {selectedCustomer ? `${selectedCustomer.name} (${selectedCustomer.phone})` : 'Choose customer...'}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-down" size={18} color="#64748B" />
          </TouchableOpacity>

          <View className="flex-row justify-between mb-4">
            <View className="w-[48%]">
              <AppInput
                label="Discount (₹)"
                value={discount.toString()}
                onChangeText={(val) => setDiscount(parseFloat(val) || 0)}
                keyboardType="numeric"
                containerClassName="mb-0"
              />
            </View>
            <View className="w-[48%]">
              <View className="mb-4">
                <Text className="text-slate-600 text-xs font-semibold mb-1.5 ml-1">Payment Type</Text>
                <View className="flex-row border border-slate-200 rounded-xl overflow-hidden" style={{ height: 48 }}>
                  {(['Cash', 'UPI', 'Credit'] as const).map((method) => (
                    <TouchableOpacity
                      key={method}
                      onPress={() => setPaymentMethod(method)}
                      className={`flex-1 justify-center items-center ${paymentMethod === method ? 'bg-primary' : 'bg-white'}`}
                      activeOpacity={0.8}
                    >
                      <Text className={`text-[10px] font-bold ${paymentMethod === method ? 'text-white' : 'text-slate-600'}`}>
                        {method}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          </View>

          {paymentMethod !== 'Credit' && (
            <AppInput
              label="Paid Amount (₹)"
              value={paidAmount.toString()}
              onChangeText={(val) => setPaidAmount(parseFloat(val) || 0)}
              keyboardType="numeric"
              placeholder={`Full amount ₹${getFinalTotal()}`}
            />
          )}

          <AppInput
            label="Bill Notes / Remarks"
            value={notes}
            onChangeText={setNotes}
            placeholder="Optional remarks e.g. Left at shop next door"
          />

          <View className="bg-slate-50 border border-slate-100 rounded-2xl p-4 mb-4">
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-slate-500 text-xs font-semibold">Subtotal</Text>
              <Text className="text-slate-600 text-xs font-bold">₹{getCartTotal().toFixed(0)}</Text>
            </View>
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-slate-500 text-xs font-semibold">Discount</Text>
              <Text className="text-slate-600 text-xs font-bold">-₹{discount.toFixed(0)}</Text>
            </View>
            <View className="flex-row justify-between items-center border-t border-slate-200/80 pt-2 mb-2">
              <Text className="text-slate-800 text-sm font-bold">Net Receivable</Text>
              <Text className="text-primary text-base font-extrabold">₹{getFinalTotal().toFixed(0)}</Text>
            </View>

            {paymentMethod === 'Credit' ? (
              <View className="flex-row justify-between items-center border-t border-slate-200/80 pt-2">
                <Text className="text-slate-500 text-xs font-semibold">Will increase dues by</Text>
                <Text className="text-rose-500 text-xs font-extrabold">₹{getFinalTotal().toFixed(0)}</Text>
              </View>
            ) : (
              paidAmount < getFinalTotal() && (
                <View className="flex-row justify-between items-center border-t border-slate-200/80 pt-2">
                  <Text className="text-slate-500 text-xs font-semibold">Dues Added to Credit</Text>
                  <Text className="text-rose-500 text-xs font-extrabold">₹{(getFinalTotal() - paidAmount).toFixed(0)}</Text>
                </View>
              )
            )}
          </View>

          <AppButton title="Generate Delivery Bill" onPress={handleCheckout} variant="primary" size="lg" />
        </View>
      </ScrollView>

      <Modal visible={customerSelectVisible} animationType="fade" transparent={true} onRequestClose={() => setCustomerSelectVisible(false)}>
        <View className="flex-1 bg-black/40 justify-center items-center p-6">
          <View className="bg-white rounded-3xl w-full h-[70%] p-4">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-slate-800 text-base font-extrabold">Select Customer</Text>
              <TouchableOpacity
                onPress={() => setCustomerSelectVisible(false)}
                className="p-1 bg-slate-100 rounded-full"
              >
                <MaterialCommunityIcons name="close" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View className="mb-3">
              <Text className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase ml-1">Filter by Route</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row py-0.5">
                <TouchableOpacity
                  onPress={() => setSelectedRouteId(null)}
                  className={`px-3 py-1.5 rounded-full mr-2 border ${!selectedRouteId ? 'bg-primary border-primary' : 'bg-slate-50 border-slate-200'}`}
                >
                  <Text className={`text-[10px] font-bold ${!selectedRouteId ? 'text-white' : 'text-slate-600'}`}>
                    All Routes
                  </Text>
                </TouchableOpacity>
                {routes.map((route) => (
                  <TouchableOpacity
                    key={route.id}
                    onPress={() => setSelectedRouteId(route.id)}
                    className={`px-3 py-1.5 rounded-full mr-2 border ${selectedRouteId === route.id ? 'bg-primary border-primary' : 'bg-slate-50 border-slate-200'}`}
                  >
                    <Text className={`text-[10px] font-bold ${selectedRouteId === route.id ? 'text-white' : 'text-slate-600'}`}>
                      {route.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <AppInput
              value={customerSearchQuery}
              onChangeText={setCustomerSearchQuery}
              placeholder="Search by name or phone..."
              containerClassName="mb-3"
            />

            <FlatList
              data={filteredCustomers}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View className="items-center justify-center py-8">
                  <MaterialCommunityIcons name="account-search-outline" size={28} color="#94A3B8" />
                  <Text className="text-slate-400 text-[10px] font-semibold mt-1">No matching customers in this route</Text>
                </View>
              }
              renderItem={({ item }) => {
                const custRoute = routes.find((route) => route.id === item.route_id);
                return (
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedCustomer(item);
                      setCustomerSelectVisible(false);
                      setCustomerSearchQuery('');
                    }}
                    className="p-3 border-b border-slate-100 flex-row justify-between items-center"
                    activeOpacity={0.7}
                  >
                    <View className="flex-1 mr-2">
                      <Text className="text-slate-800 text-xs font-bold">{item.name}</Text>
                      <Text className="text-slate-400 text-[10px] mt-0.5">
                        {item.phone} • Route: {custRoute ? custRoute.name : 'None'}
                      </Text>
                    </View>
                    {item.due_amount > 0 && (
                      <View className="bg-rose-50 px-2 py-0.5 rounded-md">
                        <Text className="text-rose-600 text-[9px] font-bold">₹{item.due_amount.toFixed(0)} Due</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
