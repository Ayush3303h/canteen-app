import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import Toast from "react-native-toast-message";
import { errorMessage, fetchSales, queryKeys, saveSales } from "@/src/api";
import { DateField } from "@/src/components/DateField";
import { QuantityStepper } from "@/src/components/QuantityStepper";
import { Button, EmptyState, ErrorState, MoneyText, SkeletonList } from "@/src/components/ui";
import { isValidDate, todayISO } from "@/src/lib/dates";
import { formatInr } from "@/src/lib/money";
import { theme } from "@/src/theme";
import type { SaleEntry } from "@/src/types";

export default function SalesScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const initial = typeof params.date === "string" && isValidDate(params.date) ? params.date : todayISO();
  const [date, setDate] = useState(initial);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<Record<string, number>>({});
  const queryClient = useQueryClient();
  const sales = useQuery({ queryKey: queryKeys.sales(date), queryFn: () => fetchSales(date) });

  useEffect(() => {
    if (typeof params.date === "string" && isValidDate(params.date)) setDate(params.date);
  }, [params.date]);

  useEffect(() => {
    if (!sales.data || sales.data.date !== date) return;
    const next: Record<string, number> = {};
    for (const entry of sales.data.entries) next[entry.itemId] = entry.quantity;
    setDraft(next);
  }, [sales.data, date]);

  const dirty = useMemo(() => {
    if (!sales.data) return false;
    return sales.data.entries.some((entry) => (draft[entry.itemId] ?? 0) !== entry.quantity);
  }, [sales.data, draft]);

  const summary = useMemo(() => {
    let revenue = 0;
    let cost = 0;
    let itemsSold = 0;
    for (const entry of sales.data?.entries ?? []) {
      const quantity = draft[entry.itemId] ?? 0;
      const prices = unitPrices(entry);
      revenue += quantity * prices.selling;
      cost += quantity * prices.cost;
      itemsSold += quantity;
    }
    return { revenue, cost, profit: revenue - cost, itemsSold };
  }, [sales.data, draft]);

  const save = useMutation({
    mutationFn: (quantities: Record<string, number>) =>
      saveSales(
        date,
        (sales.data?.entries ?? []).map((entry) => ({
          itemId: entry.itemId,
          quantity: quantities[entry.itemId] ?? 0,
        })),
      ),
    onSuccess: async (day) => {
      queryClient.setQueryData(queryKeys.sales(date), day);
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      Toast.show({ type: "success", text1: "Sales saved" });
    },
    onError: (error) => Toast.show({ type: "error", text1: errorMessage(error) }),
  });

  const changeDate = (next: string) => {
    if (next === date) return;
    if (!dirty) {
      setDate(next);
      return;
    }
    Alert.alert("Discard unsaved quantities?", "This day has changes that are not saved yet.", [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => setDate(next) },
    ]);
  };

  const clearDay = () => {
    if (!sales.data) return;
    Alert.alert("Clear this day?", "Saved quantities for this date will be removed.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: () => {
          const zeroed = Object.fromEntries(sales.data.entries.map((entry) => [entry.itemId, 0]));
          setDraft(zeroed);
          save.mutate(zeroed);
        },
      },
    ]);
  };

  const visible = (sales.data?.entries ?? []).filter((entry) => entry.name.toLowerCase().includes(search.trim().toLowerCase()));
  const hasSaved = (sales.data?.entries ?? []).some((entry) => entry.quantity > 0);

  return (
    <View style={styles.screen}>
      <FlatList
        data={sales.isLoading || sales.error ? [] : visible}
        keyExtractor={(item) => item.itemId}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        refreshing={sales.isRefetching}
        onRefresh={() => void sales.refetch()}
        ListHeaderComponent={
          <View style={styles.header}>
            <DateField value={date} onChange={changeDate} maximumDate={new Date()} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search items"
              placeholderTextColor={theme.colors.muted}
              style={styles.search}
            />
          </View>
        }
        ListEmptyComponent={
          sales.isLoading ? (
            <SkeletonList />
          ) : sales.error ? (
            <ErrorState message={errorMessage(sales.error)} onRetry={() => void sales.refetch()} />
          ) : (
            <EmptyState
              icon="cart-outline"
              title="Nothing to record"
              message="Add active items first, or clear the search."
            />
          )
        }
        renderItem={({ item }) => {
          const prices = unitPrices(item);
          const quantity = draft[item.itemId] ?? 0;
          return (
            <View style={styles.row}>
              <View style={styles.info}>
                <Text style={styles.name} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.price}>{formatInr(prices.selling)}</Text>
                {item.hasSavedSale && item.sellingPriceSnapshot !== item.sellingPrice ? (
                  <Text style={styles.snapshot}>Recorded at {formatInr(item.sellingPriceSnapshot ?? prices.selling)}</Text>
                ) : null}
                {!item.isActive ? <Text style={styles.inactive}>Inactive</Text> : null}
              </View>
              <QuantityStepper
                value={quantity}
                onChange={(next) => setDraft((current) => ({ ...current, [item.itemId]: next }))}
              />
            </View>
          );
        }}
      />
      <View style={styles.bar}>
        <View style={styles.metrics}>
          <Metric label="Sales" paise={summary.revenue} />
          <Metric label="Cost" paise={summary.cost} />
          <Metric label="Profit" paise={summary.profit} colored />
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>Items</Text>
            <Text style={styles.metricValue}>{summary.itemsSold}</Text>
          </View>
        </View>
        <View style={styles.actions}>
          <View style={styles.action}>
            <Button label="Clear day" variant="danger" onPress={clearDay} disabled={!hasSaved && !dirty} />
          </View>
          <View style={styles.action}>
            <Button label={dirty ? "Save sales" : "Saved"} onPress={() => save.mutate(draft)} disabled={!dirty} loading={save.isPending} />
          </View>
        </View>
      </View>
    </View>
  );
}

function unitPrices(entry: SaleEntry): { selling: number; cost: number } {
  if (entry.hasSavedSale && entry.sellingPriceSnapshot != null && entry.costPriceSnapshot != null) {
    return { selling: entry.sellingPriceSnapshot, cost: entry.costPriceSnapshot };
  }
  return { selling: entry.sellingPrice, cost: entry.costPrice };
}

function Metric({ label, paise, colored = false }: { label: string; paise: number; colored?: boolean }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <MoneyText paise={paise} colored={colored} style={styles.metricValue} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  list: { padding: 16, gap: 10, paddingBottom: 12 },
  header: { gap: 10, marginBottom: 4 },
  search: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 14,
    fontSize: 16,
    color: theme.colors.text,
  },
  row: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: "700", color: theme.colors.text },
  price: { marginTop: 2, fontSize: 14, color: theme.colors.muted },
  snapshot: { marginTop: 2, fontSize: 12, color: theme.colors.primary },
  inactive: { marginTop: 2, fontSize: 12, color: theme.colors.loss, fontWeight: "700" },
  bar: {
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 10,
  },
  metrics: { flexDirection: "row", gap: 8 },
  metric: { flex: 1 },
  metricLabel: { fontSize: 12, color: theme.colors.muted, fontWeight: "600" },
  metricValue: { fontSize: 13, marginTop: 2 },
  actions: { flexDirection: "row", gap: 10 },
  action: { flex: 1 },
});
