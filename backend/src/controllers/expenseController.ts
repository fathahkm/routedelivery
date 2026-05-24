import { Request, Response } from "express";
import { ExpenseService } from "../services/expenseService";
import { ApiResponse } from "../utils/ApiResponse";
import { asyncHandler } from "../utils/asyncHandler";

const service = new ExpenseService();

export const createExpense = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.create(req.body);
  res.status(201).json(ApiResponse(result, "Expense recorded"));
});

export const listExpenses = asyncHandler(async (_req: Request, res: Response) => {
  const result = await service.list();
  res.status(200).json(ApiResponse(result));
});

export const updateExpense = asyncHandler(async (req: Request, res: Response) => {
  const expenseId = req.params?.id;
  if (!expenseId) {
    return res.status(400).json(ApiResponse(null, "Expense id is required"));
  }

  const result = await service.update(expenseId, req.body);
  res.status(200).json(ApiResponse(result, "Expense updated"));
});

