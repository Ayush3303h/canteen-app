import { z, type ZodType } from "zod";
import { daysBetweenInclusive, isValidDate } from "../lib/dates";
import { AppError } from "../lib/errors";

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine(isValidDate, "Invalid calendar date");

export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");

const categorySchema = z.string().trim().max(40).nullable().optional();

export const createItemSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  sellingPrice: z.number().int().nonnegative().max(10_000_000),
  costPrice: z.number().int().nonnegative().max(10_000_000),
  category: categorySchema,
  isActive: z.boolean().optional(),
});

export const updateItemSchema = createItemSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: "Provide at least one field to update",
});

export const salesBodySchema = z.object({
  entries: z
    .array(
      z.object({
        itemId: z.string().trim().min(1),
        quantity: z.number().int().nonnegative().max(100_000),
      }),
    )
    .max(500),
});

export const dailyQuerySchema = z
  .object({
    from: dateSchema,
    to: dateSchema,
  })
  .refine((value) => value.from <= value.to, { message: "from must be on or before to" })
  .refine((value) => daysBetweenInclusive(value.from, value.to) <= 366, {
    message: "Date range cannot exceed 366 days",
  });

export const monthQuerySchema = z.object({
  month: monthSchema,
});

export type CreateItemInput = z.infer<typeof createItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;
export type SalesBody = z.infer<typeof salesBodySchema>;
export type DailyQuery = z.infer<typeof dailyQuerySchema>;
export type MonthQuery = z.infer<typeof monthQuerySchema>;

export function parseBody<T>(schema: ZodType<T>, body: unknown): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new AppError(400, "Invalid input", formatIssues(parsed.error.issues));
  }
  return parsed.data;
}

export function parseQuery<T>(schema: ZodType<T>, query: unknown): T {
  const parsed = schema.safeParse(query);
  if (!parsed.success) {
    throw new AppError(400, "Invalid query", formatIssues(parsed.error.issues));
  }
  return parsed.data;
}

export function parseDateParam(value: string | undefined): string {
  const parsed = dateSchema.safeParse(value);
  if (!parsed.success) {
    throw new AppError(400, "Invalid date", formatIssues(parsed.error.issues));
  }
  return parsed.data;
}

function formatIssues(issues: { path: PropertyKey[]; message: string }[]): { path: string; message: string }[] {
  return issues.map((issue) => ({
    path: issue.path.map(String).join("."),
    message: issue.message,
  }));
}

export function normalizeCategory(value: string | null | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}
