import type { Item } from "../../generated/prisma/client";
import { AppError } from "../lib/errors";
import { marginPercent } from "../lib/money";
import { prisma } from "../lib/prisma";
import { normalizeCategory, type CreateItemInput, type UpdateItemInput } from "../schemas/validation";

export type ItemDto = {
  id: string;
  name: string;
  sellingPrice: number;
  costPrice: number;
  profitPerUnit: number;
  marginPercent: number | null;
  category: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export function toItemDto(item: Item): ItemDto {
  const profitPerUnit = item.sellingPrice - item.costPrice;
  return {
    id: item.id,
    name: item.name,
    sellingPrice: item.sellingPrice,
    costPrice: item.costPrice,
    profitPerUnit,
    marginPercent: marginPercent(profitPerUnit, item.sellingPrice),
    category: item.category,
    isActive: item.isActive,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

export async function listItems(): Promise<ItemDto[]> {
  const items = await prisma.item.findMany({
    where: { deletedAt: null },
    orderBy: { name: "asc" },
  });
  return items.map(toItemDto);
}

export async function createItem(input: CreateItemInput): Promise<ItemDto> {
  const item = await prisma.item.create({
    data: {
      name: input.name,
      sellingPrice: input.sellingPrice,
      costPrice: input.costPrice,
      category: normalizeCategory(input.category),
      isActive: input.isActive ?? true,
    },
  });
  return toItemDto(item);
}

export async function updateItem(id: string, input: UpdateItemInput): Promise<ItemDto> {
  const existing = await prisma.item.findUnique({ where: { id } });
  if (!existing || existing.deletedAt) {
    throw new AppError(404, "Item not found");
  }

  const item = await prisma.item.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.sellingPrice !== undefined ? { sellingPrice: input.sellingPrice } : {}),
      ...(input.costPrice !== undefined ? { costPrice: input.costPrice } : {}),
      ...(input.category !== undefined ? { category: normalizeCategory(input.category) } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });
  return toItemDto(item);
}

export async function softDeleteItem(id: string): Promise<void> {
  const existing = await prisma.item.findUnique({ where: { id } });
  if (!existing || existing.deletedAt) {
    throw new AppError(404, "Item not found");
  }
  await prisma.item.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
}
