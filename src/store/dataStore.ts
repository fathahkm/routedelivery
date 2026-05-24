import { Platform } from 'react-native';
import { create } from 'zustand';
import { getDB } from '../database/db';
import { expenseApi } from '../services/api/expenseApi';
import { Bill, BillItem, Customer, Expense, Product, Purchase, PurchaseItem, Route, Supplier } from '../types';
import { useSyncStore } from './syncStore';

interface DataState {
  products: Product[];
  customers: Customer[];
  routes: Route[];
  suppliers: Supplier[];
  purchases: Purchase[];
  expenses: Expense[];
  bills: Bill[];
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchData: () => Promise<void>;
  
  // Products
  addProduct: (product: Omit<Product, 'stock'> & { stock?: number }) => Promise<void>;
  updateProductStock: (id: string, stock: number) => Promise<void>;

  // Customers
  addCustomer: (customer: Customer) => Promise<void>;
  collectPayment: (customerId: string, amount: number) => Promise<void>;

  // Routes
  addRoute: (route: Route) => Promise<void>;

  // Suppliers
  addSupplier: (supplier: Supplier) => Promise<void>;

  // Purchases
  addPurchase: (purchase: Purchase, items: Omit<PurchaseItem, 'purchase_id'>[]) => Promise<void>;

  // Bills
  addBill: (bill: Bill, items: Omit<BillItem, 'bill_id'>[]) => Promise<void>;

  // Expenses
  addExpense: (expense: Expense) => Promise<void>;
}

