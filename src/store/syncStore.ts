import { create } from 'zustand';
import { Platform } from 'react-native';
import { getDB } from '../database/db';
import { billApi } from '../services/api/billApi';
import { paymentApi } from '../services/api/paymentApi';
import { purchaseApi } from '../services/api/purchaseApi';
import { expenseApi } from '../services/api/expenseApi';
import { apiClient } from '../services/apiClient';

export interface SyncItem {
  id: string;
  operation_type: 'bill' | 'collection' | 'purchase' | 'expense';
  payload: string; // JSON String
  status: 'pending' | 'syncing' | 'failed';
  retry_count: number;
  error_message?: string;
  created_at: string;
}

interface SyncState {
  isConnected: boolean;
  isSyncing: boolean;
  pendingCount: number;
  syncQueue: SyncItem[];
  lastSyncTime: string | null;
  
  initializeStore: () => Promise<void>;
  checkConnection: () => Promise<boolean>;
  addToQueue: (operationType: 'bill' | 'collection' | 'purchase' | 'expense', payload: any) => Promise<void>;
  syncPendingItems: () => Promise<void>;
  clearFailedSync: (id: string) => Promise<void>;
}

export const useSyncStore = create<SyncState>((set, get) => {
  // Periodic background checker timer reference
  let pingInterval: any = null;

  return {
    isConnected: true,
    isSyncing: false,
    pendingCount: 0,
    syncQueue: [],
    lastSyncTime: null,

    initializeStore: async () => {
      // On web, SQLite is not available — skip sync queue initialization.
      if (Platform.OS === 'web') return;
      // 1. Load initial queue from SQLite
      try {
        const db = await getDB();
        const rows = await db.getAllAsync<any>(
          'SELECT * FROM sync_queue ORDER BY created_at ASC'
        );
        const queue: SyncItem[] = rows.map((r) => ({
          id: r.id,
          operation_type: r.operation_type,
          payload: r.payload,
          status: r.status,
          retry_count: r.retry_count,
          error_message: r.error_message || undefined,
          created_at: r.created_at,
        }));

        set({
          syncQueue: queue,
          pendingCount: queue.filter((q) => q.status !== 'syncing').length,
        });
      } catch (err) {
        console.error('Failed to load sync queue from SQLite:', err);
      }

      // 2. Start heartbeat network connection pinging every 12 seconds
      if (!pingInterval) {
        pingInterval = setInterval(() => {
          get().checkConnection();
        }, 12000);
      }

      // Run initial connection check and sync
      await get().checkConnection();
    },

    checkConnection: async () => {
      const wasConnected = get().isConnected;
      let connected = false;

      try {
        // Ping a lightweight endpoint to check actual server availability
        await apiClient.get('/reports/dashboard', { timeout: 3500 });
        connected = true;
      } catch (err: any) {
        // If it returns a standard HTTP error code (e.g. 401 Unauthorized), the server IS alive and reachable!
        if (err.response) {
          connected = true;
        } else {
          // Network timeout or connection refused
          connected = false;
        }
      }

      set({ isConnected: connected });

      // If connection was restored, trigger automatic background sync!
      if (connected && !wasConnected && get().pendingCount > 0) {
        void get().syncPendingItems();
      }

      return connected;
    },

    addToQueue: async (operationType, payload) => {
      if (Platform.OS === 'web') return; // No offline queue on web
      try {
        const db = await getDB();
        const id = `${operationType}_ref_${Math.random().toString(36).substr(2, 9)}_${Date.now()}`;
        const serializedPayload = JSON.stringify(payload);
        const createdAt = new Date().toISOString();

        // 1. Insert into SQLite sync queue
        await db.runAsync(
          'INSERT INTO sync_queue (id, operation_type, payload, status, retry_count, created_at) VALUES (?, ?, ?, ?, 0, ?)',
          [id, operationType, serializedPayload, 'pending', createdAt]
        );

        // 2. Update local Zustand state
        const newItem: SyncItem = {
          id,
          operation_type: operationType,
          payload: serializedPayload,
          status: 'pending',
          retry_count: 0,
          created_at: createdAt,
        };

        const updatedQueue = [...get().syncQueue, newItem];
        set({
          syncQueue: updatedQueue,
          pendingCount: updatedQueue.filter((q) => q.status !== 'syncing').length,
        });

        // 3. Attempt to trigger automatic sync if online
        if (get().isConnected) {
          void get().syncPendingItems();
        }
      } catch (err) {
        console.error('Failed to add item to sync queue:', err);
      }
    },

    syncPendingItems: async () => {
      // No sync queue on web — writes go directly to the API
      if (Platform.OS === 'web') return;
      // Prevent duplicate syncing processes running in parallel
      if (get().isSyncing || !get().isConnected) {
        return;
      }

      set({ isSyncing: true });
      const db = await getDB();

      try {
        // Load latest items from SQLite
        const rows = await db.getAllAsync<any>(
          "SELECT * FROM sync_queue WHERE status != 'syncing' ORDER BY created_at ASC"
        );
        const queue: SyncItem[] = rows.map((r) => ({
          id: r.id,
          operation_type: r.operation_type,
          payload: r.payload,
          status: r.status,
          retry_count: r.retry_count,
          error_message: r.error_message || undefined,
          created_at: r.created_at,
        }));

        if (queue.length === 0) {
          set({ isSyncing: false, pendingCount: 0 });
          return;
        }

        for (const item of queue) {
          // Double check internet is still active
          if (!get().isConnected) break;

          try {
            // Update status to syncing in SQLite and state
            await db.runAsync("UPDATE sync_queue SET status = 'syncing' WHERE id = ?", [item.id]);
            set((state) => ({
              syncQueue: state.syncQueue.map((q) =>
                q.id === item.id ? { ...q, status: 'syncing' } : q
              ),
            }));

            // Parse payload for API consumption
            const payload = JSON.parse(item.payload);

            // Execute API based on operation type
            if (item.operation_type === 'bill') {
              // Map local SQLite references to clean MongoDB requests
              await billApi.create({
                billNumber: payload.bill_number,
                customer: payload.customer_id,
                items: payload.items.map((it: any) => ({
                  product: it.product_id,
                  quantity: it.quantity,
                  sellingPrice: it.price,
                })),
                discount: payload.discount || 0,
                paidAmount: payload.paid_amount || 0,
                notes: payload.notes || '',
              });
            } else if (item.operation_type === 'collection') {
              await paymentApi.collectCustomerPayment({
                customerId: payload.customer_id,
                amount: payload.amount,
                paymentMethod: payload.payment_method,
                paymentDate: payload.payment_date,
                reference: payload.reference || item.id, // Idempotency reference
                notes: payload.remarks || '',
              });
            } else if (item.operation_type === 'purchase') {
              await purchaseApi.create({
                supplier: payload.supplier_id,
                items: payload.items.map((it: any) => ({
                  product: it.product_id,
                  quantity: it.quantity,
                  purchasePrice: it.purchase_price,
                })),
                paidAmount: payload.paid_amount || 0,
                invoiceNumber: payload.invoice_number || item.id, // Idempotency key
                notes: payload.notes || '',
              });
            } else if (item.operation_type === 'expense') {
              await expenseApi.create({
                title: payload.remarks || 'Operational Cost',
                category: payload.category || 'miscellaneous',
                amount: payload.amount,
                date: payload.expense_date,
                notes: payload.remarks || '',
              });
            }

            // Sync successful! Remove item from SQLite database
            await db.runAsync('DELETE FROM sync_queue WHERE id = ?', [item.id]);

            // Update Zustand queue
            set((state) => {
              const newQueue = state.syncQueue.filter((q) => q.id !== item.id);
              return {
                syncQueue: newQueue,
                pendingCount: newQueue.filter((q) => q.status !== 'syncing').length,
                lastSyncTime: new Date().toLocaleTimeString(),
              };
            });
          } catch (err: any) {
            console.warn(`Sync failed for queue item ID ${item.id}:`, err);

            // Handle API conflict or verification errors (e.g. bad requests 400)
            const isValidationError = err.response && err.response.status >= 400 && err.response.status < 500;
            const newRetryCount = item.retry_count + 1;
            const errMsg = err.response?.data?.message || err.message || 'Network sync error';

            // Safe conflict strategies: Never silently fail!
            // If the item keeps failing with validation errors (e.g. stock mismatch, deleted products)
            // or has exceeded 5 retry limits, mark as failed so it can be reviewed and retried manually!
            const newStatus: 'pending' | 'syncing' | 'failed' = (isValidationError || newRetryCount >= 5) ? 'failed' : 'pending';

            await db.runAsync(
              'UPDATE sync_queue SET status = ?, retry_count = ?, error_message = ? WHERE id = ?',
              [newStatus, newRetryCount, errMsg, item.id]
            );

            set((state) => {
              const newQueue = state.syncQueue.map((q) =>
                q.id === item.id
                  ? { ...q, status: newStatus, retry_count: newRetryCount, error_message: errMsg }
                  : q
              );
              return {
                syncQueue: newQueue,
                pendingCount: newQueue.filter((q) => q.status !== 'syncing').length,
              };
            });
          }
        }
      } catch (dbErr) {
        console.error('Fatal sync execution error:', dbErr);
      } finally {
        set({ isSyncing: false });
      }
    },

    clearFailedSync: async (id) => {
      if (Platform.OS === 'web') return; // No sync queue on web
      try {
        const db = await getDB();
        await db.runAsync('DELETE FROM sync_queue WHERE id = ?', [id]);
        set((state) => {
          const newQueue = state.syncQueue.filter((q) => q.id !== id);
          return {
            syncQueue: newQueue,
            pendingCount: newQueue.filter((q) => q.status !== 'syncing').length,
          };
        });
      } catch (err) {
        console.error('Failed to delete sync queue item:', err);
      }
    },
  };
});
