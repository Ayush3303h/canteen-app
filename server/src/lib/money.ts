export function marginPercent(profit: number, revenue: number): number | null {
  if (revenue <= 0) return null;
  return Math.round((profit / revenue) * 1000) / 10;
}

export function toInt(value: unknown): number {
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export type MoneySummary = {
  revenue: number;
  cost: number;
  profit: number;
  itemsSold: number;
  marginPercent: number | null;
};

export function summarize(revenue: number, cost: number, itemsSold: number): MoneySummary {
  const profit = revenue - cost;
  return {
    revenue,
    cost,
    profit,
    itemsSold,
    marginPercent: marginPercent(profit, revenue),
  };
}
