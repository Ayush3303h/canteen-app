import { useEffect, useState } from "react";
import { useWindowDimensions, View, Text, StyleSheet } from "react-native";
import { theme } from "@/src/theme";

type LineChartComponent = typeof import("react-native-gifted-charts").LineChart;

type Point = { date: string; revenue: number; profit: number };

export function TrendChart({ points, scrollable = false }: { points: Point[]; scrollable?: boolean }) {
  const { width } = useWindowDimensions();
  const [LineChart, setLineChart] = useState<LineChartComponent | null>(null);

  useEffect(() => {
    let cancelled = false;
    void import("react-native-gifted-charts").then((mod) => {
      if (!cancelled) setLineChart(() => mod.LineChart);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const chartWidth = Math.max(260, Math.min(width - 64, 760));
  const rupees = points.flatMap((point) => [point.revenue / 100, point.profit / 100]);
  const max = Math.max(10, ...rupees, 0);
  const min = Math.min(0, ...rupees);
  const spacing = scrollable ? 32 : Math.max(18, (chartWidth - 70) / Math.max(points.length, 1));

  return (
    <View>
      <View style={styles.legend}>
        <Legend color={theme.colors.primary} label="Revenue" />
        <Legend color={theme.colors.profit} label="Profit" />
      </View>
      {LineChart ? (
      <LineChart
        data={points.map((point) => ({
          value: point.revenue / 100,
          label: labelFor(point.date, scrollable),
        }))}
        data2={points.map((point) => ({ value: point.profit / 100 }))}
        height={168}
        width={chartWidth}
        spacing={spacing}
        initialSpacing={12}
        endSpacing={12}
        color1={theme.colors.primary}
        color2={theme.colors.profit}
        thickness={3}
        thickness2={3}
        curved={points.length > 2}
        areaChart
        startFillColor1={theme.colors.primary}
        endFillColor1={theme.colors.primary}
        startOpacity={0.18}
        endOpacity={0.02}
        hideDataPoints
        disableScroll={!scrollable}
        maxValue={max}
        mostNegativeValue={min < 0 ? Math.abs(min) : 0}
        noOfSections={4}
        yAxisThickness={0}
        xAxisThickness={1}
        xAxisColor={theme.colors.border}
        rulesColor={theme.colors.border}
        yAxisTextStyle={styles.axis}
        xAxisLabelTextStyle={styles.axis}
        yAxisLabelPrefix="₹"
        formatYLabel={formatAxis}
        yAxisLabelWidth={46}
        isAnimated={false}
      />
      ) : (
        <View style={styles.chartPlaceholder} />
      )}
    </View>
  );
}

function labelFor(iso: string, scrollable: boolean): string {
  const day = Number(iso.slice(8));
  if (!scrollable) return String(day);
  return day === 1 || day % 5 === 0 ? String(day) : "";
}

function formatAxis(label: string): string {
  const value = Number(label);
  if (!Number.isFinite(value)) return label;
  if (Math.abs(value) >= 1000) return `${Math.round(value / 100) / 10}k`;
  return String(Math.round(value));
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: "row", gap: 16, marginBottom: 8 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { fontSize: 13, color: theme.colors.muted, fontWeight: "600" },
  axis: { color: theme.colors.muted, fontSize: 12 },
  chartPlaceholder: { height: 168 },
});
