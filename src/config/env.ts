
import dotenv from "dotenv";
import type { SignOptions } from "jsonwebtoken";

dotenv.config();

const port = Number(process.env.PORT || 5000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Invalid PORT environment variable");
}

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  throw new Error("DATABASE_URL environment variable is required");
}

const jwtSecret = process.env.JWT_SECRET?.trim();

if (!jwtSecret) {
  throw new Error("JWT_SECRET environment variable is required");
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: port,
  DATABASE_URL: databaseUrl,
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: (
    process.env.JWT_EXPIRES_IN?.trim() || "7d"
  ) as NonNullable<SignOptions["expiresIn"]>,
};
