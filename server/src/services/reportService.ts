import { addDays, eachDate, monthBounds, todayISO } from "../lib/dates";
import { summarize, toInt, type MoneySummary } from "../lib/money";
import { prisma } from "../lib/prisma";

type DayRow = {
  date: string;
  revenue: unknown;
  cost: unknown;
  itemsSold: unknown;
};

type ItemRow = {
  itemId: string;
  name: string;
  category: string | null;
  quantity: unknown;
  revenue: unknown;
  cost: unknown;
};

type LineRow = ItemRow & {
  date?: string;
  sellingPrice: unknown;
  costPrice: unknown;
};

export type DayTotal = { date: string } & MoneySummary;

export type RankedItem = {
  itemId: string;
  name: string;
  category: string | null;
  quantity: number;
  revenue: number;
  cost: number;
  profit: number;
};

export type DayLine = {
  itemId: string;
  name: string;
  category: string | null;
  quantity: number;
  sellingPrice: number;
  costPrice: number;
  revenue: number;
  cost: number;
  profit: number;
};

export type DailyReport = {
  from: string;
  to: string;
  days: DayTotal[];
};

export type DayDetail = {
  date: string;
  summary: MoneySummary;
  lines: DayLine[];
  bestSelling: { itemId: string; name: string; quantity: number } | null;
  mostProfitable: { itemId: string; name: string; profit: number } | null;
};

export type MonthlyReport = {
  month: string;
  summary: MoneySummary & {
    bestDay: { date: string; revenue: number; profit: number } | null;
  };
  daily: DayTotal[];
  topSelling: RankedItem[];
  topProfit: RankedItem[];
  lines: Array<DayLine & { date: string }>;
};

export type Dashboard = {
  today: { date: string } & MoneySummary;
  month: { month: string } & MoneySummary;
  last7Days: Array<{ date: string; revenue: number; cost: number; profit: number }>;
};

export async function getDailyReport(from: string, to: string): Promise<DailyReport> {
  const days = await dailyTotals(from, to);
  return { from, to, days };
}

export async function getDayDetail(date: string): Promise<DayDetail> {
  const rows = await prisma.$queryRaw<LineRow[]>`
    SELECT
      s."itemId" AS "itemId",
      i."name" AS "name",
      i."category" AS "category",
      s."quantity" AS "quantity",
      s."sellingPriceSnapshot" AS "sellingPrice",
      s."costPriceSnapshot" AS "costPrice",
      s."quantity" * s."sellingPriceSnapshot" AS "revenue",
      s."quantity" * s."costPriceSnapshot" AS "cost"
    FROM "Sale" s
    INNER JOIN "Item" i ON i."id" = s."itemId"
    WHERE s."date" = ${date}
    ORDER BY i."name" ASC
  `;

  const lines = rows.map(toLine);
  const summary = summarize(
    lines.reduce((sum, line) => sum + line.revenue, 0),
    lines.reduce((sum, line) => sum + line.cost, 0),
    lines.reduce((sum, line) => sum + line.quantity, 0),
  );

  return {
    date,
    summary,
    lines,
    bestSelling: pickBestSelling(lines),
    mostProfitable: pickMostProfitable(lines),
  };
}

export async function getMonthlyReport(month: string): Promise<MonthlyReport> {
  const { from, to } = monthBounds(month);
  const [daily, ranked, lineRows] = await Promise.all([
    dailyTotals(from, to),
    rankedItems(from, to),
    monthlyLines(from, to),
  ]);

  const revenue = daily.reduce((sum, day) => sum + day.revenue, 0);
  const cost = daily.reduce((sum, day) => sum + day.cost, 0);
  const itemsSold = daily.reduce((sum, day) => sum + day.itemsSold, 0);
  const summary = summarize(revenue, cost, itemsSold);

  let bestDay: { date: string; revenue: number; profit: number } | null = null;
  for (const day of daily) {
    if (day.itemsSold === 0) continue;
    if (!bestDay || day.revenue > bestDay.revenue || (day.revenue === bestDay.revenue && day.date > bestDay.date)) {
      bestDay = { date: day.date, revenue: day.revenue, profit: day.profit };
    }
  }

  const topSelling = [...ranked].sort((a, b) => b.quantity - a.quantity || b.profit - a.profit || a.name.localeCompare(b.name)).slice(0, 5);
  const topProfit = [...ranked].sort((a, b) => b.profit - a.profit || b.quantity - a.quantity || a.name.localeCompare(b.name)).slice(0, 5);

  return {
    month,
    summary: { ...summary, bestDay },
    daily,
    topSelling,
    topProfit,
    lines: lineRows,
  };
}

