const rupeeFormat = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatInr(paise: number): string {
  const rounded = Math.round(paise);
  const negative = rounded < 0;
  const rupees = Math.abs(rounded) / 100;
  return `${negative ? "-" : ""}₹${rupeeFormat.format(rupees)}`;
}

export function formatMargin(value: number | null): string {
  if (value == null) return "—";
  return `${value.toFixed(1)}%`;
}

export function rupeesInputToPaise(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole, fraction = ""] = trimmed.split(".");
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(paise) || paise > 10_000_000) return null;
  return paise;
}

export function paiseToInput(paise: number): string {
  const whole = Math.floor(Math.abs(paise) / 100);
  const fraction = Math.abs(paise) % 100;
  if (fraction === 0) return String(whole);
  return `${whole}.${String(fraction).padStart(2, "0")}`;
}

export function profitColor(profit: number): string {
  if (profit > 0) return "#059669";
  if (profit < 0) return "#DC2626";
  return "#0F172A";
}
