import type { Request, Response } from "express";
import { getSalesDay, saveSalesDay } from "../services/saleService";
import { parseBody, parseDateParam, salesBodySchema } from "../schemas/validation";

function dateParam(value: string | string[] | undefined): string {
  return parseDateParam(typeof value === "string" ? value : undefined);
}

export async function getSales(req: Request, res: Response): Promise<void> {
  const date = parseDateParam(typeof req.query.date === "string" ? req.query.date : undefined);
  const day = await getSalesDay(date);
  res.json(day);
}

export async function putSales(req: Request, res: Response): Promise<void> {
  const date = dateParam(req.params.date);
  const body = parseBody(salesBodySchema, req.body);
  const day = await saveSalesDay(date, body.entries);
  res.json(day);
}
