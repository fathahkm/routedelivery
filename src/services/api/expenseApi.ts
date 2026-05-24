import { apiClient } from '../apiClient';

export interface Expense {
  _id?: string;
  id?: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  notes?: string;
}

export const expenseApi = {
  create: async (expense: Expense) => {
    const response = await apiClient.post('/expenses', expense);
    return response.data.data;
  },
  update: async (id: string, expense: Partial<Expense>) => {
    const response = await apiClient.put(`/expenses/${id}`, expense);
    return response.data.data;
  },
  list: async () => {
    const response = await apiClient.get('/expenses');
    return response.data.data;
  },
};
