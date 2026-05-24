import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AppCard from '../components/AppCard';
import AppHeader from '../components/AppHeader';
import { useAuthStore } from '../store/authStore';
import { useDataStore } from '../store/dataStore';
import { usePrinterStore } from '../store/printerStore';
import { useSyncStore } from '../store/syncStore';
import { useSettingsStore } from '../store/settingsStore';
import PrinterConnectionModal from '../components/PrinterConnectionModal';
import printerService from '../services/printerService';
import { getDB, initDatabase } from '../database/db';

export default function SettingsScreen() {
  const [printerModalVisible, setPrinterModalVisible] = useState(false);
  const [editingShop, setEditingShop] = useState(false);

  // Sync Queue State
  const { isConnected, isSyncing, pendingCount, syncQueue, syncPendingItems, clearFailedSync } = useSyncStore();

  // Shop & App Settings State
  const { shopSettings, darkMode, useGPS, updateShopSettings, setDarkMode, setUseGPS } = useSettingsStore();

  // Local Editable Shop Form State
  const [shopName, setShopName] = useState(shopSettings.shopName);
  const [phone, setPhone] = useState(shopSettings.phone);
  const [address, setAddress] = useState(shopSettings.address);
  const [billPrefix, setBillPrefix] = useState(shopSettings.billPrefix);
  const [receiptFooter, setReceiptFooter] = useState(shopSettings.receiptFooter);

  // Other Zustand States
  const { bills, customers, products, fetchData } = useDataStore();
  const logout = useAuthStore((state) => state.logout);
  const connectedPrinter = usePrinterStore((state) => state.connectedPrinter);

  const handleSaveShopSettings = async () => {
    try {
      await updateShopSettings({
        shopName,
        phone,
        address,
        billPrefix,
        receiptFooter,
      });
      setEditingShop(false);
      Alert.alert('Branding Saved', 'Shop details have been updated successfully.');
    } catch (e: any) {
      Alert.alert('Save Failed', e.message);
    }
  };

  const handleManualSync = async () => {
    if (!isConnected) {
      Alert.alert('Offline Mode', 'Your device is currently offline. Syncing requires an active network connection.');
      return;
    }
    
    // Trigger sync engine
    await syncPendingItems();
    
    if (pendingCount === 0) {
      Alert.alert('Sync Clean', 'All transactions are already successfully synced with the cloud ERP!');
    }
  };

  const handleTestPrint = async () => {
    if (!connectedPrinter) {
      Alert.alert('No Thermal Printer', 'Please pair and connect an ESC/POS Bluetooth printer first.');
      return;
    }

    try {
      const text = 
        "\x1b\x61\x01\x1b\x45\x01SPEEDY DELIVERY POS\n" +
        `${shopSettings.shopName}\n` +
        `Mob: ${shopSettings.phone}\n` +
        "--------------------------------\n" +
        "\x1b\x61\x00\x1b\x45\x00" +
        `Printer Name: ${connectedPrinter.name}\n` +
        `MAC: ${connectedPrinter.address}\n` +
        `Time: ${new Date().toLocaleTimeString()}\n` +
        `Status: ONLINE & HIGH SPEED\n` +
        "================================\n" +
        "\x1b\x61\x01\x1b\x45\x01" +
        "PRINTER TEST OK\n\n\n\n";

      const success = await printerService.printRaw(text);
      if (success) {
        Alert.alert('Success', 'Mock test slip printed successfully.');
      } else {
        Alert.alert('Printer Error', 'Failed to communicate with the Bluetooth device.');
      }
    } catch (err: any) {
      Alert.alert('Hardware Exception', err.message);
    }
  };

  const handleResetDatabase = () => {
    Alert.alert(
      'Reset Storage',
      'This will clear all local transactions, local cache, and sync queue, then re-initialize the terminal. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset & Re-seed',
          style: 'destructive',
          onPress: async () => {
            try {
              const db = await getDB();
              
              await db.execAsync(`
                DROP TABLE IF EXISTS bill_items;
                DROP TABLE IF EXISTS bills;
                DROP TABLE IF EXISTS purchase_items;
                DROP TABLE IF EXISTS purchases;
                DROP TABLE IF EXISTS expenses;
                DROP TABLE IF EXISTS products;
                DROP TABLE IF EXISTS customers;
                DROP TABLE IF EXISTS routes;
                DROP TABLE IF EXISTS suppliers;
                DROP TABLE IF EXISTS sync_queue;
              `);
              
              await initDatabase();
              await fetchData();
              
              Alert.alert('System Restored', 'SQLite database drop-recreate completed. Cached demo records re-seeded.');
            } catch (e: any) {
              Alert.alert('Reset Failed', e.message);
            }
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          void logout();
        },
      },
    ]);
  };

  // Filter queue items that failed
  const failedSyncs = syncQueue.filter(item => item.status === 'failed');

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title="System Settings" subtitle="Branding, Printing & Sync Diagnostics" showBack={true} />

      <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
        {/* Connection Diagnostics and Sync Queue Indicators */}
        <AppCard className="p-4 bg-white mb-4">
          <View className="flex-row items-center justify-between mb-4 border-b border-slate-100 pb-3">
            <View>
              <Text className="text-slate-800 text-xs font-bold uppercase tracking-wider">Connection Diagnostics</Text>
              <Text className="text-slate-400 text-[9px] mt-0.5 font-medium">Real-time Cloud Node Status</Text>
            </View>
            <View className="flex-row items-center gap-x-2">
              {isConnected ? (
                <View className="bg-emerald-50 px-2 py-0.5 rounded-md flex-row items-center">
                  <View className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1" />
                  <Text className="text-emerald-700 text-[9px] font-bold uppercase">Online Mode</Text>
                </View>
              ) : (
                <View className="bg-amber-50 px-2 py-0.5 rounded-md flex-row items-center">
                  <View className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1" />
                  <Text className="text-amber-700 text-[9px] font-bold uppercase">Offline Mode</Text>
                </View>
              )}
            </View>
          </View>

          {/* Sync Stats Capsule Grid */}
          <View className="flex-row gap-x-3 mb-4">
            <View className="flex-1 bg-slate-50 rounded-xl p-3 border border-slate-100">
              <Text className="text-slate-400 text-[9px] font-bold uppercase">Pending Sync</Text>
              <Text className="text-slate-800 text-base font-black mt-1">
                {pendingCount} {pendingCount === 1 ? 'item' : 'items'}
              </Text>
            </View>
            <View className="flex-1 bg-slate-50 rounded-xl p-3 border border-slate-100">
              <Text className="text-slate-400 text-[9px] font-bold uppercase">Failed Audits</Text>
              <Text className={`${failedSyncs.length > 0 ? 'text-amber-600' : 'text-slate-800'} text-base font-black mt-1`}>
                {failedSyncs.length} {failedSyncs.length === 1 ? 'item' : 'items'}
              </Text>
            </View>
          </View>

          {/* Direct Force Sync Button */}
          <TouchableOpacity
            onPress={handleManualSync}
            disabled={isSyncing}
            activeOpacity={0.85}
            className={`w-full ${isSyncing ? 'bg-slate-300' : 'bg-primary'} py-3 rounded-xl justify-center items-center flex-row`}
          >
            {isSyncing ? (
              <ActivityIndicator size="small" color="#FFFFFF" className="mr-2" />
            ) : (
              <MaterialCommunityIcons name="sync" size={16} color="#FFFFFF" className="mr-1.5" />
            )}
            <Text className="text-white text-xs font-bold uppercase tracking-wider">
              {isSyncing ? 'Synchronizing Queue...' : 'Force Cloud Sync Now'}
            </Text>
          </TouchableOpacity>
        </AppCard>

        {/* Failed Sync Logs & Conflict Resolutions */}
        {failedSyncs.length > 0 && (
          <AppCard className="p-4 border border-amber-100 bg-amber-50/20 mb-4">
            <View className="flex-row items-center mb-3">
              <MaterialCommunityIcons name="alert-decagram" size={18} color="#D97706" className="mr-2" />
              <Text className="text-amber-800 text-xs font-black uppercase tracking-wider">Conflict-Safe Resolution Queue</Text>
            </View>
            <Text className="text-slate-500 text-[10px] leading-relaxed mb-3">
              Review validation blocks or sync mismatches. Failed transactions will not sync until resolved.
            </Text>

            <View className="gap-y-2">
              {failedSyncs.map((item) => (
                <View key={item.id} className="bg-white border border-amber-100 rounded-xl p-3">
                  <View className="flex-row justify-between items-center mb-1">
                    <Text className="text-slate-700 text-[10px] font-bold uppercase tracking-wide">
                      {item.operation_type} payload:
                    </Text>
                    <TouchableOpacity
                      onPress={() => clearFailedSync(item.id)}
                      className="p-1"
                    >
                      <MaterialCommunityIcons name="delete-forever" size={16} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                  <Text className="text-rose-600 text-[9px] font-semibold mb-2">
                    {item.error_message || 'Unknown network validation failure'}
                  </Text>
                  
                  {/* Reset Item Status for Retry */}
                  <TouchableOpacity
                    onPress={async () => {
                      const db = await getDB();
                      await db.runAsync("UPDATE sync_queue SET status = 'pending' WHERE id = ?", [item.id]);
                      await syncPendingItems();
                    }}
                    className="self-start bg-amber-500 px-3 py-1 rounded-lg"
                  >
                    <Text className="text-white text-[9px] font-extrabold uppercase">Re-Queue Transaction</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </AppCard>
        )}

        {/* Shop Branding Customization Settings */}
        <AppCard className="p-4 bg-white mb-4">
          <View className="flex-row items-center justify-between mb-4 border-b border-slate-100 pb-3">
            <View>
              <Text className="text-slate-800 text-xs font-bold uppercase tracking-wider">Shop & Receipt Branding</Text>
              <Text className="text-slate-400 text-[9px] mt-0.5 font-medium">Customizable Customer Receipt Logos</Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                if (editingShop) {
                  handleSaveShopSettings();
                } else {
                  setEditingShop(true);
                }
              }}
              className="bg-primary/10 px-3 py-1.5 rounded-lg"
            >
              <Text className="text-primary text-[10px] font-bold uppercase">
                {editingShop ? 'Save' : 'Edit'}
              </Text>
            </TouchableOpacity>
          </View>

          <View className="gap-y-3">
            <View>
              <Text className="text-slate-500 text-[9px] font-bold uppercase mb-1">Company / Shop Name</Text>
              <TextInput
                editable={editingShop}
                value={shopName}
                onChangeText={setShopName}
                className={`p-2.5 rounded-lg border text-xs font-bold text-slate-800 ${editingShop ? 'border-primary bg-white' : 'border-slate-100 bg-slate-50'}`}
              />
            </View>

            <View className="flex-row gap-x-3">
              <View className="flex-1">
                <Text className="text-slate-500 text-[9px] font-bold uppercase mb-1">Business Mobile</Text>
                <TextInput
                  editable={editingShop}
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                  className={`p-2.5 rounded-lg border text-xs font-bold text-slate-800 ${editingShop ? 'border-primary bg-white' : 'border-slate-100 bg-slate-50'}`}
                />
              </View>
              <View className="flex-1">
                <Text className="text-slate-500 text-[9px] font-bold uppercase mb-1">Bill Serial Prefix</Text>
                <TextInput
                  editable={editingShop}
                  value={billPrefix}
                  onChangeText={setBillPrefix}
                  className={`p-2.5 rounded-lg border text-xs font-bold text-slate-800 ${editingShop ? 'border-primary bg-white' : 'border-slate-100 bg-slate-50'}`}
                />
              </View>
            </View>

            <View>
              <Text className="text-slate-500 text-[9px] font-bold uppercase mb-1">Physical Office Address</Text>
              <TextInput
                editable={editingShop}
                value={address}
                onChangeText={setAddress}
                className={`p-2.5 rounded-lg border text-xs font-bold text-slate-800 ${editingShop ? 'border-primary bg-white' : 'border-slate-100 bg-slate-50'}`}
              />
            </View>

            <View>
              <Text className="text-slate-500 text-[9px] font-bold uppercase mb-1">Custom Receipt Footer</Text>
              <TextInput
                editable={editingShop}
                value={receiptFooter}
                onChangeText={setReceiptFooter}
                multiline
                numberOfLines={2}
                className={`p-2.5 rounded-lg border text-xs font-bold text-slate-800 ${editingShop ? 'border-primary bg-white' : 'border-slate-100 bg-slate-50'}`}
              />
            </View>
          </View>
        </AppCard>

        {/* Hardware Integrations */}
        <Text className="text-slate-500 text-xs font-bold uppercase tracking-wider mt-2 mb-2 ml-1">
          Hardware Integrations
        </Text>
        <AppCard className="p-4 bg-white mb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1 mr-4">
              <View className={`w-9 h-9 rounded-xl justify-center items-center mr-3 ${connectedPrinter ? 'bg-emerald-50' : 'bg-orange-50'}`}>
                <MaterialCommunityIcons
                  name={connectedPrinter ? 'printer-check' : 'printer-wireless'}
                  size={20}
                  color={connectedPrinter ? '#10B981' : '#F97316'}
                />
              </View>
              <View className="flex-1">
                <Text className="text-slate-800 text-xs font-bold">Bluetooth Thermal Printer</Text>
                <Text className="text-slate-400 text-[9px] mt-0.5 font-medium leading-tight">
                  {connectedPrinter ? `Connected: ${connectedPrinter.name}` : 'Not paired (ESC/POS 58mm)'}
                </Text>
              </View>
            </View>
            <View className="flex-row gap-x-2">
              {connectedPrinter && (
                <TouchableOpacity
                  onPress={handleTestPrint}
                  activeOpacity={0.7}
                  className="bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-xl"
                >
                  <Text className="text-emerald-700 text-[10px] font-bold uppercase">Test</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => setPrinterModalVisible(true)}
                activeOpacity={0.7}
                className="bg-primary/10 border border-primary/20 px-3 py-1.5 rounded-xl"
              >
                <Text className="text-primary text-[10px] font-bold uppercase">Pair</Text>
              </TouchableOpacity>
            </View>
          </View>
        </AppCard>

        {/* Toggles section */}
        <Text className="text-slate-500 text-xs font-bold uppercase tracking-wider mt-2 mb-2 ml-1">
          App Architecture Config
        </Text>

        <AppCard className="p-0 bg-white overflow-hidden mb-4">
          <View className="flex-row justify-between items-center p-4 border-b border-slate-100">
            <View className="flex-row items-center flex-1 mr-3">
              <MaterialCommunityIcons name="weather-night" size={18} color="#64748B" className="mr-3" />
              <View>
                <Text className="text-slate-800 text-xs font-bold">Support Dark Theme</Text>
                <Text className="text-slate-400 text-[9px] mt-0.5 font-medium">Toggle high-contrast display</Text>
              </View>
            </View>
            <Switch
              value={darkMode}
              onValueChange={setDarkMode}
              trackColor={{ false: '#CBD5E1', true: '#FED7AA' }}
              thumbColor={darkMode ? '#F97316' : '#94A3B8'}
            />
          </View>

          <View className="flex-row justify-between items-center p-4">
            <View className="flex-row items-center flex-1 mr-3">
              <MaterialCommunityIcons name="crosshairs-gps" size={18} color="#64748B" className="mr-3" />
              <View>
                <Text className="text-slate-800 text-xs font-bold">Auto-Log Location (GPS)</Text>
                <Text className="text-slate-400 text-[9px] mt-0.5 font-medium">Record coordinates on receipt creation</Text>
              </View>
            </View>
            <Switch
              value={useGPS}
              onValueChange={setUseGPS}
              trackColor={{ false: '#CBD5E1', true: '#FED7AA' }}
              thumbColor={useGPS ? '#F97316' : '#94A3B8'}
            />
          </View>
        </AppCard>

        {/* Danger and Logout Administrative Actions */}
        <Text className="text-slate-500 text-xs font-bold uppercase tracking-wider mt-2 mb-2 ml-1">
          Administrative Actions
        </Text>

        <AppCard className="p-4 border border-rose-100 bg-rose-50/5 mb-4">
          <Text className="text-slate-800 text-xs font-extrabold mb-1">Clear Local Database</Text>
          <Text className="text-slate-400 text-[9px] leading-relaxed mb-3 font-semibold">
            Warning: This deletes all SQLite transactions, routes, product stocks, and clears the offline sync queue. Re-seeds fresh demo logs.
          </Text>

          <TouchableOpacity
            onPress={handleResetDatabase}
            activeOpacity={0.8}
            className="w-full bg-rose-500 py-3 rounded-xl justify-center items-center flex-row"
          >
            <MaterialCommunityIcons name="database-remove" size={16} color="#FFFFFF" className="mr-1.5" />
            <Text className="text-white text-xs font-bold uppercase tracking-wider">
              Reset Local Storage
            </Text>
          </TouchableOpacity>
        </AppCard>

        <AppCard className="p-4 border border-slate-100 bg-white mb-6">
          <Text className="text-slate-800 text-xs font-extrabold mb-1">End Session</Text>
          <Text className="text-slate-400 text-[9px] leading-relaxed mb-3 font-semibold">
            Securely sign out from this handheld terminal device.
          </Text>

          <TouchableOpacity
            onPress={handleLogout}
            activeOpacity={0.8}
            className="w-full bg-slate-900 py-3 rounded-xl justify-center items-center flex-row"
          >
            <MaterialCommunityIcons name="logout" size={16} color="#FFFFFF" className="mr-1.5" />
            <Text className="text-white text-xs font-bold uppercase tracking-wider">
              Sign Out Terminal
            </Text>
          </TouchableOpacity>
        </AppCard>
      </ScrollView>

      <PrinterConnectionModal
        visible={printerModalVisible}
        onClose={() => setPrinterModalVisible(false)}
      />
    </View>
  );
}
