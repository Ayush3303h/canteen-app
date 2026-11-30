import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import Toast from "react-native-toast-message";
import { errorMessage, fetchDaily, fetchMonth, queryKeys } from "@/src/api";
import { TrendChart } from "@/src/components/TrendChart";
import { Button, Card, EmptyState, ErrorState, MoneyText, SkeletonList } from "@/src/components/ui";
import { addDays, currentMonth, formatDayLabel, formatLongDate, formatMonth, shiftMonth, todayISO } from "@/src/lib/dates";
import { formatInr, formatMargin } from "@/src/lib/money";
import { shareMonthlyCsv } from "@/src/lib/shareCsv";
import { theme } from "@/src/theme";
import type { DayTotal, RankedItem } from "@/src/types";

export default function ReportsScreen() {
  const [mode, setMode] = useState<"daily" | "monthly">("daily");
  return (
    <View style={styles.screen}>
      <View style={styles.switcher}>
        <Segment label="Daily" active={mode === "daily"} onPress={() => setMode("daily")} />
        <Segment label="Monthly" active={mode === "monthly"} onPress={() => setMode("monthly")} />
      </View>
      {mode === "daily" ? <DailyList /> : <MonthlyList />}
    </View>
  );
}

function Segment({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.segment, active && styles.segmentActive]}>
      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
    </Pressable>
  );
}

function DailyList() {
  const to = todayISO();
  const from = addDays(to, -29);
  const report = useQuery({ queryKey: queryKeys.daily(from, to), queryFn: () => fetchDaily(from, to) });
  const days = [...(report.data?.days ?? [])].reverse().filter((day) => day.itemsSold > 0);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={report.isRefetching} onRefresh={() => void report.refetch()} />}
    >
      <Text style={styles.hint}>Last 30 days. Tap a day for the item breakdown.</Text>
      {report.isLoading ? <SkeletonList /> : null}
      {report.error ? <ErrorState message={errorMessage(report.error)} onRetry={() => void report.refetch()} /> : null}
      {report.data && days.length === 0 ? (
        <EmptyState icon="calendar-outline" title="No sales yet" message="Record a day of sales and it will show up here." />
      ) : null}
      {days.map((day) => (
        <Pressable key={day.date} onPress={() => router.push(`/reports/${day.date}` as Href)}>
          <DayRow day={day} />
        </Pressable>
      ))}
    </ScrollView>
  );
}

function DayRow({ day }: { day: DayTotal }) {
  return (
    <Card style={styles.dayCard}>
      <View style={styles.dayTop}>
        <Text style={styles.dayTitle}>{formatLongDate(day.date)}</Text>
        <Ionicons name="chevron-forward" size={18} color={theme.colors.muted} />
      </View>
      <Text style={styles.dayMeta}>
        {formatInr(day.revenue)} revenue · {day.itemsSold} sold
      </Text>
      <MoneyText paise={day.profit} colored />
    </Card>
  );
}

