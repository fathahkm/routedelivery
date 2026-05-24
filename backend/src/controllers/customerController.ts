import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiResponse } from "../utils/ApiResponse";
import { CustomerService } from "../services/customerService";

const service = new CustomerService();

export const createCustomer = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.create(req.body);
  res.status(201).json(ApiResponse(result, "Customer created successfully"));
});

export const updateCustomer = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.update(req.params.id, req.body);
  res.status(200).json(ApiResponse(result, "Customer updated successfully"));
});

export const listCustomers = asyncHandler(async (req: Request, res: Response) => {
  const { search, route, pendingOnly } = req.query;
  const result = await service.list({
    search: search ? String(search) : undefined,
    route: route ? String(route) : undefined,
    pendingOnly: pendingOnly === "true",
  });
  res.status(200).json(ApiResponse(result));
});

export const getCustomerDetails = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.getCustomerDetails(req.params.id);
  res.status(200).json(ApiResponse(result));
});

export const getCustomerLedger = asyncHandler(async (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : undefined;
  const result = await service.getCustomerLedger(req.params.id, limit);
  res.status(200).json(ApiResponse(result));
});
