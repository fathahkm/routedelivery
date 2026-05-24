import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiResponse } from "../utils/ApiResponse";
import { UserService } from "../services/userService";

const service = new UserService();

export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.createUser(req.body);
  res.status(201).json(ApiResponse(result, "User created"));
});
