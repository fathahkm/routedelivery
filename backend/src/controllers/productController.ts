import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiResponse } from "../utils/ApiResponse";
import { ProductService } from "../services/productService";

const service = new ProductService();

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.create(req.body);
  res.status(201).json(ApiResponse(result, "Product created successfully"));
});

export const listProducts = asyncHandler(async (req: Request, res: Response) => {
  const search = req.query.search as string | undefined;
  const category = req.query.category as string | undefined;
  const activeOnly = req.query.activeOnly !== "false"; // Default to true unless false explicitly sent

  const result = await service.list({ search, category, activeOnly });
  res.status(200).json(ApiResponse(result));
});

export const getProductDetails = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.getDetails(req.params.id);
  res.status(200).json(ApiResponse(result));
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.update(req.params.id, req.body);
  res.status(200).json(ApiResponse(result, "Product updated successfully"));
});

export const deactivateProduct = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.deactivate(req.params.id);
  res.status(200).json(ApiResponse(result, "Product deactivated successfully"));
});

export const adjustProductStock = asyncHandler(async (req: any, res: Response) => {
  const { quantity, movementType, notes } = req.body;
  const createdBy = req.user?.id; // Retrieved from authenticate middleware

  const result = await service.manualAdjustment(req.params.id, {
    quantity,
    movementType,
    notes,
    createdBy,
  });

  res.status(200).json(ApiResponse(result, "Stock adjusted successfully"));
});

export const listGlobalMovements = asyncHandler(async (req: Request, res: Response) => {
  const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
  const result = await service.listGlobalMovements(limit);
  res.status(200).json(ApiResponse(result));
});
