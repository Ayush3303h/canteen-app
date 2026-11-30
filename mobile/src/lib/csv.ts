export type CsvLine = {
  date: string;
  name: string;
  category: string | null;
  quantity: number;
  sellingPrice: number;
  costPrice: number;
  revenue: number;
  cost: number;
  profit: number;
};

function cell(value: string | number): string {
  const text = String(value);
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

function rupees(paise: number): string {
  const negative = paise < 0;
  const abs = Math.abs(Math.round(paise));
  return `${negative ? "-" : ""}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

export function buildMonthlyCsv(lines: CsvLine[]): string {
  const header = [
    "Date",
    "Item",
    "Category",
    "Quantity",
    "Selling Price (INR)",
    "Cost Price (INR)",
    "Revenue (INR)",
    "Cost (INR)",
    "Profit (INR)",
  ];
  const rows = lines.map((line) => [
    line.date,
    line.name,
    line.category ?? "",
    line.quantity,
    rupees(line.sellingPrice),
    rupees(line.costPrice),
    rupees(line.revenue),
    rupees(line.cost),
    rupees(line.profit),
  ]);
  return [header, ...rows].map((row) => row.map((value) => cell(value)).join(",")).join("\n");
}
