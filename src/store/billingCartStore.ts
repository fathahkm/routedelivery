import { create } from 'zustand';
import { CustomerSummary } from '../services/api/customerApi';
import { ProductSummary } from '../services/api/productApi';

export interface CartItem {
  product: ProductSummary;
  quantity: number;
  sellingPrice: number;
}

interface BillingCartState {
  customer: CustomerSummary | null;
  items: CartItem[];
  discount: number;
  paidAmount: number;
  notes: string;

  // Actions
  setCustomer: (customer: CustomerSummary | null) => void;
  addItem: (product: ProductSummary, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => string | null; // Returns error message or null
  updatePrice: (productId: string, price: number) => void;
  setDiscount: (discount: number) => void;
  setPaidAmount: (paidAmount: number) => void;
  setNotes: (notes: string) => void;
  clearCart: () => void;

  // Selectors
  getSubtotal: () => number;
  getTotal: () => number;
  getDueAmount: () => number;
}

export const useBillingCartStore = create<BillingCartState>((set, get) => ({
  customer: null,
  items: [],
  discount: 0,
  paidAmount: 0,
  notes: '',

  setCustomer: (customer) => {
    set({ customer });
  },

  addItem: (product, quantity = 1) => {
    const { items } = get();
    const existing = items.find((item) => item.product.id === product.id);

    if (existing) {
      const newQty = existing.quantity + quantity;
      if (newQty > product.currentStock) {
        return; // Don't exceed stock limit
      }
      set({
        items: items.map((item) =>
          item.product.id === product.id ? { ...item, quantity: newQty } : item
        ),
      });
    } else {
      if (quantity > product.currentStock) {
        return; // Don't exceed stock limit
      }
      set({
        items: [
          ...items,
          {
            product,
            quantity,
            sellingPrice: product.sellingPrice,
          },
        ],
      });
    }

    // Auto update paid amount if it was matching full payment previously
    const prevSubtotal = get().getSubtotal();
    const prevTotal = prevSubtotal - get().discount;
    if (get().paidAmount === Math.max(0, prevTotal)) {
      setTimeout(() => {
        set({ paidAmount: Math.max(0, get().getTotal()) });
      }, 0);
    }
  },

  removeItem: (productId) => {
    set({
      items: get().items.filter((item) => item.product.id !== productId),
    });
  },

  updateQuantity: (productId, quantity) => {
    const { items } = get();
    const item = items.find((i) => i.product.id === productId);
    if (!item) return 'Product not found in cart';

    if (quantity < 1) {
      get().removeItem(productId);
      return null;
    }

    if (quantity > item.product.currentStock) {
      return `Insufficient stock. Only ${item.product.currentStock} units available.`;
    }

    set({
      items: items.map((i) =>
        i.product.id === productId ? { ...i, quantity } : i
      ),
    });
    return null;
  },

  updatePrice: (productId, price) => {
    if (price < 0) return;
    set({
      items: get().items.map((item) =>
        item.product.id === productId ? { ...item, sellingPrice: price } : item
      ),
    });
  },

  setDiscount: (discount) => {
    if (discount < 0) return;
    set({ discount });
  },

  setPaidAmount: (paidAmount) => {
    if (paidAmount < 0) return;
    set({ paidAmount });
  },

  setNotes: (notes) => {
    set({ notes });
  },

  clearCart: () => {
    set({
      customer: null,
      items: [],
      discount: 0,
      paidAmount: 0,
      notes: '',
    });
  },

  getSubtotal: () => {
    return get().items.reduce((sum, item) => sum + item.quantity * item.sellingPrice, 0);
  },

  getTotal: () => {
    const subtotal = get().getSubtotal();
    return Math.max(0, subtotal - get().discount);
  },

  getDueAmount: () => {
    const total = get().getTotal();
    return Math.max(0, total - get().paidAmount);
  },
}));
