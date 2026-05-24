import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiResponse } from "../utils/ApiResponse";
import { PaymentService } from "../services/paymentService";

const service = new PaymentService();

export const collectCustomerPayment = asyncHandler(
  async (req: Request, res: Response) => {
    // Inject createdBy from the authenticated user context (req.user)
    const result = await service.collectCustomerPayment({
      ...req.body,
      createdBy: req.user!.id,
    });
    res.status(201).json(ApiResponse(result, "Payment collected successfully"));
  }
);

export const getCustomerPaymentHistory = asyncHandler(
  async (req: Request, res: Response) => {
    const { customerId } = req.query;
    const result = await service.getCustomerPaymentHistory(
      customerId ? String(customerId) : undefined
    );
    res.status(200).json(ApiResponse(result));
  }
);

export const paySupplier = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.paySupplier(req.body);
  res.status(201).json(ApiResponse(result, "Payment recorded successfully"));
});

export const getSupplierPaymentHistory = asyncHandler(
  async (req: Request, res: Response) => {
    const { supplierId, limit } = req.query;
    const parsedLimit = limit ? Number(limit) : 50;
    const result = await service.getSupplierPaymentHistory(
      String(supplierId),
      parsedLimit
    );
    res.status(200).json(ApiResponse(result));
  }
);
