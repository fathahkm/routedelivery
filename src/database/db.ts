import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let initPromise: Promise<void> | null = null;

/**
 * SQLite via expo-sqlite uses a WebAssembly OPFS backend on the web,
 * which requires an exclusive file lock. This lock ALWAYS fails on:
 *   - Multiple browser tabs
 *   - Browser hot-reloads
 *   - Any non-native (web) environment
 *
 * On web, we skip SQLite entirely. The app uses the backend API (MongoDB)
 * as the data source. SQLite is only for offline support on Android/iOS.
 */
const IS_NATIVE = Platform.OS === 'android' || Platform.OS === 'ios';

export async function getDB(): Promise<SQLite.SQLiteDatabase> {
  // SQLite OPFS is not available on web — skip silently
  if (!IS_NATIVE) {
    return null as unknown as SQLite.SQLiteDatabase;
  }
  if (dbInstance) return dbInstance;
  if (!dbPromise) {
    dbPromise = (async () => {
      try {
        const db = await SQLite.openDatabaseAsync('delivery_billing.db');
        return db;
      } catch (err: any) {
        dbPromise = null;
        console.error('SQLite open failed (native only):', err);
        throw err;
      }
    })();
  }
  dbInstance = await dbPromise;
  return dbInstance;
}

export async function initDatabase(): Promise<void> {
  // Web platform: SQLite is unavailable — skip initialization entirely.
  // All data is fetched from the MongoDB backend via the REST API on web.
  if (!IS_NATIVE) {
    console.log('[DB] Web platform detected — SQLite skipped. Using API-only mode.');
    return;
  }

  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    try {
      const db = await getDB();

      // Create tables in a transaction or sequential execution
      await db.execAsync(`
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS routes (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT
        );

        CREATE TABLE IF NOT EXISTS customers (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          phone TEXT,
          route_id TEXT,
          due_amount REAL DEFAULT 0.0,
          FOREIGN KEY (route_id) REFERENCES routes (id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS products (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          code TEXT UNIQUE,
          selling_price REAL NOT NULL,
          purchase_price REAL NOT NULL,
          stock INTEGER NOT NULL DEFAULT 0,
          min_stock INTEGER DEFAULT 5,
          unit TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS suppliers (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          phone TEXT,
          due_amount REAL DEFAULT 0.0
        );

        CREATE TABLE IF NOT EXISTS purchases (
          id TEXT PRIMARY KEY,
          supplier_id TEXT,
          purchase_date TEXT NOT NULL,
          total_amount REAL NOT NULL,
          paid_amount REAL NOT NULL,
          status TEXT NOT NULL,
          FOREIGN KEY (supplier_id) REFERENCES suppliers (id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS purchase_items (
          id TEXT PRIMARY KEY,
          purchase_id TEXT,
          product_id TEXT,
          quantity INTEGER NOT NULL,
          purchase_price REAL NOT NULL,
          FOREIGN KEY (purchase_id) REFERENCES purchases (id) ON DELETE CASCADE,
          FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS bills (
          id TEXT PRIMARY KEY,
          customer_id TEXT,
          bill_date TEXT NOT NULL,
          total_amount REAL NOT NULL,
          discount REAL DEFAULT 0.0,
          paid_amount REAL NOT NULL,
          payment_method TEXT NOT NULL,
          status TEXT NOT NULL,
          FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS bill_items (
          id TEXT PRIMARY KEY,
          bill_id TEXT,
          product_id TEXT,
          quantity INTEGER NOT NULL,
          price REAL NOT NULL,
          FOREIGN KEY (bill_id) REFERENCES bills (id) ON DELETE CASCADE,
          FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS expenses (
          id TEXT PRIMARY KEY,
          category TEXT NOT NULL,
          amount REAL NOT NULL,
          expense_date TEXT NOT NULL,
          remarks TEXT
        );

        CREATE TABLE IF NOT EXISTS sync_queue (
          id TEXT PRIMARY KEY,
          operation_type TEXT NOT NULL,
          payload TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          retry_count INTEGER DEFAULT 0,
          error_message TEXT,
          created_at TEXT NOT NULL
        );
      `);

      // Check if tables are empty and seed default values
      const count = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM products');
      if (count && count.count === 0) {
        await seedDefaultData(db);
      }
    } catch (err) {
      initPromise = null;
      throw err;
    }
  })();

  return initPromise;
}

