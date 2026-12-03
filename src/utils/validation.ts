import { z } from "zod";

export const idParamSchema = z.object({
  id: z
    .string({ error: "ID parameter is required" })
    .regex(/^\d+$/, "ID must be a positive integer")
    .refine((val) => {
      const num = Number(val);
      return Number.isSafeInteger(num) && num > 0;
    }, "ID must be a positive integer"),
});
