import * as SecureStore from 'expo-secure-store';

const memoryStore = new Map<string, string>();

export const secureStore = {
  async getItem(key: string) {
    const isAvailable = await SecureStore.isAvailableAsync();
    if (isAvailable) {
      return SecureStore.getItemAsync(key);
    }
    return memoryStore.get(key) ?? null;
  },
  async setItem(key: string, value: string) {
    const isAvailable = await SecureStore.isAvailableAsync();
    if (isAvailable) {
      await SecureStore.setItemAsync(key, value);
      return;
    }
    memoryStore.set(key, value);
  },
  async deleteItem(key: string) {
    const isAvailable = await SecureStore.isAvailableAsync();
    if (isAvailable) {
      await SecureStore.deleteItemAsync(key);
      return;
    }
    memoryStore.delete(key);
  },
};
