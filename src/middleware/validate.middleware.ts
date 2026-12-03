import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError, type ValidationErrorDetail } from "../utils/app-error";

interface ValidationSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

const formatZodIssues = (
  issues: { path: PropertyKey[]; message: string }[],
  fallbackField: string,
): ValidationErrorDetail[] => {
  return issues.map((issue) => ({
    field:
      issue.path.length > 0 ? issue.path.map(String).join(".") : fallbackField,
    message: issue.message,
  }));
};

export const validate = (schemas: ValidationSchemas): RequestHandler => {
  return (req, _res, next) => {
    const collectedErrors: ValidationErrorDetail[] = [];

    if (schemas.params) {
      const parsedParams = schemas.params.safeParse(req.params);
      if (!parsedParams.success) {
        collectedErrors.push(
          ...formatZodIssues(parsedParams.error.issues, "params"),
        );
      }
    }

    if (schemas.query) {
      const parsedQuery = schemas.query.safeParse(req.query);
      if (!parsedQuery.success) {
        collectedErrors.push(
          ...formatZodIssues(parsedQuery.error.issues, "query"),
        );
      }
    }

    if (schemas.body) {
      const parsedBody = schemas.body.safeParse(req.body ?? {});
      if (!parsedBody.success) {
        collectedErrors.push(
          ...formatZodIssues(parsedBody.error.issues, "body"),
        );
      } else {
        req.body = parsedBody.data;
      }
    }

    if (collectedErrors.length > 0) {
      return next(new AppError("Validation Error", 400, collectedErrors));
    }

    next();
  };
};
