import { ApiResponse } from '../../types/api';
import { apiClient } from '../apiClient';

export interface RouteSummary {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  customerCount: number;
  totalPendingDues: number;
}

export interface RouteDetail {
  route: {
    id: string;
    name: string;
    description?: string;
    isActive: boolean;
  };
  customers: Array<{
    id: string;
    name: string;
    phone: string;
    address?: string;
    currentDue: number;
    creditLimit: number;
    isActive: boolean;
  }>;
  totalPendingDues: number;
}

export interface CreateRouteInput {
  name: string;
  description?: string;
  isActive?: boolean;
}

export interface UpdateRouteInput {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export const routeApi = {
  async list(): Promise<RouteSummary[]> {
    const response = await apiClient.get<ApiResponse<RouteSummary[]>>('/routes');
    return response.data.data;
  },

  async getDetails(id: string): Promise<RouteDetail> {
    const response = await apiClient.get<ApiResponse<RouteDetail>>(`/routes/${id}`);
    return response.data.data;
  },

  async create(payload: CreateRouteInput): Promise<RouteSummary> {
    const response = await apiClient.post<ApiResponse<RouteSummary>>('/routes', payload);
    return response.data.data;
  },

  async update(id: string, payload: UpdateRouteInput): Promise<RouteSummary> {
    const response = await apiClient.put<ApiResponse<RouteSummary>>(`/routes/${id}`, payload);
    return response.data.data;
  },
};
