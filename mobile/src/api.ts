import axios from "axios";
import { apiBaseUrl } from "@/src/config";
import type { Dashboard, DayDetail, DayTotal, Item, ItemInput, MonthlyReport, SalesDay } from "@/src/types";

export const http = axios.create({
  baseURL: `${apiBaseUrl}/api`,
  timeout: 50_000,
  headers: { "Content-Type": "application/json" },
});

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data;
    if (typeof data === "object" && data !== null && "message" in data && typeof data.message === "string") {
      return data.message;
    }
    if (error.code === "ECONNABORTED") {
      return "The server is still waking up. Wait a moment and try again.";
    }
    if (error.code === "ERR_NETWORK" || error.message === "Network Error") {
      return "Can't reach the server. Check that the API is running and EXPO_PUBLIC_API_URL points at this computer.";
    }
    return error.message;
  }
  return "Something went wrong";
}

export const queryKeys = {
  items: ["items"] as const,
  sales: (date: string) => ["sales", date] as const,
  daily: (from: string, to: string) => ["reports", "daily", from, to] as const,
  day: (date: string) => ["reports", "day", date] as const,
  month: (month: string) => ["reports", "month", month] as const,
  dashboard: ["dashboard"] as const,
};

export async function fetchItems(): Promise<Item[]> {
  const response = await http.get<{ items: Item[] }>("/items");
  return response.data.items;
}

export async function createItem(input: ItemInput): Promise<Item> {
  const response = await http.post<{ item: Item }>("/items", input);
  return response.data.item;
}

export async function updateItem(id: string, input: Partial<ItemInput>): Promise<Item> {
  const response = await http.put<{ item: Item }>(`/items/${id}`, input);
  return response.data.item;
}

export async function deleteItem(id: string): Promise<void> {
  await http.delete(`/items/${id}`);
}

export async function fetchSales(date: string): Promise<SalesDay> {
  const response = await http.get<SalesDay>("/sales", { params: { date } });
  return response.data;
}

export async function saveSales(date: string, entries: { itemId: string; quantity: number }[]): Promise<SalesDay> {
  const response = await http.put<SalesDay>(`/sales/${date}`, { entries });
  return response.data;
}

export async function fetchDaily(from: string, to: string): Promise<{ from: string; to: string; days: DayTotal[] }> {
  const response = await http.get<{ from: string; to: string; days: DayTotal[] }>("/reports/daily", {
    params: { from, to },
  });
  return response.data;
}

export async function fetchDay(date: string): Promise<DayDetail> {
  const response = await http.get<DayDetail>(`/reports/daily/${date}`);
  return response.data;
}

export async function fetchMonth(month: string): Promise<MonthlyReport> {
  const response = await http.get<MonthlyReport>("/reports/monthly", { params: { month } });
  return response.data;
}

export async function fetchDashboard(): Promise<Dashboard> {
  const response = await http.get<Dashboard>("/dashboard");
  return response.data;
}
