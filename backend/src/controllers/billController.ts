import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiResponse } from "../utils/ApiResponse";
import { ApiError } from "../utils/ApiError";
import { BillService } from "../services/billService";

const service = new BillService();

// Create new invoice
export const createBill = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, "Unauthorized");
  }

  const result = await service.createBill({
    ...req.body,
    createdBy: req.user.id,
  });
  res.status(201).json(ApiResponse(result, "Bill created successfully"));
});

// Get bills listing with pagination and filters
export const getBills = asyncHandler(async (req: Request, res: Response) => {
  const { search, customer, paymentStatus, page, limit } = req.query;

  const result = await service.getBills({
    search: search ? String(search) : undefined,
    customer: customer ? String(customer) : undefined,
    paymentStatus: paymentStatus ? String(paymentStatus) : undefined,
    page: page ? Number(page) : undefined,
    limit: limit ? Number(limit) : undefined,
  });

  res.status(200).json(ApiResponse(result, "Bills fetched successfully"));
});

// Get single invoice details
export const getBillDetails = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await service.getBillDetails(id);
  res.status(200).json(ApiResponse(result, "Bill details fetched successfully"));
});

// Get preview of next sequential invoice number
export const generateBillNumber = asyncHandler(async (req: Request, res: Response) => {
  const nextNumber = await service.generateNextBillNumber();
  res.status(200).json(ApiResponse({ nextNumber }, "Next invoice number generated"));
});