export const useDataStore = create<DataState>((set, get) => ({
  products: [],
  customers: [],
  routes: [],
  suppliers: [],
  purchases: [],
  expenses: [],
  bills: [],
  isLoading: false,
  error: null,

  fetchData: async () => {
    // On web, SQLite is unavailable. The app fetches all data from the
    // backend API via TanStack Query instead. Skip local DB reads.
    if (Platform.OS === 'web') {
      set({ isLoading: false });
      return;
    }
    set({ isLoading: true, error: null });
    try {
      const db = await getDB();
      
      const products = await db.getAllAsync<Product>('SELECT * FROM products ORDER BY name ASC');
      const customers = await db.getAllAsync<Customer>('SELECT * FROM customers ORDER BY name ASC');
      const routes = await db.getAllAsync<Route>('SELECT * FROM routes ORDER BY name ASC');
      const suppliers = await db.getAllAsync<Supplier>('SELECT * FROM suppliers ORDER BY name ASC');
      const expenses = await db.getAllAsync<Expense>('SELECT * FROM expenses ORDER BY expense_date DESC');
      
      // Fetch bills with customer names resolved
      const bills = await db.getAllAsync<Bill>(`
        SELECT b.*, c.name as customer_name 
        FROM bills b 
        LEFT JOIN customers c ON b.customer_id = c.id 
        ORDER BY b.bill_date DESC, b.id DESC
      `);

      // Fetch purchases with supplier names resolved
      const purchases = await db.getAllAsync<Purchase>(`
        SELECT p.*, s.name as supplier_name 
        FROM purchases p 
        LEFT JOIN suppliers s ON p.supplier_id = s.id 
        ORDER BY p.purchase_date DESC, p.id DESC
      `);

      set({
        products,
        customers,
        routes,
        suppliers,
        expenses,
        bills,
        isLoading: false
      });
    } catch (e: any) {
      console.error('Error fetching database:', e);
      set({ error: e.message || 'Failed to fetch data', isLoading: false });
    }
  },

  addProduct: async (product) => {
    try {
      const db = await getDB();
      const stock = product.stock ?? 0;
      await db.runAsync(
        'INSERT INTO products (id, name, code, selling_price, purchase_price, stock, min_stock, unit) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [product.id, product.name, product.code, product.selling_price, product.purchase_price, stock, product.min_stock, product.unit]
      );
      await get().fetchData();
    } catch (e: any) {
      console.error('Add product failed:', e);
      throw e;
    }
  },

  updateProductStock: async (id, stock) => {
    try {
      const db = await getDB();
      await db.runAsync('UPDATE products SET stock = ? WHERE id = ?', [stock, id]);
      set((state) => ({
        products: state.products.map((p) => (p.id === id ? { ...p, stock } : p)),
      }));
    } catch (e: any) {
      console.error('Update stock failed:', e);
      throw e;
    }
  },

  addCustomer: async (customer) => {
    try {
      const db = await getDB();
      await db.runAsync(
        'INSERT INTO customers (id, name, phone, route_id, due_amount) VALUES (?, ?, ?, ?, ?)',
        [customer.id, customer.name, customer.phone, customer.route_id, customer.due_amount]
      );
      await get().fetchData();
    } catch (e: any) {
      console.error('Add customer failed:', e);
      throw e;
    }
  },

  collectPayment: async (customerId, amount) => {
    try {
      const db = await getDB();
      const customer = get().customers.find((c) => c.id === customerId);
      if (!customer) return;

      const currentDue = customer.due_amount;
      const newDue = Math.max(0, currentDue - amount);

      // 1. Update customer due amount
      await db.runAsync('UPDATE customers SET due_amount = ? WHERE id = ?', [newDue, customerId]);

      // 2. Log payment as a special bill (or just reduce due amount)
      const today = new Date().toISOString().split('T')[0];
      const paymentBillId = 'pay_' + Math.random().toString(36).substr(2, 9);
      
      await db.runAsync(
        'INSERT INTO bills (id, customer_id, bill_date, total_amount, discount, paid_amount, payment_method, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [paymentBillId, customerId, today, 0.0, 0.0, amount, 'UPI', 'Paid']
      );

      // 3. Queue collection to cloud sync
      void useSyncStore.getState().addToQueue('collection', {
        customer_id: customerId,
        amount,
        payment_method: 'UPI',
        payment_date: today,
        remarks: 'Offline Customer Payment Collection'
      });

      await get().fetchData();
    } catch (e: any) {
      console.error('Payment collection failed:', e);
      throw e;
    }
  },

  addRoute: async (route) => {
    try {
      const db = await getDB();
      await db.runAsync(
        'INSERT INTO routes (id, name, description) VALUES (?, ?, ?)',
        [route.id, route.name, route.description]
      );
      await get().fetchData();
    } catch (e: any) {
      console.error('Add route failed:', e);
      throw e;
    }
  },

  addSupplier: async (supplier) => {
    try {
      const db = await getDB();
      await db.runAsync(
        'INSERT INTO suppliers (id, name, phone, due_amount) VALUES (?, ?, ?, ?)',
        [supplier.id, supplier.name, supplier.phone, supplier.due_amount]
      );
      await get().fetchData();
    } catch (e: any) {
      console.error('Add supplier failed:', e);
      throw e;
    }
  },

  addPurchase: async (purchase, items) => {
    try {
      const db = await getDB();
      
      // 1. Insert Purchase
      await db.runAsync(
        'INSERT INTO purchases (id, supplier_id, purchase_date, total_amount, paid_amount, status) VALUES (?, ?, ?, ?, ?, ?)',
        [purchase.id, purchase.supplier_id, purchase.purchase_date, purchase.total_amount, purchase.paid_amount, purchase.status]
      );

      // 2. Insert items and update stock
      for (const item of items) {
        const itemId = 'pi_' + Math.random().toString(36).substr(2, 9);
        await db.runAsync(
          'INSERT INTO purchase_items (id, purchase_id, product_id, quantity, purchase_price) VALUES (?, ?, ?, ?, ?)',
          [itemId, purchase.id, item.product_id, item.quantity, item.purchase_price]
        );

        // Fetch current stock
        const currentProd = get().products.find(p => p.id === item.product_id);
        const newStock = (currentProd?.stock ?? 0) + item.quantity;
        
        await db.runAsync('UPDATE products SET stock = ? WHERE id = ?', [newStock, item.product_id]);
      }

      // 3. Update supplier balance if partially paid or pending
      const unpaid = purchase.total_amount - purchase.paid_amount;
      if (unpaid > 0) {
        const supplier = get().suppliers.find(s => s.id === purchase.supplier_id);
        const newDue = (supplier?.due_amount ?? 0) + unpaid;
        await db.runAsync('UPDATE suppliers SET due_amount = ? WHERE id = ?', [newDue, purchase.supplier_id]);
      }

      // 4. Queue purchase to cloud sync
      void useSyncStore.getState().addToQueue('purchase', {
        supplier_id: purchase.supplier_id,
        items,
        paid_amount: purchase.paid_amount,
        invoice_number: purchase.id,
        notes: purchase.status || ''
      });

      await get().fetchData();
    } catch (e: any) {
      console.error('Purchase creation failed:', e);
      throw e;
    }
  },

  addBill: async (bill, items) => {
    try {
      const db = await getDB();

      // 1. Insert Bill
      await db.runAsync(
        'INSERT INTO bills (id, customer_id, bill_date, total_amount, discount, paid_amount, payment_method, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [bill.id, bill.customer_id, bill.bill_date, bill.total_amount, bill.discount, bill.paid_amount, bill.payment_method, bill.status]
      );

      // 2. Insert items and update stock
      for (const item of items) {
        const itemId = 'bi_' + Math.random().toString(36).substr(2, 9);
        await db.runAsync(
          'INSERT INTO bill_items (id, bill_id, product_id, quantity, price) VALUES (?, ?, ?, ?, ?)',
          [itemId, bill.id, item.product_id, item.quantity, item.price]
        );

        // Fetch current stock
        const currentProd = get().products.find(p => p.id === item.product_id);
        const newStock = Math.max(0, (currentProd?.stock ?? 0) - item.quantity); // Avoid negative stocks
        
        await db.runAsync('UPDATE products SET stock = ? WHERE id = ?', [newStock, item.product_id]);
      }

      // 3. Update customer outstanding balance
      const unpaid = bill.total_amount - bill.paid_amount;
      if (unpaid > 0) {
        const customer = get().customers.find(c => c.id === bill.customer_id);
        const newDue = (customer?.due_amount ?? 0) + unpaid;
        await db.runAsync('UPDATE customers SET due_amount = ? WHERE id = ?', [newDue, bill.customer_id]);
      }

      // 4. Queue bill to cloud sync
      void useSyncStore.getState().addToQueue('bill', {
        bill_number: bill.id,
        customer_id: bill.customer_id,
        items,
        discount: bill.discount || 0,
        paid_amount: bill.paid_amount || 0,
        notes: bill.status || ''
      });

      await get().fetchData();
    } catch (e: any) {
      console.error('Sales Bill creation failed:', e);
      throw e;
    }
  },

  addExpense: async (expense) => {
    try {
      const db = await getDB();

      // On web `getDB()` returns null (SQLite not available). Use API instead.
      if (!db) {
        try {
          await expenseApi.create({
            title: expense.remarks || expense.category || 'Expense',
            category: expense.category,
            amount: expense.amount,
            date: expense.expense_date,
            notes: expense.remarks,
          });
        } catch (apiErr) {
          console.error('Expense API create failed (web):', apiErr);
          throw apiErr;
        }

        // On web the app's data is served via API; refetching local store is a no-op.
        return;
      }

      await db.runAsync(
        'INSERT INTO expenses (id, category, amount, expense_date, remarks) VALUES (?, ?, ?, ?, ?)',
        [expense.id, expense.category, expense.amount, expense.expense_date, expense.remarks]
      );

      // Queue expense to cloud sync for offline/native mode
      void useSyncStore.getState().addToQueue('expense', {
        remarks: expense.remarks || 'Operational Cost',
        category: expense.category.toLowerCase().includes('fuel') ? 'fuel' : 'miscellaneous',
        amount: expense.amount,
        expense_date: expense.expense_date,
      });

      await get().fetchData();
    } catch (e: any) {
      console.error('Add expense failed:', e);
      throw e;
    }
  },
}));
