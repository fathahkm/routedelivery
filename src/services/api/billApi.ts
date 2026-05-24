import { ApiResponse } from '../../types/api';
import { apiClient } from '../apiClient';
import { CustomerSummary } from './customerApi';
import { ProductSummary } from './productApi';

export interface BillItemSummary {
  product: ProductSummary | string;
  quantity: number;
  sellingPrice: number;
  subtotal: number;
}

export interface BillSummary {
  id: string;
  billNumber: string;
  customer: CustomerSummary;
  subtotal: number;
  discount: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: 'PAID' | 'PARTIAL' | 'DUE';
  notes?: string;
  createdAt: string;
}

export interface BillDetail {
  id: string;
  billNumber: string;
  customer: CustomerSummary;
  items: BillItemSummary[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: 'PAID' | 'PARTIAL' | 'DUE';
  notes?: string;
  createdBy?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
  };
  createdAt: string;
}

export interface BillItemInput {
  product: string; // Product ID
  quantity: number;
  sellingPrice: number;
}

export interface CreateBillInput {
  billNumber?: string;
  customer: string; // Customer ID
  items: BillItemInput[];
  discount: number;
  paidAmount: number;
  notes?: string;
}

export const billApi = {
  async list(filters?: {
    search?: string;
    customer?: string;
    paymentStatus?: string;
    page?: number;
    limit?: number;
  }): Promise<BillSummary[]> {
    const response = await apiClient.get<ApiResponse<BillSummary[]>>('/bills', {
      params: filters,
    });
    return response.data.data;
  },

  async getDetails(id: string): Promise<BillDetail> {
    const response = await apiClient.get<ApiResponse<BillDetail>>(`/bills/${id}`);
    return response.data.data;
  },

  async create(payload: CreateBillInput): Promise<BillSummary> {
    const response = await apiClient.post<ApiResponse<BillSummary>>('/bills', payload);
    return response.data.data;
  },

  async getNextBillNumber(): Promise<string> {
    const response = await apiClient.get<ApiResponse<{ nextNumber: string }>>('/bills/next-number');
    return response.data.data.nextNumber;
  },
};
