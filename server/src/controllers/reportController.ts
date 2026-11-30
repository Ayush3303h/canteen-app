import type { Request, Response } from "express";
import { getDailyReport, getDashboard, getDayDetail, getMonthlyReport } from "../services/reportService";
import { dailyQuerySchema, monthQuerySchema, parseDateParam, parseQuery } from "../schemas/validation";

export async function getDaily(req: Request, res: Response): Promise<void> {
  const query = parseQuery(dailyQuerySchema, req.query);
  const report = await getDailyReport(query.from, query.to);
  res.json(report);
}

export async function getOneDay(req: Request, res: Response): Promise<void> {
  const date = parseDateParam(typeof req.params.date === "string" ? req.params.date : undefined);
  const report = await getDayDetail(date);
  res.json(report);
}

export async function getMonthly(req: Request, res: Response): Promise<void> {
  const query = parseQuery(monthQuerySchema, req.query);
  const report = await getMonthlyReport(query.month);
  res.json(report);
}

export async function getHome(_req: Request, res: Response): Promise<void> {
  const dashboard = await getDashboard();
  res.json(dashboard);
}
