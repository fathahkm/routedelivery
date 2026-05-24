import { ApiResponse } from '../../types/api';
import { apiClient } from '../apiClient';

export interface ProductSummary {
  id: string;
  name: string;
  sku: string;
  category?: string;
  unit?: string;
  purchasePrice: number;
  sellingPrice: number;
  currentStock: number;
  lowStockThreshold: number;
  isActive: boolean;
}

export interface StockMovement {
  id: string;
  product: {
    id: string;
    name: string;
    sku: string;
    unit?: string;
  } | string;
  movementType: 'PURCHASE' | 'SALE' | 'DAMAGE' | 'ADJUSTMENT';
  quantity: number;
  previousStock: number;
  newStock: number;
  referenceType: string;
  referenceId: string;
  notes?: string;
  createdBy?: {
    id: string;
    name: string;
  };
  createdAt?: string;
}

export interface ProductDetail {
  product: ProductSummary;
  recentMovements: StockMovement[];
  recentPurchases: Array<{
    id: string;
    supplier: { name: string };
    quantity: number;
    purchasePrice: number;
    subtotal: number;
    totalAmount: number;
    createdAt: string;
  }>;
  recentSales: Array<{
    id: string;
    customer: { name: string };
    totalAmount: number;
    createdAt: string;
  }>;
}

export interface CreateProductInput {
  name: string;
  sku: string;
  category?: string;
  unit?: string;
  purchasePrice: number;
  sellingPrice: number;
  currentStock: number;
  lowStockThreshold: number;
}

export interface UpdateProductInput {
  name?: string;
  sku?: string;
  category?: string;
  unit?: string;
  purchasePrice?: number;
  sellingPrice?: number;
  lowStockThreshold?: number;
  isActive?: boolean;
}

export interface AdjustStockInput {
  quantity: number;
  movementType: 'ADJUSTMENT' | 'DAMAGE';
  notes?: string;
}

export const productApi = {
  async list(filters?: { search?: string; category?: string }): Promise<ProductSummary[]> {
    const response = await apiClient.get<ApiResponse<ProductSummary[]>>('/products', {
      params: filters,
    });
    return response.data.data;
  },

  async getDetails(id: string): Promise<ProductDetail> {
    const response = await apiClient.get<ApiResponse<ProductDetail>>(`/products/${id}`);
    return response.data.data;
  },

  async create(payload: CreateProductInput): Promise<ProductSummary> {
    const response = await apiClient.post<ApiResponse<ProductSummary>>('/products', payload);
    return response.data.data;
  },

  async update(id: string, payload: UpdateProductInput): Promise<ProductSummary> {
    const response = await apiClient.put<ApiResponse<ProductSummary>>(`/products/${id}`, payload);
    return response.data.data;
  },

  async deactivate(id: string): Promise<ProductSummary> {
    const response = await apiClient.patch<ApiResponse<ProductSummary>>(`/products/${id}/deactivate`);
    return response.data.data;
  },

  async adjustStock(id: string, payload: AdjustStockInput): Promise<ProductSummary> {
    const response = await apiClient.post<ApiResponse<ProductSummary>>(`/products/${id}/adjust`, payload);
    return response.data.data;
  },

  async listMovements(limit?: number): Promise<StockMovement[]> {
    const response = await apiClient.get<ApiResponse<StockMovement[]>>('/products/movements', {
      params: { limit },
    });
    return response.data.data;
  },
};
