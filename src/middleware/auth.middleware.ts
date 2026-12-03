import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import type { JwtUserPayload, UserRole } from "../types/express";
import { AppError } from "../utils/app-error";

const VALID_ROLES: ReadonlySet<UserRole> = new Set(["attendee", "organizer"]);

const extractToken = (authorizationHeader: string | undefined): string | null => {
  if (!authorizationHeader) {
    return null;
  }

  const trimmed = authorizationHeader.trim();
  if (!trimmed) {
    return null;
  }

  if (/^Bearer\s+/i.test(trimmed)) {
    const token = trimmed.replace(/^Bearer\s+/i, "").trim();
    return token || null;
  }

  return trimmed;
};

export const authenticate: RequestHandler = (req, _res, next) => {
  const token = extractToken(req.headers.authorization);

  if (!token) {
    return next(new AppError("Authentication token is required", 401));
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);

    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.id !== "number" ||
      typeof decoded.role !== "string" ||
      !VALID_ROLES.has(decoded.role as UserRole)
    ) {
      return next(new AppError("Invalid authentication token", 401));
    }

    const payload: JwtUserPayload = {
      id: decoded.id,
      role: decoded.role as UserRole,
    };

    req.user = payload;
    next();
  } catch {
    next(new AppError("Invalid or expired token", 401));
  }
};

export const authorize = (...allowedRoles: UserRole[]): RequestHandler => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          "Forbidden: You do not have permission to perform this action",
          403,
        ),
      );
    }

    next();
  };
};
