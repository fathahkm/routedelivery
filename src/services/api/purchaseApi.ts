import { ApiResponse, PurchaseDetail, PurchaseSummary } from '../../types/api';
import { apiClient } from '../apiClient';

export const purchaseApi = {
  async list(filters?: { supplierId?: string; status?: string }): Promise<PurchaseSummary[]> {
    const response = await apiClient.get<ApiResponse<PurchaseSummary[]>>('/purchases', {
      params: filters,
    });
    return response.data.data;
  },

  async create(payload: {
    supplier: string;
    items: { product: string; quantity: number; purchasePrice: number }[];
    paidAmount: number;
    invoiceNumber?: string;
    notes?: string;
  }): Promise<PurchaseDetail> {
    const response = await apiClient.post<ApiResponse<PurchaseDetail>>('/purchases', payload);
    return response.data.data;
  },

  async details(purchaseId: string): Promise<PurchaseDetail> {
    const response = await apiClient.get<ApiResponse<PurchaseDetail>>(
      `/purchases/${purchaseId}`
    );
    return response.data.data;
  },
};
