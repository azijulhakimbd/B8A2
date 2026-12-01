
import express from "express";
import type { Request, Response } from "express";

import { AppError } from "./utils/app-error";
import { notFoundHandler } from "./middleware/not-found.middleware";
import { errorHandler } from "./middleware/error.middleware";

const app = express();

// Global middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running",
    data: {
      status: "healthy",
      service: "EventHive API",
    },
  });
});

// Test error route (remove before production)
app.get("/test-error", () => {
  throw new AppError("This is a test error", 400);
});

// Unknown routes
app.use(notFoundHandler);

// Centralized error handling
app.use(errorHandler);

export default app;
