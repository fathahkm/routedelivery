export interface Product {
  id: string;
  name: string;
  code: string; // SKU or Barcode
  selling_price: number;
  purchase_price: number;
  stock: number;
  min_stock: number;
  unit: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  route_id: string;
  due_amount: number;
}

export interface Route {
  id: string;
  name: string;
  description: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  due_amount: number;
}

export interface Purchase {
  id: string;
  supplier_id: string;
  supplier_name?: string; // resolved in joins
  purchase_date: string;
  total_amount: number;
  paid_amount: number;
  status: 'Paid' | 'Pending' | 'Partially Paid';
}

export interface PurchaseItem {
  id: string;
  purchase_id: string;
  product_id: string;
  product_name?: string;
  quantity: number;
  purchase_price: number;
}

export interface Bill {
  id: string;
  customer_id: string;
  customer_name?: string; // resolved in joins
  bill_date: string;
  total_amount: number;
  discount: number;
  paid_amount: number;
  payment_method: 'Cash' | 'UPI' | 'Credit';
  status: 'Paid' | 'Pending' | 'Partially Paid';
}

export interface BillItem {
  id: string;
  bill_id: string;
  product_id: string;
  product_name?: string;
  quantity: number;
  price: number;
}

export interface Expense {
  id: string;
  category: string;
  amount: number;
  expense_date: string;
  remarks: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
