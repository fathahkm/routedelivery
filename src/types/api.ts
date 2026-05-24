export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown;
};

export type Supplier = {
  id: string;
  name: string;
  phone: string;
  address?: string;
  notes?: string;
  totalPending: number;
  createdAt?: string;
  updatedAt?: string;
};

export type SupplierLedgerEntry = {
  id: string;
  supplier: string;
  transactionType: string;
  referenceType: string;
  referenceId: string;
  debit: number;
  credit: number;
  balance: number;
  notes?: string;
  createdAt?: string;
};

export type SupplierPayment = {
  id: string;
  supplier: string;
  amount: number;
  paymentDate: string;
  reference?: string;
  notes?: string;
  createdAt?: string;
};

export type SupplierSummary = {
  supplier: Supplier;
  ledgerSummary: {
    totalDebit: number;
    totalCredit: number;
    lastBalance: number;
  };
  recentPurchases: PurchaseSummary[];
  recentPayments: SupplierPayment[];
};

export type ProductSummary = {
  id: string;
  name: string;
  sku: string;
  unit?: string;
  purchasePrice: number;
  sellingPrice: number;
  currentStock: number;
};

export type PurchaseItemInput = {
  product: string;
  quantity: number;
  purchasePrice: number;
};

export type PurchaseItem = {
  product: ProductSummary;
  quantity: number;
  purchasePrice: number;
  subtotal: number;
};

export type PurchaseSummary = {
  id: string;
  supplier: Supplier;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: string;
  invoiceNumber?: string;
  createdAt?: string;
};

export type PurchaseDetail = {
  id: string;
  supplier: Supplier;
  items: PurchaseItem[];
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: string;
  invoiceNumber?: string;
  notes?: string;
  createdAt?: string;
};

export type ProductPurchaseHistoryItem = {
  id: string;
  supplier: Supplier;
  items: PurchaseItem[];
  totalAmount: number;
  createdAt?: string;
};