function MonthlyList() {
  const [month, setMonth] = useState(currentMonth());
  const [exporting, setExporting] = useState(false);
  const report = useQuery({ queryKey: queryKeys.month(month), queryFn: () => fetchMonth(month) });
  const data = report.data;

  const exportCsv = async () => {
    if (!data || data.lines.length === 0) {
      Toast.show({ type: "info", text1: "No sales to export for this month" });
      return;
    }
    setExporting(true);
    try {
      await shareMonthlyCsv(month, data.lines);
    } catch (error) {
      Toast.show({ type: "error", text1: error instanceof Error ? error.message : "Export failed" });
    } finally {
      setExporting(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={report.isRefetching} onRefresh={() => void report.refetch()} />}
    >
      <View style={styles.monthNav}>
        <Pressable accessibilityLabel="Previous month" onPress={() => setMonth((current) => shiftMonth(current, -1))} style={styles.arrow}>
          <Ionicons name="chevron-back" size={22} color={theme.colors.primary} />
        </Pressable>
        <Text style={styles.monthLabel}>{formatMonth(month)}</Text>
        <Pressable
          accessibilityLabel="Next month"
          onPress={() => setMonth((current) => shiftMonth(current, 1))}
          style={styles.arrow}
        >
          <Ionicons name="chevron-forward" size={22} color={theme.colors.primary} />
        </Pressable>
      </View>
      {report.isLoading ? <SkeletonList /> : null}
      {report.error ? <ErrorState message={errorMessage(report.error)} onRetry={() => void report.refetch()} /> : null}
      {data ? (
        <>
          <View style={styles.grid}>
            <Info label="Revenue" value={formatInr(data.summary.revenue)} />
            <Info label="Cost" value={formatInr(data.summary.cost)} />
            <Info label="Net profit" value={formatInr(data.summary.profit)} colored={data.summary.profit} />
            <Info label="Margin" value={formatMargin(data.summary.marginPercent)} />
            <Info label="Items sold" value={String(data.summary.itemsSold)} />
            <Info label="Best day" value={data.summary.bestDay ? formatDayLabel(data.summary.bestDay.date) : "—"} />
          </View>
          <Card>
            <Text style={styles.cardTitle}>Daily revenue and profit</Text>
            <TrendChart points={data.daily} scrollable />
          </Card>
          <Text style={styles.blockTitle}>Top selling</Text>
          <RankList items={data.topSelling} mode="quantity" />
          <Text style={styles.blockTitle}>Top profit</Text>
          <RankList items={data.topProfit} mode="profit" />
          <Button label="Export CSV" icon="share-outline" onPress={() => void exportCsv()} loading={exporting} />
          <Text style={styles.blockTitle}>Day by day</Text>
          {[...data.daily].reverse().filter((day) => day.itemsSold > 0).map((day) => (
            <Pressable key={day.date} onPress={() => router.push(`/reports/${day.date}` as Href)}>
              <DayRow day={day} />
            </Pressable>
          ))}
          {data.summary.itemsSold === 0 ? (
            <EmptyState icon="bar-chart-outline" title="No sales this month" message="Choose another month or record sales." />
          ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}

function Info({ label, value, colored }: { label: string; value: string; colored?: number }) {
  return (
    <Card style={styles.info}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, colored != null ? { color: colored >= 0 ? theme.colors.profit : theme.colors.loss } : null]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </Card>
  );
}

function RankList({ items, mode }: { items: RankedItem[]; mode: "quantity" | "profit" }) {
  if (items.length === 0) {
    return <Text style={styles.emptyRank}>No sales yet.</Text>;
  }
  return (
    <Card style={styles.rankCard}>
      {items.map((item, index) => (
        <View key={item.itemId} style={styles.rankRow}>
          <Text style={styles.rankIndex}>{index + 1}</Text>
          <View style={styles.rankBody}>
            <Text style={styles.rankName} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.rankMeta}>{item.quantity} sold</Text>
          </View>
          <MoneyText paise={mode === "profit" ? item.profit : item.revenue} colored={mode === "profit"} />
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  switcher: { flexDirection: "row", margin: 16, marginBottom: 0, backgroundColor: "#fff", borderRadius: 14, padding: 4 },
  segment: { flex: 1, minHeight: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  segmentActive: { backgroundColor: theme.colors.primary },
  segmentText: { fontWeight: "700", color: theme.colors.muted },
  segmentTextActive: { color: "#fff" },
  content: { padding: 16, gap: 12 },
  hint: { color: theme.colors.muted, fontSize: 14 },
  dayCard: { gap: 4 },
  dayTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dayTitle: { fontSize: 16, fontWeight: "800", color: theme.colors.text },
  dayMeta: { color: theme.colors.muted, fontSize: 13 },
  monthNav: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  monthLabel: { fontSize: 20, fontWeight: "800", color: theme.colors.text },
  arrow: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  info: { width: "48%", flexGrow: 1 },
  infoLabel: { fontSize: 13, color: theme.colors.muted, fontWeight: "600" },
  infoValue: { marginTop: 6, fontSize: 16, fontWeight: "800", color: theme.colors.text },
  cardTitle: { fontSize: 16, fontWeight: "800", marginBottom: 8, color: theme.colors.text },
  blockTitle: { fontSize: 18, fontWeight: "800", color: theme.colors.text, marginTop: 4 },
  rankCard: { gap: 12 },
  rankRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  rankIndex: { width: 22, fontWeight: "800", color: theme.colors.primary },
  rankBody: { flex: 1 },
  rankName: { fontSize: 15, fontWeight: "700", color: theme.colors.text },
  rankMeta: { fontSize: 13, color: theme.colors.muted },
  emptyRank: { color: theme.colors.muted },
});
