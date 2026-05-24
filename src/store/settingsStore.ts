import { create } from 'zustand';
import { secureStore } from '../services/secureStore';

interface ShopSettings {
  shopName: string;
  phone: string;
  address: string;
  billPrefix: string;
  receiptFooter: string;
}

interface SettingsState {
  shopSettings: ShopSettings;
  darkMode: boolean;
  useGPS: boolean;
  
  initializeSettings: () => Promise<void>;
  updateShopSettings: (settings: Partial<ShopSettings>) => Promise<void>;
  setDarkMode: (value: boolean) => Promise<void>;
  setUseGPS: (value: boolean) => Promise<void>;
}

const DEFAULT_SHOP_SETTINGS: ShopSettings = {
  shopName: 'Golden Dairy Distributors',
  phone: '+91 98765 43210',
  address: 'Plot 42, Wholesale Market, Sector 18, Noida',
  billPrefix: 'BILL-2026-',
  receiptFooter: 'Thank you for your business! Please clear dues on time.',
};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  shopSettings: DEFAULT_SHOP_SETTINGS,
  darkMode: false,
  useGPS: true,

  initializeSettings: async () => {
    try {
      const saved = await secureStore.getItem('app_shop_settings');
      const savedDark = await secureStore.getItem('app_dark_mode');
      const savedGPS = await secureStore.getItem('app_use_gps');
      
      set({
        shopSettings: saved ? JSON.parse(saved) : DEFAULT_SHOP_SETTINGS,
        darkMode: savedDark === 'true',
        useGPS: savedGPS !== 'false', // Default true
      });
    } catch (err) {
      console.warn('Failed to load shop settings:', err);
    }
  },

  updateShopSettings: async (settings) => {
    try {
      const updated = { ...get().shopSettings, ...settings };
      set({ shopSettings: updated });
      await secureStore.setItem('app_shop_settings', JSON.stringify(updated));
    } catch (err) {
      console.error('Failed to save shop settings:', err);
    }
  },

  setDarkMode: async (value) => {
    try {
      set({ darkMode: value });
      await secureStore.setItem('app_dark_mode', value ? 'true' : 'false');
    } catch (err) {
      console.error('Failed to save dark mode setting:', err);
    }
  },

  setUseGPS: async (value) => {
    try {
      set({ useGPS: value });
      await secureStore.setItem('app_use_gps', value ? 'true' : 'false');
    } catch (err) {
      console.error('Failed to save GPS tracking setting:', err);
    }
  },
}));
