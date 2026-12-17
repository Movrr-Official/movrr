import { z } from "zod";

export const categories = ["general", "idea", "issue", "other"] as const;
export const feedbackSchema = z
  .object({
    category: z.enum(categories),
    locale: z.enum(["en", "nl"]),
    rating: z.number().int().min(1).max(5).nullable(),
    message: z
      .string()
      .trim()
      .min(3)
      .max(3000)
      .refine((value) => !value.includes("\u0000")),
    email: z.string().trim().max(254).email().or(z.literal("")),
    website: z.literal(""),
  })
  .strict();
