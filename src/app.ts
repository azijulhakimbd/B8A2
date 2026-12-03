
import express from "express";
import type { Request, Response } from "express";

import { errorHandler } from "./middleware/error.middleware";
import { notFoundHandler } from "./middleware/not-found.middleware";

import authRouter from "./modules/auth/auth.route";
import bookingRouter from "./modules/booking/booking.route";
import eventRouter from "./modules/event/event.route";

import { pool } from "./config/db";
import { AppError } from "./utils/app-error";

const app = express();

// Global middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// General health check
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

// Database health check
app.get("/health/db", async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
        NOW() AS current_time,
        current_database() AS database_name`,
    );

    res.status(200).json({
      success: true,
      message: "Database connection successful",
      data: result.rows[0],
    });
  } catch {
    next(new AppError("Database connection failed", 503));
  }
});

// API v1 routes
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

// Unknown routes
app.use(notFoundHandler);

// Centralized error handling
app.use(errorHandler);

export default app;
