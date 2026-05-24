import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Text, TouchableOpacity, View } from 'react-native';
import { routeApi, RouteSummary } from '../services/api/routeApi';

interface RouteSelectorProps {
  selectedRouteId?: string;
  onSelect: (route: RouteSummary | null) => void;
  label?: string;
  error?: string;
}

export default function RouteSelector({
  selectedRouteId,
  onSelect,
  label = 'Assigned Route',
  error,
}: RouteSelectorProps) {
  const [modalVisible, setModalVisible] = useState(false);

  // Fetch routes via TanStack Query
  const { data: routes = [], isLoading } = useQuery({
    queryKey: ['routes'],
    queryFn: routeApi.list,
  });

  const selectedRoute = routes.find((r) => r.id === selectedRouteId);

  const handleSelect = (route: RouteSummary | null) => {
    onSelect(route);
    setModalVisible(false);
  };

  return (
    <View className="mb-4">
      {label && <Text className="text-slate-700 text-xs font-bold mb-1.5 ml-1">{label}</Text>}

      <TouchableOpacity
        onPress={() => setModalVisible(true)}
        activeOpacity={0.7}
        className={`flex-row justify-between items-center bg-white border rounded-xl p-3.5 ${
          error ? 'border-red-500' : 'border-slate-200'
        }`}
      >
        <View className="flex-row items-center">
          <MaterialCommunityIcons name="map-marker-distance" size={18} color="#F97316" className="mr-2" />
          <Text className={`text-sm ${selectedRoute ? 'text-slate-800 font-semibold' : 'text-slate-400'}`}>
            {selectedRoute ? `${selectedRoute.name}` : 'Choose route...'}
          </Text>
        </View>
        <MaterialCommunityIcons name="chevron-down" size={18} color="#64748B" />
      </TouchableOpacity>

      {error ? (
        <Text className="text-red-500 text-[10px] mt-1 ml-1.5 font-medium">{error}</Text>
      ) : null}

      <Modal visible={modalVisible} animationType="fade" transparent={true} onRequestClose={() => setModalVisible(false)}>
        <View className="flex-1 bg-black/50 justify-center items-center px-4">
          <View className="bg-white rounded-[28px] w-full max-w-[420px] max-h-[70%] px-4 pt-6 pb-6">
            {/* Header */}
            <View className="flex-row justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <View className="flex-row items-center">
                <MaterialCommunityIcons name="map-marker-distance" size={20} color="#F97316" className="mr-2" />
                <Text className="text-slate-800 text-base font-extrabold">Select Route Network</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} className="p-1 bg-slate-100 rounded-full">
                <MaterialCommunityIcons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Clear selection option */}
            <TouchableOpacity
              onPress={() => handleSelect(null)}
              className="flex-row items-center p-3 border border-slate-100 rounded-xl mb-2.5 bg-slate-50"
            >
              <MaterialCommunityIcons name="map-marker-off" size={16} color="#64748B" className="mr-2" />
              <Text className="text-slate-600 text-xs font-bold">Unassigned / None</Text>
            </TouchableOpacity>

            {/* Routes List */}
            {isLoading ? (
              <View className="flex-1 justify-center items-center">
                <ActivityIndicator size="large" color="#F97316" />
                <Text className="text-slate-400 text-xs font-semibold mt-2">Loading route network...</Text>
              </View>
            ) : (
              <FlatList
                data={routes}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const isSelected = selectedRouteId === item.id;
                  return (
                    <TouchableOpacity
                      onPress={() => handleSelect(item)}
                      activeOpacity={0.7}
                      className={`flex-row justify-between items-center p-3 border rounded-xl mb-2.5 ${
                        isSelected
                          ? 'bg-orange-50/50 border-orange-500'
                          : 'bg-slate-50 border-slate-100'
                      }`}
                    >
                      <View className="flex-1 mr-3">
                        <Text className="text-slate-800 text-xs font-bold">{item.name}</Text>
                        {item.description ? (
                          <Text className="text-slate-400 text-[9px] mt-0.5" numberOfLines={1}>
                            {item.description}
                          </Text>
                        ) : null}
                      </View>
                      <View className="bg-slate-200/80 px-2 py-0.5 rounded-full">
                        <Text className="text-slate-500 text-[8px] font-bold">
                          {item.customerCount || 0} clients
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
