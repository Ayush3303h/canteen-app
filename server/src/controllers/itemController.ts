import type { Request, Response } from "express";
import { createItem, listItems, softDeleteItem, updateItem } from "../services/itemService";
import { createItemSchema, parseBody, updateItemSchema } from "../schemas/validation";

function idParam(value: string | string[] | undefined): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    return "";
  }
  return value;
}

export async function getItems(_req: Request, res: Response): Promise<void> {
  const items = await listItems();
  res.json({ items });
}

export async function postItem(req: Request, res: Response): Promise<void> {
  const body = parseBody(createItemSchema, req.body);
  const item = await createItem(body);
  res.status(201).json({ item });
}

export async function putItem(req: Request, res: Response): Promise<void> {
  const body = parseBody(updateItemSchema, req.body);
  const item = await updateItem(idParam(req.params.id), body);
  res.json({ item });
}

export async function deleteItem(req: Request, res: Response): Promise<void> {
  await softDeleteItem(idParam(req.params.id));
  res.json({ ok: true });
}
