import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { AppError, type ValidationErrorDetail } from "../utils/app-error";

interface PgError extends Error {
  code?: string;
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors: ValidationErrorDetail[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = "Validation Error";
    errors = err.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join(".") : "body",
      message: issue.message,
    }));
  } else if (err instanceof SyntaxError && "body" in err) {
    statusCode = 400;
    message = "Invalid JSON payload";
  } else if (
    err instanceof Error &&
    (err.name === "JsonWebTokenError" ||
      err.name === "TokenExpiredError" ||
      err.name === "NotBeforeError")
  ) {
    statusCode = 401;
    message = "Invalid or expired token";
  } else if (err && typeof err === "object" && "code" in err) {
    const pgErr = err as PgError;
    if (pgErr.code === "23505") {
      statusCode = 409;
      message = "Resource already exists";
    } else if (pgErr.code === "22P02" || pgErr.code === "22003") {
      statusCode = 400;
      message = "Invalid input format";
    }
  }

  if (statusCode >= 500) {
    console.error(err);
  }

  const responseBody: {
    success: false;
    message: string;
    errors?: ValidationErrorDetail[];
  } = {
    success: false,
    message,
  };

  if (errors && errors.length > 0) {
    responseBody.errors = errors;
  }

  res.status(statusCode).json(responseBody);
};
