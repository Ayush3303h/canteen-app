import { addDays, todayISO } from "../src/lib/dates";

const base = process.env.API_URL ?? "http://127.0.0.1:4000";

type ItemResponse = { item: { id: string; sellingPrice: number } };
type ItemsResponse = { items: { id: string; name: string }[] };
type SalesResponse = {
  entries: {
    itemId: string;
    quantity: number;
    hasSavedSale: boolean;
    sellingPriceSnapshot: number | null;
  }[];
  summary: { revenue: number; cost: number; profit: number; itemsSold: number };
};
type DayResponse = {
  summary: { revenue: number; profit: number; itemsSold: number };
  bestSelling: { name: string; quantity: number } | null;
  lines: { name: string; quantity: number }[];
};
type MonthResponse = {
  summary: { revenue: number; itemsSold: number };
  daily: { date: string; revenue: number }[];
  lines: { date: string; name: string; quantity: number }[];
};
type DashboardResponse = { today: { revenue: number }; last7Days: { date: string }[] };

async function request<T>(path: string, init?: RequestInit): Promise<{ status: number; body: T }> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  const body = (await response.json()) as T;
  return { status: response.status, body };
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

async function main(): Promise<void> {
  const health = await request<{ ok: boolean }>("/api/health");
  assert(health.status === 200 && health.body.ok, "health failed");

  const created = await request<ItemResponse>("/api/items", {
    method: "POST",
    body: JSON.stringify({
      name: "Jalebi",
      sellingPrice: 2000,
      costPrice: 800,
      category: "Sweets",
      isActive: true,
    }),
  });
  assert(created.status === 201, "create item failed");
  const itemId = created.body.item.id;

  const invalid = await request<{ message: string }>("/api/items", {
    method: "POST",
    body: JSON.stringify({ name: "", sellingPrice: 1.5, costPrice: -1 }),
  });
  assert(invalid.status === 400, "validation should reject bad item");

  const date = "2020-01-15";
  const saved = await request<SalesResponse>(`/api/sales/${date}`, {
    method: "PUT",
    body: JSON.stringify({ entries: [{ itemId, quantity: 4 }] }),
  });
  assert(saved.status === 200, "save sales failed");
  assert(saved.body.summary.revenue === 8000, `revenue ${saved.body.summary.revenue}`);
  assert(saved.body.summary.cost === 3200, `cost ${saved.body.summary.cost}`);
  assert(saved.body.summary.profit === 4800, `profit ${saved.body.summary.profit}`);
  assert(saved.body.summary.itemsSold === 4, "qty");

  await request("/api/items/" + itemId, {
    method: "PUT",
    body: JSON.stringify({ sellingPrice: 3000, costPrice: 900 }),
  });

  const edited = await request<SalesResponse>(`/api/sales/${date}`, {
    method: "PUT",
    body: JSON.stringify({ entries: [{ itemId, quantity: 5 }] }),
  });
  assert(edited.body.summary.revenue === 10000, "snapshot should keep original selling price");
  assert(edited.body.summary.cost === 4000, "snapshot should keep original cost");
  const line = edited.body.entries.find((entry) => entry.itemId === itemId);
  assert(line?.sellingPriceSnapshot === 2000, "snapshot field changed");

  const day = await request<DayResponse>(`/api/reports/daily/${date}`);
  assert(day.body.summary.profit === 6000, "day profit");
  assert(day.body.bestSelling?.name === "Jalebi", "best selling");
  assert(day.body.lines.length === 1, "day lines");

  const list = await request<{ days: { date: string; profit: number }[] }>(
    `/api/reports/daily?from=${date}&to=${date}`,
  );
  assert(list.body.days[0]?.profit === 6000, "daily list");

  const month = await request<MonthResponse>("/api/reports/monthly?month=2020-01");
  assert(month.body.summary.revenue === 10000, "monthly revenue includes snapshot sale");
  assert(month.body.lines.some((row) => row.name === "Jalebi" && row.quantity === 5), "monthly lines");

  const cleared = await request<SalesResponse>(`/api/sales/${date}`, {
    method: "PUT",
    body: JSON.stringify({ entries: [{ itemId, quantity: 0 }] }),
  });
  assert(cleared.body.summary.itemsSold === 0, "clear day");

  const removed = await request<{ ok: boolean }>(`/api/items/${itemId}`, { method: "DELETE" });
  assert(removed.status === 200 && removed.body.ok, "soft delete");
  const items = await request<ItemsResponse>("/api/items");
  assert(!items.body.items.some((item) => item.id === itemId), "deleted item still listed");

  const dashboard = await request<DashboardResponse>("/api/dashboard");
  assert(dashboard.body.last7Days.length === 7, "last 7 days");
  assert(dashboard.body.today.revenue > 0, "seeded today revenue");

  const today = todayISO();
  const recent = await request<{ days: { revenue: number }[] }>(
    `/api/reports/daily?from=${addDays(today, -6)}&to=${today}`,
  );
  assert(recent.body.days.length === 7, "recent range");

  console.log("API verification passed.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