export async function getDashboard(): Promise<Dashboard> {
  const today = todayISO();
  const month = today.slice(0, 7);
  const monthFrom = `${month}-01`;
  const weekFrom = addDays(today, -6);
  const from = monthFrom < weekFrom ? monthFrom : weekFrom;
  const rows = await dailyTotals(from, today);
  const todaySummary = rows.find((day) => day.date === today) ?? { date: today, ...summarize(0, 0, 0) };
  const monthRows = rows.filter((day) => day.date >= monthFrom);
  const week = rows.filter((day) => day.date >= weekFrom);
  const monthRevenue = monthRows.reduce((sum, day) => sum + day.revenue, 0);
  const monthCost = monthRows.reduce((sum, day) => sum + day.cost, 0);
  const monthItems = monthRows.reduce((sum, day) => sum + day.itemsSold, 0);

  return {
    today: todaySummary,
    month: { month, ...summarize(monthRevenue, monthCost, monthItems) },
    last7Days: week.map((day) => ({
      date: day.date,
      revenue: day.revenue,
      cost: day.cost,
      profit: day.profit,
    })),
  };
}

async function dailyTotals(from: string, to: string): Promise<DayTotal[]> {
  const rows = await prisma.$queryRaw<DayRow[]>`
    SELECT
      "date" AS "date",
      SUM("quantity" * "sellingPriceSnapshot") AS "revenue",
      SUM("quantity" * "costPriceSnapshot") AS "cost",
      SUM("quantity") AS "itemsSold"
    FROM "Sale"
    WHERE "date" >= ${from} AND "date" <= ${to}
    GROUP BY "date"
    ORDER BY "date" ASC
  `;

  const byDate = new Map(rows.map((row) => [row.date, row]));
  return eachDate(from, to).map((date) => {
    const row = byDate.get(date);
    const revenue = toInt(row?.revenue);
    const cost = toInt(row?.cost);
    const itemsSold = toInt(row?.itemsSold);
    return { date, ...summarize(revenue, cost, itemsSold) };
  });
}

async function rankedItems(from: string, to: string): Promise<RankedItem[]> {
  const rows = await prisma.$queryRaw<ItemRow[]>`
    SELECT
      s."itemId" AS "itemId",
      i."name" AS "name",
      i."category" AS "category",
      SUM(s."quantity") AS "quantity",
      SUM(s."quantity" * s."sellingPriceSnapshot") AS "revenue",
      SUM(s."quantity" * s."costPriceSnapshot") AS "cost"
    FROM "Sale" s
    INNER JOIN "Item" i ON i."id" = s."itemId"
    WHERE s."date" >= ${from} AND s."date" <= ${to}
    GROUP BY s."itemId", i."name", i."category"
  `;

  return rows.map((row) => {
    const revenue = toInt(row.revenue);
    const cost = toInt(row.cost);
    return {
      itemId: row.itemId,
      name: row.name,
      category: row.category,
      quantity: toInt(row.quantity),
      revenue,
      cost,
      profit: revenue - cost,
    };
  });
}

async function monthlyLines(from: string, to: string): Promise<Array<DayLine & { date: string }>> {
  const rows = await prisma.$queryRaw<LineRow[]>`
    SELECT
      s."date" AS "date",
      s."itemId" AS "itemId",
      i."name" AS "name",
      i."category" AS "category",
      s."quantity" AS "quantity",
      s."sellingPriceSnapshot" AS "sellingPrice",
      s."costPriceSnapshot" AS "costPrice",
      s."quantity" * s."sellingPriceSnapshot" AS "revenue",
      s."quantity" * s."costPriceSnapshot" AS "cost"
    FROM "Sale" s
    INNER JOIN "Item" i ON i."id" = s."itemId"
    WHERE s."date" >= ${from} AND s."date" <= ${to}
    ORDER BY s."date" ASC, i."name" ASC
  `;

  return rows.map((row) => ({
    date: row.date ?? "",
    ...toLine(row),
  }));
}

function toLine(row: LineRow): DayLine {
  const revenue = toInt(row.revenue);
  const cost = toInt(row.cost);
  return {
    itemId: row.itemId,
    name: row.name,
    category: row.category,
    quantity: toInt(row.quantity),
    sellingPrice: toInt(row.sellingPrice),
    costPrice: toInt(row.costPrice),
    revenue,
    cost,
    profit: revenue - cost,
  };
}

function pickBestSelling(lines: DayLine[]): DayDetail["bestSelling"] {
  let best: DayLine | null = null;
  for (const line of lines) {
    if (line.quantity <= 0) continue;
    if (!best || line.quantity > best.quantity || (line.quantity === best.quantity && line.profit > best.profit)) {
      best = line;
    }
  }
  return best ? { itemId: best.itemId, name: best.name, quantity: best.quantity } : null;
}

function pickMostProfitable(lines: DayLine[]): DayDetail["mostProfitable"] {
  let best: DayLine | null = null;
  for (const line of lines) {
    if (line.quantity <= 0) continue;
    if (!best || line.profit > best.profit || (line.profit === best.profit && line.quantity > best.quantity)) {
      best = line;
    }
  }
  return best ? { itemId: best.itemId, name: best.name, profit: best.profit } : null;
}
