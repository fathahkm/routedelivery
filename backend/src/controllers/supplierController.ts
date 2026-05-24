import { Request, Response } from "express";
import { SupplierService } from "../services/supplierService";
import { ApiResponse } from "../utils/ApiResponse";
import { asyncHandler } from "../utils/asyncHandler";

const service = new SupplierService();

export const createSupplier = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.create(req.body);
  res.status(201).json(ApiResponse(result, "Supplier created"));
});

export const listSuppliers = asyncHandler(async (_req: Request, res: Response) => {
  const result = await service.list();
  res.status(200).json(ApiResponse(result));
});

export const updateSupplier = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.update(req.params.supplierId, req.body);
  res.status(200).json(ApiResponse(result, "Supplier updated"));
});

export const getSupplierDetails = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.getDetails(req.params.supplierId);
  res.status(200).json(ApiResponse(result));
});

export const getSupplierLedger = asyncHandler(async (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const result = await service.getLedger(req.params.supplierId, limit);
  res.status(200).json(ApiResponse(result));
});

export const getSupplierPurchases = asyncHandler(async (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : 20;
  const result = await service.getPurchases(req.params.supplierId, limit);
  res.status(200).json(ApiResponse(result));
});
