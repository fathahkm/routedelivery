import { ApiResponse, SupplierPayment } from '../../types/api';
import { apiClient } from '../apiClient';

export interface CustomerPayment {
  id: string;
  customer: string;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  reference?: string;
  notes?: string;
  createdBy?: string;
  createdAt?: string;
}

export interface CollectCustomerPaymentInput {
  customerId: string;
  amount: number;
  paymentMethod: string;
  paymentDate?: string;
  reference?: string;
  notes?: string;
}

export const paymentApi = {
  async collectCustomerPayment(payload: CollectCustomerPaymentInput): Promise<CustomerPayment> {
    const response = await apiClient.post<ApiResponse<CustomerPayment>>(
      '/collections/customers',
      payload
    );
    return response.data.data;
  },

  async getCustomerPaymentHistory(customerId?: string): Promise<CustomerPayment[]> {
    const response = await apiClient.get<ApiResponse<CustomerPayment[]>>(
      '/collections/history',
      { params: { customerId } }
    );
    return response.data.data;
  },

  async paySupplier(payload: {
    supplierId: string;
    amount: number;
    referenceId: string;
    paymentDate?: string;
    reference?: string;
    notes?: string;
  }): Promise<SupplierPayment> {
    const response = await apiClient.post<ApiResponse<SupplierPayment>>(
      '/collections/suppliers',
      payload
    );
    return response.data.data;
  },

  async getSupplierPaymentHistory(supplierId: string, limit = 200): Promise<SupplierPayment[]> {
    const response = await apiClient.get<ApiResponse<SupplierPayment[]>>(
      '/collections/suppliers/history',
      { params: { supplierId, limit } }
    );
    return response.data.data;
  },
};
