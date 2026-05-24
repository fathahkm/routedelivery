import { NextFunction, Request, Response } from "express";
import { ZodSchema } from "zod";
import { ApiError } from "../utils/ApiError";

export const validate = (schema: ZodSchema) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query,
    });
    if (!result.success) {
      return next(new ApiError(400, "Validation error", result.error.format()));
    }
    if (Object.prototype.hasOwnProperty.call(result.data, "body")) {
      req.body = result.data.body as typeof req.body;
    }
    if (Object.prototype.hasOwnProperty.call(result.data, "params")) {
      req.params = result.data.params as typeof req.params;
    }
    if (Object.prototype.hasOwnProperty.call(result.data, "query")) {
      req.query = result.data.query as typeof req.query;
    }
    return next();
  };
};
