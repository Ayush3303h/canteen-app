import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { buildMonthlyCsv, type CsvLine } from "@/src/lib/csv";

export async function shareMonthlyCsv(month: string, lines: CsvLine[]): Promise<void> {
  const csv = buildMonthlyCsv(lines);
  const file = new File(Paths.cache, `canteen-${month}.csv`);
  if (file.exists) file.delete();
  file.create();
  await file.write(csv);
  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error("Sharing is not available on this device");
  }
  await Sharing.shareAsync(file.uri, {
    mimeType: "text/csv",
    UTI: "public.comma-separated-values-text",
    dialogTitle: `Canteen report ${month}`,
  });
}
