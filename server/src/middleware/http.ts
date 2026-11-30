import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/errors";

export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof AppError) {
    res.status(error.status).json({ message: error.message, details: error.details });
    return;
  }

  if (error instanceof SyntaxError && "status" in error && error.status === 400) {
    res.status(400).json({ message: "Invalid JSON", details: null });
    return;
  }

  console.error(error);
  res.status(500).json({ message: "Internal server error", details: null });
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ message: "Route not found", details: null });
}
