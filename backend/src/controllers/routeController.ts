import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiResponse } from "../utils/ApiResponse";
import { RouteService } from "../services/routeService";

const service = new RouteService();

export const createRoute = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.create(req.body);
  res.status(201).json(ApiResponse(result, "Route created successfully"));
});

export const updateRoute = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.update(req.params.id, req.body);
  res.status(200).json(ApiResponse(result, "Route updated successfully"));
});

export const listRoutes = asyncHandler(async (_req: Request, res: Response) => {
  // Use listWithMetrics to fetch customer counts and pending dues for each route
  const result = await service.listWithMetrics();
  res.status(200).json(ApiResponse(result));
});

export const getRouteDetails = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.getRouteDetails(req.params.id);
  res.status(200).json(ApiResponse(result));
});
