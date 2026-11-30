import "dotenv/config";
import { addDays, todayISO } from "../src/lib/dates";
import { prisma } from "../src/lib/prisma";

type SampleItem = {
  name: string;
  sellingPrice: number;
  costPrice: number;
  category: string;
};

const sampleItems: SampleItem[] = [
  { name: "Samosa", sellingPrice: 1500, costPrice: 600, category: "Snacks" },
  { name: "Tea", sellingPrice: 1000, costPrice: 300, category: "Beverages" },
  { name: "Coffee", sellingPrice: 2000, costPrice: 800, category: "Beverages" },
  { name: "Sandwich", sellingPrice: 4000, costPrice: 1800, category: "Snacks" },
  { name: "Maggi", sellingPrice: 3000, costPrice: 1200, category: "Snacks" },
  { name: "Cold Drink", sellingPrice: 2500, costPrice: 1500, category: "Beverages" },
  { name: "Vada Pav", sellingPrice: 2000, costPrice: 800, category: "Snacks" },
  { name: "Paneer Roll", sellingPrice: 5000, costPrice: 2500, category: "Meals" },
  { name: "Biscuits", sellingPrice: 1000, costPrice: 500, category: "Packaged" },
  { name: "Water Bottle", sellingPrice: 2000, costPrice: 800, category: "Beverages" },
];

function weekday(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1)).getUTCDay();
}

function unit(seed: number): number {
  const value = Math.sin(seed) * 10000;
  return value - Math.floor(value);
}

async function main(): Promise<void> {
  await prisma.sale.deleteMany();
  await prisma.item.deleteMany();

  const items = [];
  for (const sample of sampleItems) {
    items.push(await prisma.item.create({ data: sample }));
  }

  const today = todayISO();
  const start = `${today.slice(0, 7)}-01`;
  const alwaysSold = new Set(["Samosa", "Tea", "Coffee"]);

  for (let date = start; date <= today; date = addDays(date, 1)) {
    const weekend = weekday(date) === 0 || weekday(date) === 6;
    const dayNumber = Number(date.slice(8, 10));
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item) continue;
      const roll = unit(dayNumber * 17 + index * 13);
      if (!alwaysSold.has(item.name) && roll < 0.18) continue;
      const span = weekend ? 22 : 12;
      const base = weekend ? 14 : 6;
      const quantity = base + Math.floor(unit(dayNumber * 31 + index * 7) * span);
      await prisma.sale.create({
        data: {
          date,
          itemId: item.id,
          quantity,
          sellingPriceSnapshot: item.sellingPrice,
          costPriceSnapshot: item.costPrice,
        },
      });
    }
  }

  const saleCount = await prisma.sale.count();
  console.log(`Seeded ${items.length} items and ${saleCount} sale lines through ${today}.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
