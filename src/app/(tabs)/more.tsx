import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppHeader from '../../components/AppHeader';

interface MenuItemProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  subtitle: string;
  route: string;
  iconBg: string;
  iconColor: string;
}

export default function MoreScreen() {
  const router = useRouter();

  const menuItems: MenuItemProps[] = [
    {
      icon: 'routes',
      title: 'Routes',
      subtitle: 'Manage Delivery Zones',
      route: '/routes',
      iconBg: 'bg-orange-50',
      iconColor: '#F97316',
    },
    {
      icon: 'account-supervisor',
      title: 'Suppliers',
      subtitle: 'Wholesalers & Vendors',
      route: '/suppliers',
      iconBg: 'bg-indigo-50',
      iconColor: '#6366F1',
    },
    {
      icon: 'truck-delivery',
      title: 'Purchases',
      subtitle: 'Stock-in Receipts & Dues',
      route: '/purchases',
      iconBg: 'bg-emerald-50',
      iconColor: '#10B981',
    },
    {
      icon: 'receipt',
      title: 'Expenses',
      subtitle: 'Track Operational Costs',
      route: '/expenses',
      iconBg: 'bg-rose-50',
      iconColor: '#EF4444',
    },
    {
      icon: 'chart-box',
      title: 'Reports',
      subtitle: 'Profit, Loss & Stock Dues',
      route: '/reports',
      iconBg: 'bg-cyan-50',
      iconColor: '#06B6D4',
    },
    {
      icon: 'cog',
      title: 'Settings',
      subtitle: 'System & Local Sync',
      route: '/settings',
      iconBg: 'bg-slate-100',
      iconColor: '#475569',
    },
  ];

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title="Operational Systems" subtitle="Secondary Ledgers & Settings" />

      <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
        <Text className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-3.5 ml-1">
          Extended Services
        </Text>

        <View className="flex-row flex-wrap justify-between">
          {menuItems.map((item, idx) => (
            <TouchableOpacity
              key={idx}
              onPress={() => router.push(item.route as any)}
              activeOpacity={0.8}
              className="w-[48%] bg-white border border-slate-100 p-4.5 rounded-3xl mb-4"
              style={{ minHeight: 120 }}
            >
              <View className={`w-9 h-9 rounded-xl ${item.iconBg} justify-center items-center mb-3`}>
                <MaterialCommunityIcons name={item.icon} size={20} color={item.iconColor} />
              </View>
              <Text className="text-slate-800 text-sm font-extrabold mb-0.5">
                {item.title}
              </Text>
              <Text className="text-slate-400 text-[10px] font-semibold leading-normal">
                {item.subtitle}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Quick Info Box */}
        <View className="mt-4 bg-slate-100/50 border border-slate-200/40 rounded-2xl p-4 flex-row items-center">
          <MaterialCommunityIcons name="information" size={18} color="#64748B" className="mr-3" />
          <View className="flex-1">
            <Text className="text-slate-600 text-[10px] font-semibold leading-relaxed">
              This terminal is running offline-first billing syncing directly into SQLite storage. Dues, balances, and catalog items are computed in real-time.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
