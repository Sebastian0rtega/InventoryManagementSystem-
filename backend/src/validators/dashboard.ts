import { z } from "zod";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const dateParamSchema = z
  .string()
  .trim()
  .refine(isValidCalendarDate, "La fecha debe tener formato válido YYYY-MM-DD.");

export const dashboardQuerySchema = z
  .object({
    storeId: z
      .string()
      .trim()
      .regex(/^[1-9]\d*$/, "storeId debe ser un número entero positivo.")
      .transform(Number)
      .optional(),
    from: dateParamSchema.optional(),
    to: dateParamSchema.optional(),
  })
  .refine(
    (data) => !(data.from && data.to && data.from > data.to),
    {
      message: "La fecha inicial (from) no puede ser mayor que la fecha final (to).",
      path: ["from"],
    },
  );

export type DashboardQuery = z.infer<typeof dashboardQuerySchema>;
