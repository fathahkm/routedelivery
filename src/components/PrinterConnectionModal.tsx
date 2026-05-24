import React, { useEffect } from 'react';
import { Modal, View, Text, TouchableOpacity, FlatList, ActivityIndicator, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { usePrinterStore } from '../store/printerStore';
import printerService, { BluetoothDevice } from '../services/printerService';
import AppButton from './AppButton';
import StatusBadge from './StatusBadge';

interface PrinterConnectionModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function PrinterConnectionModal({ visible, onClose }: PrinterConnectionModalProps) {
  const {
    scannedDevices,
    connectedPrinter,
    isScanning,
    isConnecting,
    scanDevices,
    connectPrinter,
    disconnectPrinter,
  } = usePrinterStore();

  useEffect(() => {
    if (visible) {
      scanDevices();
    }
  }, [visible]);

  const handleConnect = async (device: BluetoothDevice) => {
    const success = await connectPrinter(device);
    if (success) {
      Alert.alert('Printer Connected', `Successfully connected to ${device.name}`);
    } else {
      Alert.alert('Connection Failed', `Could not connect to ${device.name}. Check if it is powered on.`);
    }
  };

  const handleTestPrint = async () => {
    if (!connectedPrinter) {
      Alert.alert('Printer Offline', 'Please connect a thermal printer first.');
      return;
    }

    try {
      const C_WIDTH = 32;
      const center = (text: string) => {
        if (text.length >= C_WIDTH) return text.substring(0, C_WIDTH);
        const spaces = Math.floor((C_WIDTH - text.length) / 2);
        return ' '.repeat(spaces) + text + ' '.repeat(C_WIDTH - text.length - spaces);
      };

      const divider = '-'.repeat(C_WIDTH);
      let r = '';
      
      const ESC_ALIGN_CENTER = '\x1b\x61\x01';
      const ESC_ALIGN_LEFT = '\x1b\x61\x00';
      const ESC_BOLD_ON = '\x1b\x45\x01';
      const ESC_BOLD_OFF = '\x1b\x45\x00';
      const ESC_DOUBLE_SIZE = '\x1d\x21\x11';
      const ESC_NORMAL_SIZE = '\x1d\x21\x00';
      const ESC_FEED_LINES = '\n\n\n';

      r += ESC_ALIGN_CENTER + ESC_BOLD_ON + ESC_DOUBLE_SIZE + center('TEST PRINT') + '\n';
      r += ESC_NORMAL_SIZE + center('ESC/POS Thermal Engine') + '\n' + ESC_BOLD_OFF;
      r += ESC_ALIGN_LEFT + divider + '\n';
      r += `Device: ${connectedPrinter.name}\n`;
      r += `Address: ${connectedPrinter.address}\n`;
      r += `Status: Operational\n`;
      r += divider + '\n';
      r += ESC_ALIGN_CENTER + 'CONNECTION SEAMLESS!\n';
      r += center('Speedy Delivery POS System') + '\n';
      r += ESC_FEED_LINES;

      const printed = await printerService.printRaw(r);
      if (printed) {
        Alert.alert('Print Sent', 'Test receipt sent successfully.');
      } else {
        Alert.alert('Print Failed', 'Could not transmit print signal.');
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to print test receipt.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View className="flex-1 bg-black/45 justify-end">
        <View className="bg-white rounded-t-[32px] h-[75%] px-4 pt-6 pb-4">
          
          {/* Header */}
          <View className="flex-row justify-between items-center mb-4 pb-2 border-b border-slate-100">
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="printer-wireless" size={22} color="#F97316" className="mr-2" />
              <Text className="text-slate-800 text-base font-extrabold">Bluetooth Printer POS</Text>
            </View>
            <TouchableOpacity onPress={onClose} className="p-1 bg-slate-100 rounded-full">
              <MaterialCommunityIcons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Connection Status Card */}
          <View className="bg-slate-50 border border-slate-100 rounded-2xl p-4 mb-4">
            <View className="flex-row justify-between items-center">
              <View className="flex-row items-center">
                <View className={`w-9 h-9 rounded-xl justify-center items-center mr-3 ${connectedPrinter ? 'bg-emerald-50' : 'bg-slate-200/50'}`}>
                  <MaterialCommunityIcons
                    name={connectedPrinter ? 'printer-check' : 'printer-off'}
                    size={20}
                    color={connectedPrinter ? '#10B981' : '#64748B'}
                  />
                </View>
                <View>
                  <Text className="text-slate-800 text-xs font-bold">
                    {connectedPrinter ? connectedPrinter.name : 'No Printer Connected'}
                  </Text>
                  <Text className="text-slate-400 text-[10px] mt-0.5">
                    {connectedPrinter ? `MAC: ${connectedPrinter.address}` : 'Required for printing receipts'}
                  </Text>
                </View>
              </View>
              {connectedPrinter ? (
                <View className="flex-row items-center">
                  <TouchableOpacity
                    onPress={handleTestPrint}
                    activeOpacity={0.7}
                    className="mr-2 bg-primary/10 border border-primary/20 px-2.5 py-1.5 rounded-lg flex-row items-center"
                  >
                    <MaterialCommunityIcons name="file-document-outline" size={13} color="#F97316" className="mr-1" />
                    <Text className="text-primary text-[10px] font-bold">Test</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={disconnectPrinter}
                    activeOpacity={0.7}
                    className="bg-rose-50 border border-rose-100 px-2.5 py-1.5 rounded-lg"
                  >
                    <Text className="text-rose-600 text-[10px] font-bold">Disconnect</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <StatusBadge status="Offline" type="error" />
              )}
            </View>
          </View>

          {/* Scanning & Device list section */}
          <View className="flex-row justify-between items-center mb-2.5 px-1">
            <Text className="text-slate-500 text-xs font-bold uppercase tracking-wider">
              Scanned Devices ({scannedDevices.length})
            </Text>
            {isScanning ? (
              <View className="flex-row items-center">
                <ActivityIndicator size="small" color="#F97316" className="mr-1.5" />
                <Text className="text-primary text-[10px] font-bold">Scanning...</Text>
              </View>
            ) : (
              <TouchableOpacity onPress={scanDevices} activeOpacity={0.7} className="flex-row items-center">
                <MaterialCommunityIcons name="refresh" size={14} color="#F97316" className="mr-0.5" />
                <Text className="text-primary text-[10px] font-bold">Rescan</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Scanned devices FlatList */}
          <View className="flex-1 mb-4">
            {isConnecting ? (
              <View className="flex-1 justify-center items-center">
                <ActivityIndicator size="large" color="#F97316" />
                <Text className="text-slate-600 text-xs font-bold mt-2">Connecting to bluetooth terminal...</Text>
              </View>
            ) : scannedDevices.length === 0 && !isScanning ? (
              <View className="flex-1 justify-center items-center bg-slate-50 border border-slate-100 rounded-2xl p-6">
                <MaterialCommunityIcons name="bluetooth-audio" size={32} color="#94A3B8" />
                <Text className="text-slate-500 text-xs font-bold mt-2">No printers discovered</Text>
                <Text className="text-slate-400 text-[9px] mt-0.5 text-center">
                  Make sure your thermal printer is turned on, in pairing mode, and nearby.
                </Text>
              </View>
            ) : (
              <FlatList
                data={scannedDevices}
                keyExtractor={(item) => item.address}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const isCurrent = connectedPrinter?.address === item.address;
                  return (
                    <TouchableOpacity
                      onPress={() => !isCurrent && handleConnect(item)}
                      disabled={isCurrent}
                      className={`flex-row justify-between items-center p-3 border-b border-slate-100 rounded-xl mb-1 bg-white ${isCurrent ? 'opacity-65' : ''}`}
                      activeOpacity={0.7}
                    >
                      <View className="flex-row items-center">
                        <View className="w-8 h-8 rounded-lg bg-orange-50 justify-center items-center mr-3">
                          <MaterialCommunityIcons name="printer" size={16} color="#F97316" />
                        </View>
                        <View>
                          <Text className="text-slate-800 text-xs font-bold">{item.name}</Text>
                          <Text className="text-slate-400 text-[9px] mt-0.5">{item.address}</Text>
                        </View>
                      </View>
                      
                      {isCurrent ? (
                        <View className="bg-emerald-50 px-2 py-1 rounded-md">
                          <Text className="text-emerald-700 text-[9px] font-bold">Active</Text>
                        </View>
                      ) : (
                        <View className="bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-md">
                          <Text className="text-slate-600 text-[9px] font-semibold">Connect</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>

          {/* Quick Footer Action */}
          <AppButton
            title="Done"
            onPress={onClose}
            variant="primary"
            size="md"
          />
        </View>
      </View>
    </Modal>
  );
}
