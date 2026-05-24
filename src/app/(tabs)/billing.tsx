import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, FlatList, Modal, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AppButton from '../../components/AppButton';
import AppCard from '../../components/AppCard';
import AppHeader from '../../components/AppHeader';
import AppInput from '../../components/AppInput';
import PrinterConnectionModal from '../../components/PrinterConnectionModal';
import SearchBar from '../../components/SearchBar';
import StatusBadge from '../../components/StatusBadge';
import { productApi } from '../../services/api/productApi';
import printerService from '../../services/printerService';
import { useBillingStore } from '../../store/billingStore';
import { useDataStore } from '../../store/dataStore';
import { usePrinterStore } from '../../store/printerStore';
import type { Product } from '../../types';

export default function BillingScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [checkoutModalVisible, setCheckoutModalVisible] = useState(false);
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [customerSelectVisible, setCustomerSelectVisible] = useState(false);
  const [printerModalVisible, setPrinterModalVisible] = useState(false);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  // Zustand stores
  const { products: localProducts, customers, routes, addBill } = useDataStore();
  const {
    cartItems,
    selectedCustomer,
    discount,
    paymentMethod,
    paidAmount,
    notes,
    addToCart,
    removeFromCart,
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
    getDueAmount,
  } = useBillingStore();

  const connectedPrinter = usePrinterStore((state) => state.connectedPrinter);

  const { data: webProducts = [], isLoading: isWebProductsLoading } = useQuery({
    queryKey: ['billing-products', searchQuery],
    queryFn: () => productApi.list({ search: searchQuery || undefined }),
    enabled: Platform.OS === 'web',
  });

  const products: Product[] =
    Platform.OS === 'web'
      ? webProducts.map((product) => ({
          id: product.id,
          name: product.name,
          code: product.sku,
          selling_price: product.sellingPrice,
          purchase_price: product.purchasePrice,
          stock: product.currentStock,
          min_stock: product.lowStockThreshold,
          unit: product.unit || 'pcs',
        }))
      : localProducts;

  const isProductsLoading = Platform.OS === 'web' ? isWebProductsLoading : false;

  // Filter products based on search
  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filter customers for checkout lookup
  const filteredCustomers = customers.filter(
    (c) =>
      (selectedRouteId === null || c.route_id === selectedRouteId) &&
      (c.name.toLowerCase().includes(customerSearchQuery.toLowerCase()) ||
        c.phone.includes(customerSearchQuery))
  );

  // Handle billing submission
  const handleCheckout = async () => {
    if (cartItems.length === 0) {
      Alert.alert('Empty Cart', 'Please add at least one product to the cart.');
      return;
    }
    if (!selectedCustomer) {
      Alert.alert('Customer Required', 'Please select a customer for this delivery billing.');
      return;
    }

    const billId = 'BILL-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
    const today = new Date().toISOString().split('T')[0];
    const total = getFinalTotal();
    
    // Auto status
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
      discount: discount,
      paid_amount: paymentMethod === 'Credit' ? 0 : paidAmount,
      payment_method: paymentMethod,
      status: status,
    };

    const newBillItems = cartItems.map((item) => ({
      id: 'bi_' + Math.random().toString(36).substr(2, 9),
      product_id: item.product.id,
      quantity: item.quantity,
      price: item.sellingPrice,
    }));

    try {
      // 1. Persist bill to local SQLite database
      await addBill(newBill, newBillItems);

      // 2. ESC/POS Receipt preparation
      const routeObj = routes.find((r) => r.id === selectedCustomer.route_id);
      
      // Map local CartItems to the format required by printerService
      const formattedItems = cartItems.map(item => ({
        product: {
          id: item.product.id,
          name: item.product.name,
          sku: item.product.code,
          currentStock: item.product.stock,
          sellingPrice: item.sellingPrice,
          purchasePrice: item.product.purchase_price,
          lowStockThreshold: item.product.min_stock,
          isActive: true
        },
        quantity: item.quantity,
        sellingPrice: item.sellingPrice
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
        discount: discount,
        total: total,
        paid: newBill.paid_amount,
        due: total - newBill.paid_amount,
        previousBalance: selectedCustomer.due_amount,
      });

      // 3. Attempt Bluetooth Printing if printer is online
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
              setCheckoutModalVisible(false);
              router.push('/');
            },
          },
          {
            text: 'Pair Printer',
            style: 'default',
            onPress: () => {
              clearCart();
              setCheckoutModalVisible(false);
              router.push('/settings');
            }
          }
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save billing.');
    }
  };

  const handleProductTap = (product: typeof products[0]) => {
    if (product.stock <= 0) {
      Alert.alert('Out of Stock', 'This product is out of stock in local inventory.');
      return;
    }
    const err = addToCart(product, 1);
    if (err) {
      Alert.alert('Stock Constraint', err);
    }
  };

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader
        title="Instant POS Billing"
        subtitle="Direct Delivery Checkout"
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
              size={14}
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

      {/* Main Container */}
      <View className="flex-1 p-4 pb-24">
        {/* Large Search Bar */}
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search product name, code, SKU..."
          className="mb-4"
        />

        {/* Product Catalog List */}
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          maxToRenderPerBatch={12}
          windowSize={5}
          removeClippedSubviews={true}
          ListEmptyComponent={
            isProductsLoading ? (
              <View className="items-center justify-center p-8 bg-white rounded-2xl border border-slate-100 mt-4">
                <MaterialCommunityIcons name="cloud-search" size={36} color="#F97316" />
                <Text className="text-slate-800 text-xs font-black mt-3 uppercase tracking-wide">Loading products...</Text>
                <Text className="text-slate-400 text-[10px] font-semibold mt-1">Fetching catalog from backend</Text>
              </View>
            ) : (
              <View className="items-center justify-center p-8 bg-white rounded-2xl border border-slate-100 mt-4">
                <MaterialCommunityIcons name="cloud-search" size={36} color="#F97316" />
                <Text className="text-slate-800 text-xs font-black mt-3 uppercase tracking-wide">No matching products found</Text>
                <Text className="text-slate-400 text-[10px] font-semibold mt-1">Refine your search parameters or code</Text>
              </View>
            )
          }
          renderItem={({ item }) => {
            const isLowStock = item.stock <= item.min_stock;
            const isCartQuantity = cartItems.find((i) => i.product.id === item.id)?.quantity || 0;
            
            return (
              <AppCard
                onPress={isCartQuantity > 0 ? undefined : () => handleProductTap(item)}
                className={`py-3.5 flex-row justify-between items-center ${
                  isCartQuantity > 0 ? 'border border-primary/45 bg-orange-50/10' : ''
                }`}
              >
                <View className="flex-1 mr-3">
                  <View className="flex-row items-center mb-1">
                    <Text className="text-slate-800 text-xs font-black tracking-wide leading-tight mr-2 uppercase">
                      {item.name}
                    </Text>
                    {isCartQuantity > 0 && (
                      <View className="bg-primary px-1.5 py-0.5 rounded-md">
                        <Text className="text-white text-[9px] font-extrabold">{isCartQuantity}x</Text>
                      </View>
                    )}
                  </View>
                  <View className="flex-row items-center">
                    <Text className="text-slate-400 text-[9px] font-bold mr-3">{item.code}</Text>
                    <View className="flex-row items-center mr-3">
                      <MaterialCommunityIcons name="cube-outline" size={11} color="#94A3B8" />
                      <Text className={`text-[9px] font-bold ml-1 ${isLowStock ? 'text-rose-500' : 'text-slate-500'}`}>
                        Stock: {item.stock} {item.unit}
                      </Text>
                    </View>
                    {isLowStock && <StatusBadge status="Low" />}
                  </View>
                </View>

                <View className="flex-row items-center">
                  <Text className="text-slate-800 text-xs font-black mr-3">
                    ₹{item.selling_price.toFixed(0)}
                  </Text>
                  {isCartQuantity > 0 ? (
                    <View className="flex-row items-center bg-orange-50 border border-orange-100 rounded-full p-0.5">
                      <TouchableOpacity
                        onPress={() => {
                          const err = updateQuantity(item.id, isCartQuantity - 1);
                          if (err) Alert.alert('Quantity Control', err);
                        }}
                        className="w-7 h-7 rounded-full bg-white justify-center items-center shadow-sm"
                        activeOpacity={0.7}
                      >
                        <MaterialCommunityIcons name="minus" size={12} color="#F97316" />
                      </TouchableOpacity>
                      <Text className="text-slate-850 text-[10px] font-black mx-2">{isCartQuantity}</Text>
                      <TouchableOpacity
                        onPress={() => {
                          const err = addToCart(item, 1);
                          if (err) Alert.alert('Stock Constraint', err);
                        }}
                        className="w-7 h-7 rounded-full bg-white justify-center items-center shadow-sm"
                        activeOpacity={0.7}
                      >
                        <MaterialCommunityIcons name="plus" size={12} color="#F97316" />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      onPress={() => handleProductTap(item)}
                      className="w-8 h-8 rounded-full bg-orange-50 border border-orange-100 justify-center items-center"
                      activeOpacity={0.7}
                    >
                      <MaterialCommunityIcons name="plus" size={18} color="#F97316" />
                    </TouchableOpacity>
                  )}
                </View>
              </AppCard>
            );
          }}
        />
      </View>

      {/* Sticky Cart pill (Floating at the bottom) */}
      {cartItems.length > 0 && (
        <View
          className="absolute bottom-4 left-4 right-4 bg-white border border-slate-200 rounded-2xl p-3 flex-row items-center justify-between"
          style={{ boxShadow: '0 4px 16px rgba(15, 23, 42, 0.10)', elevation: 8 } as any}
        >
          <View className="flex-row items-center">
            <View className="w-10 h-10 bg-orange-100 rounded-xl justify-center items-center mr-3">
              <MaterialCommunityIcons name="cart-outline" size={20} color="#F97316" />
            </View>
            <View>
              <Text className="text-slate-800 text-sm font-bold">
                {cartItems.reduce((sum, i) => sum + i.quantity, 0)} Items Added
              </Text>
              <Text className="text-slate-500 text-[10px] font-semibold">
                Total: ₹{getCartTotal().toFixed(0)}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center">
            <TouchableOpacity
              onPress={clearCart}
              activeOpacity={0.7}
              className="mr-3 p-2 bg-slate-100 rounded-xl"
            >
              <MaterialCommunityIcons name="trash-can-outline" size={18} color="#EF4444" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                // Pre-fill paidAmount when opening checkout
                setPaidAmount(getFinalTotal());
                router.push('/billing/checkout');
              }}
              activeOpacity={0.8}
              className="bg-primary px-5 py-2.5 rounded-xl flex-row items-center justify-center"
            >
              <Text className="text-white text-xs font-bold mr-1">Checkout</Text>
              <MaterialCommunityIcons name="arrow-right" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Full-featured Checkout Modal */}
      <Modal
        visible={checkoutModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCheckoutModalVisible(false)}
      >
        <View className="flex-1 bg-black/45 justify-end">
          <View className="bg-white rounded-t-[32px] h-[85%] px-4 pt-6 pb-4">
            <View className="flex-row justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <View className="flex-row items-center">
                <MaterialCommunityIcons name="cash-register" size={22} color="#F97316" className="mr-2" />
                <Text className="text-slate-800 text-base font-extrabold">Checkout POS Panel</Text>
              </View>
              <TouchableOpacity
                onPress={() => setCheckoutModalVisible(false)}
                className="p-1 bg-slate-100 rounded-full"
              >
                <MaterialCommunityIcons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
              {/* Cart Review List */}
              <Text className="text-slate-600 text-xs font-bold mb-2 ml-1">Cart Items Review</Text>
              <View className="mb-4">
                {cartItems.map((item) => (
                  <View
                    key={item.product.id}
                    className="bg-slate-50 border border-slate-100 p-3 rounded-xl mb-2"
                  >
                    <View className="flex-row justify-between items-center mb-2.5">
                      <View className="flex-1 mr-3">
                        <Text className="text-slate-800 text-xs font-bold leading-tight">
                          {item.product.name}
                        </Text>
                        <Text className="text-slate-400 text-[10px] mt-0.5 font-semibold">
                          SKU: {item.product.code} | Total: ₹{(item.sellingPrice * item.quantity).toFixed(0)}
                        </Text>
                      </View>

                      <View className="flex-row items-center">
                        <TouchableOpacity
                          onPress={() => {
                            const err = updateQuantity(item.product.id, item.quantity - 1);
                            if (err) Alert.alert('Quantity Control', err);
                          }}
                          className="w-7 h-7 bg-white border border-slate-200 rounded-lg justify-center items-center"
                          activeOpacity={0.7}
                        >
                          <MaterialCommunityIcons name="minus" size={14} color="#64748B" />
                        </TouchableOpacity>
                        <Text className="text-slate-800 text-xs font-bold mx-3">{item.quantity}</Text>
                        <TouchableOpacity
                          onPress={() => {
                            const err = updateQuantity(item.product.id, item.quantity + 1);
                            if (err) Alert.alert('Quantity Control', err);
                          }}
                          className="w-7 h-7 bg-white border border-slate-200 rounded-lg justify-center items-center"
                          activeOpacity={0.7}
                        >
                          <MaterialCommunityIcons name="plus" size={14} color="#64748B" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Editable Rate (Selling Price) Section */}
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

              {/* Customer Selector Trigger */}
              <Text className="text-slate-600 text-xs font-bold mb-1.5 ml-1">Assign Customer</Text>
              <TouchableOpacity
                onPress={() => setCustomerSelectVisible(true)}
                activeOpacity={0.7}
                className="flex-row items-center justify-between border border-slate-200 bg-white rounded-xl p-3.5 mb-4"
              >
                <View className="flex-row items-center">
                  <MaterialCommunityIcons name="account-circle-outline" size={20} color="#F97316" className="mr-2" />
                  <Text className="text-slate-800 text-xs font-semibold">
                    {selectedCustomer
                      ? `${selectedCustomer.name} (${selectedCustomer.phone})`
                      : 'Choose customer...'}
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-down" size={18} color="#64748B" />
              </TouchableOpacity>

              {/* Financial calculations */}
              <View className="flex-row justify-between mb-4">
                <View className="w-[48%]">
                  <AppInput
                    label="Discount (₹)"
                    value={discount.toString()}
                    onChangeText={(val) => {
                      const num = parseFloat(val) || 0;
                      setDiscount(num);
                    }}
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
                          className={`flex-1 justify-center items-center ${
                            paymentMethod === method ? 'bg-primary' : 'bg-white'
                          }`}
                          activeOpacity={0.8}
                        >
                          <Text
                            className={`text-[10px] font-bold ${
                              paymentMethod === method ? 'text-white' : 'text-slate-600'
                            }`}
                          >
                            {method}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>
              </View>

              {/* If payment method is Cash/UPI, allow partial payments */}
              {paymentMethod !== 'Credit' && (
                <AppInput
                  label="Paid Amount (₹)"
                  value={paidAmount.toString()}
                  onChangeText={(val) => {
                    const num = parseFloat(val) || 0;
                    setPaidAmount(num);
                  }}
                  keyboardType="numeric"
                  placeholder={`Full amount ₹${getFinalTotal()}`}
                />
              )}

              {/* Notes field */}
              <AppInput
                label="Bill Notes / Remarks"
                value={notes}
                onChangeText={setNotes}
                placeholder="Optional remarks e.g. Left at shop next door"
              />

              {/* Summary Cards */}
              <View className="bg-slate-50 border border-slate-100 rounded-2xl p-4 mb-6">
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
                      <Text className="text-rose-500 text-xs font-extrabold">
                        ₹{(getFinalTotal() - paidAmount).toFixed(0)}
                      </Text>
                    </View>
                  )
                )}
              </View>

              <AppButton
                title="Generate Delivery Bill"
                onPress={handleCheckout}
                variant="primary"
                size="lg"
                className="mb-6"
                style={{ boxShadow: '0 4px 14px rgba(249, 115, 22, 0.25)' } as any}
              />
            </ScrollView>
          </View>
        </View>

        {/* Nested Customer Selector Modal */}
        <Modal
          visible={customerSelectVisible}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setCustomerSelectVisible(false)}
        >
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

              {/* Route Filter ScrollView */}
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

              <SearchBar
                value={customerSearchQuery}
                onChangeText={setCustomerSearchQuery}
                placeholder="Search by name or phone..."
                className="mb-3"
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
                  const custRoute = routes.find(r => r.id === item.route_id);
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
                        <Text className="text-slate-400 text-[10px] mt-0.5">{item.phone} • Route: {custRoute ? custRoute.name : 'None'}</Text>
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
      </Modal>

      {/* Printer Modal connection configure */}
      <PrinterConnectionModal
        visible={printerModalVisible}
        onClose={() => setPrinterModalVisible(false)}
      />
    </View>
  );
}
