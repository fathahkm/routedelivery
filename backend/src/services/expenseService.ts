import { ExpenseRepository } from "../repositories/ExpenseRepository";

export class ExpenseService {
  private expenses = new ExpenseRepository();

  async create(payload: {
    title: string;
    category?: string;
    amount: number;
    date: string;
    notes?: string;
  }) {
    const existing = await this.expenses.findOne({
      title: payload.title,
      amount: payload.amount,
      date: new Date(payload.date),
    });
    if (existing) {
      return existing;
    }
    return this.expenses.create({
      ...payload,
      date: new Date(payload.date),
    });
  }

  list() {
    return this.expenses.find({}).sort({ date: -1 });
  }

  update(id: string, payload: Partial<{
    title: string;
    category?: string;
    amount: number;
    date: string;
    notes?: string;
  }>) {
    const updateData: any = { ...payload };
    if (payload.date) {
      updateData.date = new Date(payload.date);
    }
    return this.expenses.updateById(id, updateData);
  }
}

