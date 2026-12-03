import { z } from "zod";

const dateStringSchema = z
  .string({ error: "Date is required" })
  .trim()
  .min(1, "Date is required")
  .refine(
    (val) => !Number.isNaN(Date.parse(val)),
    "Date must be a valid ISO date string",
  );

const priceSchema = z
  .number({ error: "Price must be a number" })
  .finite("Price must be a finite number")
  .min(0, "Price must be 0 or greater")
  .refine(
    (val) => Number(val.toFixed(2)) === val,
    "Price can have at most 2 decimal places",
  );

const totalSeatsSchema = z
  .number({ error: "total_seats must be a number" })
  .int("total_seats must be an integer")
  .min(1, "total_seats must be greater than 0");

export const createEventSchema = z.object({
  title: z
    .string({ error: "Title is required" })
    .trim()
    .min(1, "Title is required")
    .max(255, "Title must be at most 255 characters"),
  description: z
    .string({ error: "Description is required" })
    .trim()
    .min(1, "Description is required"),
  category: z
    .string({ error: "Category is required" })
    .trim()
    .min(1, "Category is required")
    .max(100, "Category must be at most 100 characters"),
  date: dateStringSchema,
  location: z
    .string({ error: "Location is required" })
    .trim()
    .min(1, "Location is required")
    .max(255, "Location must be at most 255 characters"),
  total_seats: totalSeatsSchema,
  price: priceSchema,
});

export const updateEventSchema = z
  .object({
    title: z
      .string({ error: "Title must be a string" })
      .trim()
      .min(1, "Title cannot be empty")
      .max(255, "Title must be at most 255 characters")
      .optional(),
    description: z
      .string({ error: "Description must be a string" })
      .trim()
      .min(1, "Description cannot be empty")
      .optional(),
    category: z
      .string({ error: "Category must be a string" })
      .trim()
      .min(1, "Category cannot be empty")
      .max(100, "Category must be at most 100 characters")
      .optional(),
    date: dateStringSchema.optional(),
    location: z
      .string({ error: "Location must be a string" })
      .trim()
      .min(1, "Location cannot be empty")
      .max(255, "Location must be at most 255 characters")
      .optional(),
    total_seats: totalSeatsSchema.optional(),
    price: priceSchema.optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one updatable field must be provided",
  );

export const listEventsQuerySchema = z.object({
  search: z.string().optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
