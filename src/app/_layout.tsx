import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import LoadingSpinner from '../components/LoadingSpinner';
import { initDatabase } from '../database/db';
import '../global.css';
import { useAuthStore } from '../store/authStore';
import { useDataStore } from '../store/dataStore';
import { usePrinterStore } from '../store/printerStore';
import { paperTheme } from '../theme/theme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
    },
  },
});

import { useSyncStore } from '../store/syncStore';
import { useSettingsStore } from '../store/settingsStore';

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const fetchData = useDataStore((state) => state.fetchData);
  const restoreSession = useAuthStore((state) => state.restoreSession);
  const authStatus = useAuthStore((state) => state.status);
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    async function setupApp() {
      try {
        // Initialize SQLite DB tables and seed mock data
        await initDatabase();
        // Populate local Zustand state from database
        await fetchData();
        // Initialize local background sync queue
        await useSyncStore.getState().initializeStore();
        // Initialize user settings
        await useSettingsStore.getState().initializeSettings();
        // Reconnect preferred printer
        await usePrinterStore.getState().loadPreferredAndReconnect();
        setDbReady(true);
      } catch (error) {
        console.error('Failed to initialize app database:', error);
        setDbReady(true); // Don't block screen forever, let app handle failures
      }
    }
    setupApp();
  }, [fetchData]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    if (authStatus === 'loading') {
      return;
    }

    const inAuthGroup = segments[0] === '(auth)';
    const isAuthenticated = authStatus === 'authenticated';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    }

    if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [authStatus, router, segments]);

  if (!dbReady || authStatus === 'loading') {
    return (
      <LoadingSpinner
        message={
          dbReady ? 'Restoring session...' : 'Initializing Local Engine...'
        }
      />
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <PaperProvider theme={paperTheme}>
        <StatusBar style="dark" backgroundColor="#FFFFFF" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#F8FAFC' },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="routes" options={{ headerShown: false }} />
          <Stack.Screen name="suppliers" options={{ headerShown: false }} />
          <Stack.Screen name="purchases" options={{ headerShown: false }} />
          <Stack.Screen name="bills" options={{ headerShown: false }} />
          <Stack.Screen name="products" options={{ headerShown: false }} />
          <Stack.Screen name="customers" options={{ headerShown: false }} />
          <Stack.Screen name="expenses" options={{ headerShown: false }} />
          <Stack.Screen name="reports" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ headerShown: false }} />
        </Stack>
      </PaperProvider>
    </QueryClientProvider>
  );
}
