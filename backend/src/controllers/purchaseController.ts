import { Request, Response } from "express";
import { PurchaseService } from "../services/purchaseService";
import { ApiResponse } from "../utils/ApiResponse";
import { asyncHandler } from "../utils/asyncHandler";

const service = new PurchaseService();

export const createPurchase = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.createPurchase(req.body);
  res.status(201).json(ApiResponse(result, "Purchase created"));
});

export const listPurchases = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.listPurchases({
    supplierId: req.query.supplierId as string | undefined,
    status: req.query.status as string | undefined,
  });
  res.status(200).json(ApiResponse(result));
});

export const getPurchaseDetails = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.getPurchaseById(req.params.purchaseId);
  res.status(200).json(ApiResponse(result));
});
