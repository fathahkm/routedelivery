import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiResponse } from "../utils/ApiResponse";
import { ReportService } from "../services/reportService";

const service = new ReportService();

export const getDashboardSummary = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.getDashboardSummary();
  res.status(200).json(ApiResponse(result));
});

export const getSalesReport = asyncHandler(async (req: Request, res: Response) => {
  const { filter, startDate, endDate } = req.query;
  const result = await service.getSalesReport(
    filter as string,
    startDate as string,
    endDate as string
  );
  res.status(200).json(ApiResponse(result));
});

export const getCollectionReport = asyncHandler(async (req: Request, res: Response) => {
  const { filter, startDate, endDate } = req.query;
  const result = await service.getCollectionReport(
    filter as string,
    startDate as string,
    endDate as string
  );
  res.status(200).json(ApiResponse(result));
});

export const getDueReport = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.getDueReport();
  res.status(200).json(ApiResponse(result));
});

export const getStockReport = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.getStockReport();
  res.status(200).json(ApiResponse(result));
});

export const getExpenseReport = asyncHandler(async (req: Request, res: Response) => {
  const { filter, startDate, endDate } = req.query;
  const result = await service.getExpenseReport(
    filter as string,
    startDate as string,
    endDate as string
  );
  res.status(200).json(ApiResponse(result));
});

export const getProfitEstimate = asyncHandler(async (req: Request, res: Response) => {
  const { filter, startDate, endDate } = req.query;
  const result = await service.getProfitEstimate(
    filter as string,
    startDate as string,
    endDate as string
  );
  res.status(200).json(ApiResponse(result));
});
