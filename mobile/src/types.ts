export type Item = {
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

export type MoneySummary = {
  revenue: number;
  cost: number;
  profit: number;
  itemsSold: number;
  marginPercent: number | null;
};

export type SaleEntry = {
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

export type SalesDay = {
  date: string;
  entries: SaleEntry[];
  summary: MoneySummary;
};

export type DayTotal = { date: string } & MoneySummary;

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

export type DayDetail = {
  date: string;
  summary: MoneySummary;
  lines: DayLine[];
  bestSelling: { itemId: string; name: string; quantity: number } | null;
  mostProfitable: { itemId: string; name: string; profit: number } | null;
};

export type RankedItem = {
  itemId: string;
  name: string;
  category: string | null;
  quantity: number;
  revenue: number;
  cost: number;
  profit: number;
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

export type ItemInput = {
  name: string;
  sellingPrice: number;
  costPrice: number;
  category: string | null;
  isActive: boolean;
};
