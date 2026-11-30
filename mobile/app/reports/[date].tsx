import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { errorMessage, fetchDay, queryKeys } from "@/src/api";
import { Button, Card, EmptyState, ErrorState, MoneyText, SkeletonList } from "@/src/components/ui";
import { formatLongDate, isValidDate } from "@/src/lib/dates";
import { formatInr } from "@/src/lib/money";
import { theme } from "@/src/theme";

export default function DayReportScreen() {
  const params = useLocalSearchParams<{ date: string }>();
  const date = typeof params.date === "string" ? params.date : "";
  const valid = isValidDate(date);
  const report = useQuery({
    queryKey: queryKeys.day(date),
    queryFn: () => fetchDay(date),
    enabled: valid,
  });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={report.isRefetching} onRefresh={() => void report.refetch()} />}
    >
      <Text style={styles.date}>{valid ? formatLongDate(date) : "Invalid date"}</Text>
      {!valid ? <ErrorState message="That date is not valid." onRetry={() => router.back()} /> : null}
      {report.isLoading ? <SkeletonList /> : null}
      {report.error ? <ErrorState message={errorMessage(report.error)} onRetry={() => void report.refetch()} /> : null}
      {report.data ? (
        <>
          <View style={styles.summary}>
            <Summary label="Revenue" paise={report.data.summary.revenue} />
            <Summary label="Cost" paise={report.data.summary.cost} />
            <Summary label="Profit" paise={report.data.summary.profit} colored />
          </View>
          <Text style={styles.sold}>{report.data.summary.itemsSold} items sold</Text>
          {report.data.lines.length === 0 ? (
            <EmptyState
              icon="receipt-outline"
              title="No sales this day"
              message="Record quantities and they will appear in this breakdown."
              actionLabel="Record sales"
              onAction={() => router.push(`/(tabs)/sales?date=${date}` as Href)}
            />
          ) : (
            report.data.lines.map((line) => {
              const best = report.data?.bestSelling?.itemId === line.itemId;
              const profitable = report.data?.mostProfitable?.itemId === line.itemId;
              return (
                <Card key={line.itemId}>
                  <View style={styles.lineTop}>
                    <Text style={styles.name}>{line.name}</Text>
                    <Text style={styles.qty}>{line.quantity}</Text>
                  </View>
                  <Text style={styles.meta}>
                    {formatInr(line.sellingPrice)} sell · {formatInr(line.costPrice)} cost
                  </Text>
                  <View style={styles.badges}>
                    {best ? <Text style={styles.badge}>Best selling</Text> : null}
                    {profitable ? <Text style={[styles.badge, styles.profitBadge]}>Most profitable</Text> : null}
                  </View>
                  <View style={styles.figures}>
                    <Figure label="Revenue" paise={line.revenue} />
                    <Figure label="Cost" paise={line.cost} />
                    <Figure label="Profit" paise={line.profit} colored />
                  </View>
                </Card>
              );
            })
          )}
          {report.data.lines.length > 0 ? (
            <Button label="Edit this day" variant="secondary" onPress={() => router.push(`/(tabs)/sales?date=${date}` as Href)} />
          ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}

function Summary({ label, paise, colored = false }: { label: string; paise: number; colored?: boolean }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={styles.figureLabel}>{label}</Text>
      <MoneyText paise={paise} colored={colored} style={styles.summaryValue} />
    </View>
  );
}

function Figure({ label, paise, colored = false }: { label: string; paise: number; colored?: boolean }) {
  return (
    <View style={styles.figure}>
      <Text style={styles.figureLabel}>{label}</Text>
      <MoneyText paise={paise} colored={colored} style={styles.figureValue} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  date: { fontSize: 22, fontWeight: "800", color: theme.colors.text },
  summary: { flexDirection: "row", gap: 8 },
  summaryItem: { flex: 1, backgroundColor: "#fff", borderRadius: 16, padding: 12 },
  summaryValue: { fontSize: 14, marginTop: 4 },
  sold: { color: theme.colors.muted, fontSize: 14 },
  lineTop: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  name: { flex: 1, fontSize: 16, fontWeight: "800", color: theme.colors.text },
  qty: { fontSize: 18, fontWeight: "800", color: theme.colors.primary },
  meta: { marginTop: 4, color: theme.colors.muted, fontSize: 13 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  badge: {
    backgroundColor: theme.colors.primarySoft,
    color: theme.colors.primary,
    overflow: "hidden",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 12,
    fontWeight: "700",
  },
  profitBadge: { backgroundColor: theme.colors.profitSoft, color: theme.colors.profit },
  figures: { flexDirection: "row", marginTop: 12, gap: 8 },
  figure: { flex: 1 },
  figureLabel: { fontSize: 12, color: theme.colors.muted, fontWeight: "600" },
  figureValue: { fontSize: 14, marginTop: 2 },
});
