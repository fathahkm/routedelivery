import { create } from 'zustand';
import { Product, Customer } from '../types';

export interface BillingCartItem {
  product: Product;
  quantity: number;
  sellingPrice: number; // Editable rate
}

interface BillingState {
  cartItems: BillingCartItem[];
  selectedCustomer: Customer | null;
  discount: number;
  paymentMethod: 'Cash' | 'UPI' | 'Credit';
  paidAmount: number;
  notes: string;

  // Actions
  addToCart: (product: Product, quantity?: number) => string | null; // Returns error message if out of stock, else null
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => string | null; // Returns error if stock exceeded, else null
  updatePrice: (productId: string, price: number) => void; // Editable rates
  setSelectedCustomer: (customer: Customer | null) => void;
  setDiscount: (discount: number) => void;
  setPaymentMethod: (method: 'Cash' | 'UPI' | 'Credit') => void;
  setPaidAmount: (amount: number) => void;
  setNotes: (notes: string) => void;
  clearCart: () => void;

  // Selectors
  getCartTotal: () => number;
  getFinalTotal: () => number;
  getDueAmount: () => number;
}

export const useBillingStore = create<BillingState>((set, get) => ({
  cartItems: [],
  selectedCustomer: null,
  discount: 0,
  paymentMethod: 'Cash',
  paidAmount: 0,
  notes: '',

  addToCart: (product, quantity = 1) => {
    const { cartItems } = get();
    const existing = cartItems.find((item) => item.product.id === product.id);

    if (existing) {
      const newQty = existing.quantity + quantity;
      if (newQty > product.stock) {
        return `Insufficient stock. Only ${product.stock} units available.`;
      }
      set({
        cartItems: cartItems.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: newQty }
            : item
        ),
      });
    } else {
      if (quantity > product.stock) {
        return `Insufficient stock. Only ${product.stock} units available.`;
      }
      set({
        cartItems: [
          ...cartItems,
          {
            product,
            quantity,
            sellingPrice: product.selling_price,
          },
        ],
      });
    }

    // Auto-update paid amount if it was matching the full amount previously
    const prevTotal = get().getFinalTotal();
    setTimeout(() => {
      if (get().paymentMethod !== 'Credit') {
        set({ paidAmount: get().getFinalTotal() });
      }
    }, 0);

    return null;
  },

  removeFromCart: (productId) => {
    set((state) => ({
      cartItems: state.cartItems.filter((item) => item.product.id !== productId),
    }));
    
    // Recalculate full payment automatically
    setTimeout(() => {
      if (get().paymentMethod !== 'Credit') {
        set({ paidAmount: get().getFinalTotal() });
      }
    }, 0);
  },

  updateQuantity: (productId, quantity) => {
    const { cartItems } = get();
    const existing = cartItems.find((item) => item.product.id === productId);
    if (!existing) return 'Product not found in cart';

    if (quantity <= 0) {
      get().removeFromCart(productId);
      return null;
    }

    if (quantity > existing.product.stock) {
      return `Insufficient stock. Only ${existing.product.stock} units available.`;
    }

    set({
      cartItems: cartItems.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      ),
    });

    // Recalculate payment total
    setTimeout(() => {
      if (get().paymentMethod !== 'Credit') {
        set({ paidAmount: get().getFinalTotal() });
      }
    }, 0);

    return null;
  },

  updatePrice: (productId, price) => {
    if (price < 0) return;
    set((state) => ({
      cartItems: state.cartItems.map((item) =>
        item.product.id === productId ? { ...item, sellingPrice: price } : item
      ),
    }));

    // Recalculate payment total
    setTimeout(() => {
      if (get().paymentMethod !== 'Credit') {
        set({ paidAmount: get().getFinalTotal() });
      }
    }, 0);
  },

  setSelectedCustomer: (customer) => set({ selectedCustomer: customer }),
  
  setDiscount: (discount) => {
    if (discount < 0) return;
    set({ discount });
    
    // Adjust paid amount if not credit
    setTimeout(() => {
      if (get().paymentMethod !== 'Credit') {
        set({ paidAmount: get().getFinalTotal() });
      }
    }, 0);
  },
  
  setPaymentMethod: (paymentMethod) => {
    const isCredit = paymentMethod === 'Credit';
    const total = get().getFinalTotal();
    set({
      paymentMethod,
      paidAmount: isCredit ? 0 : total,
    });
  },
  
  setPaidAmount: (paidAmount) => {
    if (paidAmount < 0) return;
    set({ paidAmount });
  },

  setNotes: (notes) => set({ notes }),
  
  clearCart: () =>
    set({
      cartItems: [],
      selectedCustomer: null,
      discount: 0,
      paymentMethod: 'Cash',
      paidAmount: 0,
      notes: '',
    }),

  getCartTotal: () => {
    return get().cartItems.reduce(
      (sum, item) => sum + item.sellingPrice * item.quantity,
      0
    );
  },

  getFinalTotal: () => {
    const cartTotal = get().getCartTotal();
    const discount = get().discount;
    return Math.max(0, cartTotal - discount);
  },

  getDueAmount: () => {
    const total = get().getFinalTotal();
    const paid = get().paidAmount;
    return Math.max(0, total - paid);
  },
}));
