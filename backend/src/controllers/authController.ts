import { Request, Response } from "express";
import { AuthService } from "../services/authService";
import { ApiResponse } from "../utils/ApiResponse";
import { asyncHandler } from "../utils/asyncHandler";

const service = new AuthService();

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { identifier, password } = req.body;
  const result = await service.login(identifier, password);
  res.status(200).json(ApiResponse(result, "Login successful"));
});
