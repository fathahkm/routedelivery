import { apiClient } from '../apiClient';

export interface DashboardSummary {
  todaySales: number;
  todayCollections: number;
  pendingCollections: number;
  supplierPending: number;
  lowStockCount: number;
  expenses: {
    today: number;
    weekly: number;
    monthly: number;
  };
  weeklySales: { date: string; day: string; amount: number }[];
  weeklyCollections: { date: string; day: string; amount: number }[];
  recentTransactions: {
    id: string;
    type: 'sale' | 'collection';
    title: string;
    customerName: string;
    amount: number;
    date: string;
  }[];
}

export interface SalesReport {
  totalBilled: number;
  totalCollected: number;
  totalDue: number;
  salesList: any[];
}

export interface CollectionReport {
  collectedAmount: number;
  pendingCollections: number;
  recentCollections: any[];
}

export interface DueReport {
  customers: any[];
  totalCustomerDue: number;
  suppliers: any[];
  totalSupplierDue: number;
}

export interface StockReport {
  currentStockList: any[];
  lowStockItems: any[];
  lowStockCount: number;
  totalProducts: number;
  totalStockQuantity: number;
}

export interface ExpenseReport {
  totalExpenses: number;
  categoryTotals: { category: string; amount: number }[];
  recentExpenses: any[];
}

export interface ProfitEstimate {
  sales: number;
  purchases: number;
  expenses: number;
  estimatedProfit: number;
}

export const reportApi = {
  getDashboard: async (): Promise<DashboardSummary> => {
    const response = await apiClient.get('/reports/dashboard');
    return response.data.data;
  },
  getSales: async (filter = 'weekly', startDate?: string, endDate?: string): Promise<SalesReport> => {
    const response = await apiClient.get('/reports/sales', {
      params: { filter, startDate, endDate },
    });
    return response.data.data;
  },
  getCollections: async (filter = 'weekly', startDate?: string, endDate?: string): Promise<CollectionReport> => {
    const response = await apiClient.get('/reports/collections', {
      params: { filter, startDate, endDate },
    });
    return response.data.data;
  },
  getDues: async (): Promise<DueReport> => {
    const response = await apiClient.get('/reports/dues');
    return response.data.data;
  },
  getStock: async (): Promise<StockReport> => {
    const response = await apiClient.get('/reports/stock');
    return response.data.data;
  },
  getExpenses: async (filter = 'weekly', startDate?: string, endDate?: string): Promise<ExpenseReport> => {
    const response = await apiClient.get('/reports/expenses', {
      params: { filter, startDate, endDate },
    });
    return response.data.data;
  },
  getProfitEstimate: async (filter = 'weekly', startDate?: string, endDate?: string): Promise<ProfitEstimate> => {
    const response = await apiClient.get('/reports/profit-estimate', {
      params: { filter, startDate, endDate },
    });
    return response.data.data;
  },
};
