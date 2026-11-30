import { AppError } from "../lib/errors";
import { summarize, type MoneySummary } from "../lib/money";
import { prisma } from "../lib/prisma";
import type { SalesBody } from "../schemas/validation";

export type SaleEntryDto = {
  itemId: string;
  name: string;
  category: string | null;
  isActive: boolean;
  sellingPrice: number;
  costPrice: number;
  quantity: number;
  hasSavedSale: boolean;
  sellingPriceSnapshot: number | null;
  costPriceSnapshot: number | null;
};

export type SalesDayDto = {
  date: string;
  entries: SaleEntryDto[];
  summary: MoneySummary;
};

type EntryInput = SalesBody["entries"][number];

export async function getSalesDay(date: string): Promise<SalesDayDto> {
  const [items, sales] = await Promise.all([
    prisma.item.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.sale.findMany({
      where: { date },
      include: { item: true },
    }),
  ]);

  const salesByItem = new Map(sales.map((sale) => [sale.itemId, sale]));
  const seen = new Set<string>();
  const entries: SaleEntryDto[] = [];

  for (const item of items) {
    seen.add(item.id);
    const sale = salesByItem.get(item.id);
    entries.push({
      itemId: item.id,
      name: item.name,
      category: item.category,
      isActive: item.isActive,
      sellingPrice: item.sellingPrice,
      costPrice: item.costPrice,
      quantity: sale?.quantity ?? 0,
      hasSavedSale: sale != null,
      sellingPriceSnapshot: sale?.sellingPriceSnapshot ?? null,
      costPriceSnapshot: sale?.costPriceSnapshot ?? null,
    });
  }

  for (const sale of sales) {
    if (seen.has(sale.itemId)) continue;
    entries.push({
      itemId: sale.item.id,
      name: sale.item.name,
      category: sale.item.category,
      isActive: sale.item.isActive && sale.item.deletedAt == null,
      sellingPrice: sale.item.sellingPrice,
      costPrice: sale.item.costPrice,
      quantity: sale.quantity,
      hasSavedSale: true,
      sellingPriceSnapshot: sale.sellingPriceSnapshot,
      costPriceSnapshot: sale.costPriceSnapshot,
    });
  }

  entries.sort((a, b) => a.name.localeCompare(b.name));
  return { date, entries, summary: summaryFromEntries(entries) };
}

export async function saveSalesDay(date: string, entries: EntryInput[]): Promise<SalesDayDto> {
  const duplicate = findDuplicate(entries);
  if (duplicate) {
    throw new AppError(400, `Duplicate item in request: ${duplicate}`);
  }

  const itemIds = entries.map((entry) => entry.itemId);
  const items = await prisma.item.findMany({ where: { id: { in: itemIds } } });
  const itemsById = new Map(items.map((item) => [item.id, item]));

  for (const entry of entries) {
    const item = itemsById.get(entry.itemId);
    if (!item || item.deletedAt) {
      throw new AppError(400, "One or more items are missing or deleted");
    }
  }

  await prisma.$transaction(async (tx) => {
    for (const entry of entries) {
      const item = itemsById.get(entry.itemId);
      if (!item) continue;
      const existing = await tx.sale.findUnique({
        where: { date_itemId: { date, itemId: entry.itemId } },
      });

      if (entry.quantity === 0) {
        if (existing) {
          await tx.sale.delete({ where: { id: existing.id } });
        }
        continue;
      }

      if (existing) {
        await tx.sale.update({
          where: { id: existing.id },
          data: { quantity: entry.quantity },
        });
        continue;
      }

      await tx.sale.create({
        data: {
          date,
          itemId: entry.itemId,
          quantity: entry.quantity,
          sellingPriceSnapshot: item.sellingPrice,
          costPriceSnapshot: item.costPrice,
        },
      });
    }
  });

  return getSalesDay(date);
}

function summaryFromEntries(entries: SaleEntryDto[]): MoneySummary {
  let revenue = 0;
  let cost = 0;
  let itemsSold = 0;
  for (const entry of entries) {
    if (!entry.hasSavedSale || entry.quantity === 0) continue;
    const selling = entry.sellingPriceSnapshot ?? entry.sellingPrice;
    const unitCost = entry.costPriceSnapshot ?? entry.costPrice;
    revenue += entry.quantity * selling;
    cost += entry.quantity * unitCost;
    itemsSold += entry.quantity;
  }
  return summarize(revenue, cost, itemsSold);
}

function findDuplicate(entries: EntryInput[]): string | null {
  const seen = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.itemId)) return entry.itemId;
    seen.add(entry.itemId);
  }
  return null;
}
