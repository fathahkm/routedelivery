import { ApiResponse } from '../../types/api';
import { apiClient } from '../apiClient';

export interface CustomerSummary {
  id: string;
  name: string;
  phone: string;
  address?: string;
  route?: {
    id: string;
    name: string;
  };
  currentDue: number;
  openingBalance?: number;
  creditLimit: number;
  isActive: boolean;
  notes?: string;
}

export interface CustomerDetail {
  customer: CustomerSummary;
  recentBills: Array<{
    id: string;
    bill_date: string;
    total_amount: number;
    paid_amount: number;
    status: string;
  }>;
  recentPayments: Array<{
    id: string;
    amount: number;
    paymentMethod: string;
    paymentDate: string;
    reference?: string;
    notes?: string;
  }>;
  ledgerEntries: CustomerLedgerEntry[];
  metrics: {
    totalPurchases: number;
    totalPayments: number;
    outstandingBalance: number;
    creditLimit: number;
    availableCredit: number;
  };
}

export interface CustomerLedgerEntry {
  id: string;
  transactionType: 'BILL' | 'PAYMENT';
  referenceType: string;
  referenceId: string;
  debit: number;
  credit: number;
  balance: number;
  notes?: string;
  createdAt: string;
}

export interface CreateCustomerInput {
  name: string;
  phone: string;
  address?: string;
  route?: string;
  openingBalance?: number;
  creditLimit: number;
  notes?: string;
}

export interface UpdateCustomerInput {
  name?: string;
  phone?: string;
  address?: string;
  route?: string;
  openingBalance?: number;
  creditLimit?: number;
  notes?: string;
  isActive?: boolean;
}

export const customerApi = {
  async list(filters?: { search?: string; route?: string; pendingOnly?: boolean }): Promise<CustomerSummary[]> {
    const response = await apiClient.get<ApiResponse<CustomerSummary[]>>('/customers', {
      params: filters,
    });
    return response.data.data;
  },

  async getDetails(id: string): Promise<CustomerDetail> {
    const response = await apiClient.get<ApiResponse<CustomerDetail>>(`/customers/${id}`);
    return response.data.data;
  },

  async create(payload: CreateCustomerInput): Promise<CustomerSummary> {
    const response = await apiClient.post<ApiResponse<CustomerSummary>>('/customers', payload);
    return response.data.data;
  },

  async update(id: string, payload: UpdateCustomerInput): Promise<CustomerSummary> {
    const response = await apiClient.put<ApiResponse<CustomerSummary>>(`/customers/${id}`, payload);
    return response.data.data;
  },

  async getLedger(id: string, limit?: number): Promise<CustomerLedgerEntry[]> {
    const response = await apiClient.get<ApiResponse<CustomerLedgerEntry[]>>(`/customers/${id}/ledger`, {
      params: { limit },
    });
    return response.data.data;
  },
};
