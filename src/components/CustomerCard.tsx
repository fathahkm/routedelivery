import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppCard from './AppCard';
import DueBadge from './DueBadge';
import { CustomerSummary } from '../services/api/customerApi';

interface CustomerCardProps {
  customer: CustomerSummary;
  onPress?: () => void;
  onCollectPress?: () => void;
}

export default function CustomerCard({
  customer,
  onPress,
  onCollectPress,
}: CustomerCardProps) {
  const { name, phone, address, route, currentDue, creditLimit, isActive } = customer;

  return (
    <AppCard className="mb-3.5 py-4 border border-slate-100/80 bg-white">
      <TouchableOpacity onPress={onPress} activeOpacity={0.7} className="flex-1">
        {/* Route Name & Active Status Indicator */}
        <View className="flex-row justify-between items-center mb-1">
          <View className="flex-row items-center">
            <View className="bg-slate-100 px-2 py-0.5 rounded flex-row items-center">
              <MaterialCommunityIcons name="map-marker-distance" size={10} color="#64748B" className="mr-1" />
              <Text className="text-slate-500 text-[9px] font-bold uppercase tracking-wider">
                {route?.name || 'Unassigned Route'}
              </Text>
            </View>
            {!isActive && (
              <View className="bg-rose-50 px-2 py-0.5 rounded ml-2 border border-rose-100">
                <Text className="text-rose-600 text-[9px] font-bold uppercase tracking-wider">
                  Deactivated
                </Text>
              </View>
            )}
          </View>
          <DueBadge due={currentDue} creditLimit={creditLimit} showIcon={true} />
        </View>

        {/* Customer Name */}
        <Text className={`text-slate-800 text-base font-extrabold leading-tight mt-1 ${!isActive ? 'opacity-50' : ''}`}>
          {name}
        </Text>

        {/* Details and Phone */}
        <View className="flex-row items-center mt-1">
          <MaterialCommunityIcons name="phone-outline" size={12} color="#94A3B8" />
          <Text className="text-slate-400 text-xs font-semibold ml-1.5">{phone}</Text>
        </View>

        {/* Action and Address footer */}
        <View className="flex-row justify-between items-end mt-3 pt-3 border-t border-slate-50">
          <View className="flex-1 mr-3">
            {address ? (
              <View className="flex-row items-center">
                <MaterialCommunityIcons name="map-marker-outline" size={10} color="#94A3B8" />
                <Text className="text-slate-400 text-[9px] font-semibold ml-1.5 truncate max-w-[200px]" numberOfLines={1}>
                  {address}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Quick Collect Button */}
          {isActive && currentDue > 0 && onCollectPress && (
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                onCollectPress();
              }}
              className="bg-orange-50 hover:bg-orange-100 border border-orange-100 px-3 py-1.5 rounded-xl flex-row items-center justify-center"
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="cash-multiple" size={14} color="#F97316" className="mr-1.5" />
              <Text className="text-primary text-[10px] font-bold uppercase tracking-wide">
                Collect
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    </AppCard>
  );
}