async function seedDefaultData(db: SQLite.SQLiteDatabase): Promise<void> {
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  // Seed Routes
  await db.runAsync(`INSERT INTO routes (id, name, description) VALUES 
    ('r1', 'Downtown Delivery Route', 'Main commercial block deliveries'),
    ('r2', 'Highway North Route', 'Residential townships and supermarkets'),
    ('r3', 'Industrial West Route', 'Factory stores and industrial canteens')`);

  // Seed Customers
  await db.runAsync(`INSERT INTO customers (id, name, phone, route_id, due_amount) VALUES 
    ('c1', 'Sharma Groceries & Dairy', '9876543210', 'r1', 12500.0),
    ('c2', 'Metro Supermarket', '9123456789', 'r2', 4500.0),
    ('c3', 'Pooja Sweet House', '9812345670', 'r1', 0.0),
    ('c4', 'Apex Canteen Services', '9765432109', 'r3', 8200.0)`);

  // Seed Products
  await db.runAsync(`INSERT INTO products (id, name, code, selling_price, purchase_price, stock, min_stock, unit) VALUES 
    ('p1', 'Premium Dairy Milk 1L', 'SKU-MILK-1L', 60.0, 48.0, 120, 15, 'Pcs'),
    ('p2', 'Farm Fresh Butter 500g', 'SKU-BUTTER-500', 250.0, 210.0, 3, 8, 'Pcs'),
    ('p3', 'Organic Greek Yogurt 200g', 'SKU-YOGURT-200', 45.0, 35.0, 45, 10, 'Pcs'),
    ('p4', 'Processed Cheese Slices 200g', 'SKU-CHEESE-200', 140.0, 115.0, 18, 5, 'Pcs'),
    ('p5', 'Fresh Whipping Cream 1L', 'SKU-CREAM-1L', 180.0, 150.0, 4, 6, 'Pcs')`);

  // Seed Suppliers
  await db.runAsync(`INSERT INTO suppliers (id, name, phone, due_amount) VALUES 
    ('s1', 'Hindustan Dairy Farms', '8888777766', 15000.0),
    ('s2', 'Apex Packaging Industries', '7777666655', 2400.0)`);

  // Seed Purchases
  await db.runAsync(`INSERT INTO purchases (id, supplier_id, purchase_date, total_amount, paid_amount, status) VALUES 
    ('pur1', 's1', '${yesterday}', 25000.0, 20000.0, 'Partially Paid'),
    ('pur2', 's2', '${yesterday}', 4800.0, 4800.0, 'Paid')`);

  // Seed Purchase Items
  await db.runAsync(`INSERT INTO purchase_items (id, purchase_id, product_id, quantity, purchase_price) VALUES 
    ('pi1', 'pur1', 'p1', 200, 48.0),
    ('pi2', 'pur1', 'p2', 50, 210.0),
    ('pi3', 'pur2', 'p5', 32, 150.0)`);

  // Seed Sales Bills
  await db.runAsync(`INSERT INTO bills (id, customer_id, bill_date, total_amount, discount, paid_amount, payment_method, status) VALUES 
    ('b1', 'c1', '${today}', 3200.0, 100.0, 3000.0, 'UPI', 'Partially Paid'),
    ('b2', 'c2', '${today}', 1250.0, 0.0, 1250.0, 'Cash', 'Paid'),
    ('b3', 'c3', '${yesterday}', 900.0, 50.0, 0.0, 'Credit', 'Unpaid')`);

  // Seed Bill Items
  await db.runAsync(`INSERT INTO bill_items (id, bill_id, product_id, quantity, price) VALUES 
    ('bi1', 'b1', 'p1', 30, 60.0),
    ('bi2', 'b1', 'p2', 5, 250.0),
    ('bi3', 'b2', 'p3', 10, 45.0),
    ('bi4', 'b2', 'p4', 5, 140.0),
    ('bi5', 'b3', 'p1', 15, 60.0)`);

  // Seed Expenses
  await db.runAsync(`INSERT INTO expenses (id, category, amount, expense_date, remarks) VALUES 
    ('e1', 'Fuel & Transport', 850.0, '${today}', 'Delivery truck fuel refill'),
    ('e2', 'Refreshments', 150.0, '${today}', 'Evening tea and snacks for loaders')`);
}
