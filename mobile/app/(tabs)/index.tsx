import { useQuery } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { errorMessage, fetchDashboard, queryKeys } from "@/src/api";
import { TrendChart } from "@/src/components/TrendChart";
import { Button, Card, ErrorState, MoneyText, SkeletonList } from "@/src/components/ui";
import { formatLongDate, formatMonth } from "@/src/lib/dates";
import { formatMargin } from "@/src/lib/money";
import { theme } from "@/src/theme";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const dashboard = useQuery({ queryKey: queryKeys.dashboard, queryFn: fetchDashboard });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: 24 }]}
      refreshControl={<RefreshControl refreshing={dashboard.isRefetching} onRefresh={() => void dashboard.refetch()} />}
    >
      <Text style={styles.kicker}>Canteen Manager</Text>
      <Text style={styles.title}>Today</Text>
      {dashboard.isLoading ? <SkeletonList /> : null}
      {dashboard.error ? <ErrorState message={errorMessage(dashboard.error)} onRetry={() => void dashboard.refetch()} /> : null}
      {dashboard.data ? (
        <>
          <Text style={styles.date}>{formatLongDate(dashboard.data.today.date)}</Text>
          <View style={styles.hero}>
            <Text style={styles.heroLabel}>Net profit</Text>
            <MoneyText paise={dashboard.data.today.profit} colored style={styles.heroValue} />
            <Text style={styles.heroMeta}>{dashboard.data.today.itemsSold} items sold</Text>
          </View>
          <View style={styles.row}>
            <Mini label="Revenue" paise={dashboard.data.today.revenue} />
            <Mini label="Cost" paise={dashboard.data.today.cost} />
          </View>
          <Button label="Add today's sales" icon="add" onPress={() => router.push(`/(tabs)/sales?date=${dashboard.data.today.date}` as Href)} />

          <Text style={styles.section}>{formatMonth(dashboard.data.month.month)}</Text>
          <Card>
            <View style={styles.monthRow}>
              <MonthStat label="Revenue" paise={dashboard.data.month.revenue} />
              <MonthStat label="Cost" paise={dashboard.data.month.cost} />
            </View>
            <View style={styles.monthRow}>
              <MonthStat label="Profit" paise={dashboard.data.month.profit} colored />
              <View style={styles.monthStat}>
                <Text style={styles.miniLabel}>Margin</Text>
                <Text style={styles.miniValue}>{formatMargin(dashboard.data.month.marginPercent)}</Text>
              </View>
            </View>
            <Text style={styles.sold}>{dashboard.data.month.itemsSold} items sold this month</Text>
          </Card>

          <Text style={styles.section}>Last 7 days</Text>
          <Card>
            <TrendChart points={dashboard.data.last7Days} />
          </Card>
        </>
      ) : null}
    </ScrollView>
  );
}

function Mini({ label, paise }: { label: string; paise: number }) {
  return (
    <Card style={styles.mini}>
      <Text style={styles.miniLabel}>{label}</Text>
      <MoneyText paise={paise} style={styles.miniValue} />
    </Card>
  );
}

function MonthStat({ label, paise, colored = false }: { label: string; paise: number; colored?: boolean }) {
  return (
    <View style={styles.monthStat}>
      <Text style={styles.miniLabel}>{label}</Text>
      <MoneyText paise={paise} colored={colored} style={styles.miniValue} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { paddingHorizontal: 16, gap: 12 },
  kicker: { fontSize: 13, fontWeight: "700", color: theme.colors.primary, letterSpacing: 0.3 },
  title: { fontSize: 32, fontWeight: "800", color: theme.colors.text },
  date: { fontSize: 15, color: theme.colors.muted, marginTop: -6 },
  hero: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
    shadowColor: "#0F172A",
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  heroLabel: { fontSize: 14, fontWeight: "600", color: theme.colors.muted },
  heroValue: { fontSize: 34, marginTop: 4 },
  heroMeta: { marginTop: 6, color: theme.colors.muted, fontSize: 14 },
  row: { flexDirection: "row", gap: 12 },
  mini: { flex: 1 },
  miniLabel: { fontSize: 13, color: theme.colors.muted, fontWeight: "600" },
  miniValue: { fontSize: 18, marginTop: 6 },
  section: { fontSize: 18, fontWeight: "800", color: theme.colors.text, marginTop: 8 },
  monthRow: { flexDirection: "row", gap: 12, marginBottom: 12 },
  monthStat: { flex: 1 },
  sold: { fontSize: 14, color: theme.colors.muted },
});
