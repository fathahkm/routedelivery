import { ApiResponse, PurchaseSummary, Supplier, SupplierLedgerEntry, SupplierSummary } from '../../types/api';
import { apiClient } from '../apiClient';

export const supplierApi = {
  async list(): Promise<Supplier[]> {
    const response = await apiClient.get<ApiResponse<Supplier[]>>('/suppliers');
    return response.data.data;
  },

  async create(payload: {
    name: string;
    phone: string;
    address?: string;
    notes?: string;
    openingBalance?: number;
  }): Promise<Supplier> {
    const response = await apiClient.post<ApiResponse<Supplier>>('/suppliers', payload);
    return response.data.data;
  },

  async update(supplierId: string, payload: Partial<Supplier> & { openingBalance?: number }): Promise<Supplier> {
    const response = await apiClient.put<ApiResponse<Supplier>>(
      `/suppliers/${supplierId}`,
      payload
    );
    return response.data.data;
  },

  async details(supplierId: string): Promise<SupplierSummary> {
    const response = await apiClient.get<ApiResponse<SupplierSummary>>(
      `/suppliers/${supplierId}`
    );
    return response.data.data;
  },

  async ledger(supplierId: string, limit = 50): Promise<SupplierLedgerEntry[]> {
    const response = await apiClient.get<ApiResponse<SupplierLedgerEntry[]>>(
      `/suppliers/${supplierId}/ledger`,
      { params: { limit } }
    );
    return response.data.data;
  },

  async purchases(supplierId: string, limit = 200): Promise<PurchaseSummary[]> {
    const response = await apiClient.get<ApiResponse<PurchaseSummary[]>>(
      `/suppliers/${supplierId}/purchases`,
      { params: { limit } }
    );
    return response.data.data;
  },
};
