import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useNavigation, type Href } from "expo-router";
import { useLayoutEffect, useMemo, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import Toast from "react-native-toast-message";
import { deleteItem, errorMessage, fetchItems, queryKeys } from "@/src/api";
import { EmptyState, ErrorState, SkeletonList } from "@/src/components/ui";
import { formatInr, formatMargin, profitColor } from "@/src/lib/money";
import { theme } from "@/src/theme";
import type { Item } from "@/src/types";

export default function ItemsScreen() {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const items = useQuery({ queryKey: queryKeys.items, queryFn: fetchItems });

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable accessibilityLabel="Add item" onPress={() => router.push("/item/new" as Href)} style={styles.add}>
          <Ionicons name="add" size={26} color={theme.colors.primary} />
        </Pressable>
      ),
    });
  }, [navigation]);

  const remove = useMutation({
    mutationFn: deleteItem,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.items });
      Toast.show({ type: "success", text1: "Item deleted" });
    },
    onError: (error) => Toast.show({ type: "error", text1: errorMessage(error) }),
  });

  const categories = useMemo(() => {
    const names = new Set<string>();
    for (const item of items.data ?? []) {
      if (item.category) names.add(item.category);
    }
    return ["All", ...Array.from(names).sort()];
  }, [items.data]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (items.data ?? []).filter((item) => {
      const matchesQuery = query.length === 0 || item.name.toLowerCase().includes(query);
      const matchesCategory = category === "All" || item.category === category;
      return matchesQuery && matchesCategory;
    });
  }, [items.data, search, category]);

  const confirmDelete = (item: Item) => {
    Alert.alert("Delete item", `Remove ${item.name}? Past sales stay in your reports.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => remove.mutate(item.id) },
    ]);
  };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={items.isLoading || items.error ? [] : filtered}
      keyExtractor={(item) => item.id}
      refreshing={items.isRefetching}
      onRefresh={() => void items.refetch()}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={styles.header}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search items"
            placeholderTextColor={theme.colors.muted}
            style={styles.search}
          />
          <FlatList
            horizontal
            data={categories}
            keyExtractor={(item) => item}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
            renderItem={({ item }) => (
              <Pressable onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.chipActive]}>
                <Text style={[styles.chipText, category === item && styles.chipTextActive]}>{item}</Text>
              </Pressable>
            )}
          />
        </View>
      }
      ListEmptyComponent={
        items.isLoading ? (
          <SkeletonList />
        ) : items.error ? (
          <ErrorState message={errorMessage(items.error)} onRetry={() => void items.refetch()} />
        ) : (
          <EmptyState
            icon="fast-food-outline"
            title={items.data && items.data.length > 0 ? "No matches" : "No items yet"}
            message={items.data && items.data.length > 0 ? "Try a different search or category." : "Add samosas, tea, and the rest of the menu."}
            actionLabel={items.data && items.data.length > 0 ? undefined : "Add item"}
            onAction={items.data && items.data.length > 0 ? undefined : () => router.push("/item/new" as Href)}
          />
        )
      }
      renderItem={({ item }) => (
        <ReanimatedSwipeable
          overshootRight={false}
          friction={2}
          renderRightActions={() => (
            <Pressable style={styles.deleteAction} onPress={() => confirmDelete(item)}>
              <Ionicons name="trash" size={20} color="#fff" />
              <Text style={styles.deleteLabel}>Delete</Text>
            </Pressable>
          )}
        >
          <Pressable
            onPress={() => router.push(`/item/${item.id}` as Href)}
            onLongPress={() => {
              Alert.alert(item.name, undefined, [
                { text: "Edit", onPress: () => router.push(`/item/${item.id}` as Href) },
                { text: "Delete", style: "destructive", onPress: () => confirmDelete(item) },
                { text: "Cancel", style: "cancel" },
              ]);
            }}
            style={styles.card}
          >
            <View style={styles.cardTop}>
              <Text style={styles.name} numberOfLines={2}>
                {item.name}
              </Text>
              {!item.isActive ? <Text style={styles.badge}>Inactive</Text> : null}
            </View>
            <Text style={styles.meta}>{item.category ?? "Uncategorised"}</Text>
            <Text style={styles.prices}>
              Sell {formatInr(item.sellingPrice)} · Cost {formatInr(item.costPrice)}
            </Text>
            <Text style={[styles.profit, { color: profitColor(item.profitPerUnit) }]}>
              {formatInr(item.profitPerUnit)} profit · {formatMargin(item.marginPercent)} margin
            </Text>
          </Pressable>
        </ReanimatedSwipeable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 16, gap: 12, paddingBottom: 28 },
  header: { gap: 12, marginBottom: 4 },
  search: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    fontSize: 16,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chips: { gap: 8 },
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  chipText: { fontSize: 14, fontWeight: "600", color: theme.colors.text },
  chipTextActive: { color: "#fff" },
  add: { marginRight: 16, minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#0F172A",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  name: { flex: 1, fontSize: 17, fontWeight: "800", color: theme.colors.text },
  badge: {
    backgroundColor: theme.colors.lossSoft,
    color: theme.colors.loss,
    overflow: "hidden",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 12,
    fontWeight: "700",
  },
  meta: { marginTop: 4, color: theme.colors.muted, fontSize: 13 },
  prices: { marginTop: 10, fontSize: 14, color: theme.colors.text },
  profit: { marginTop: 4, fontSize: 14, fontWeight: "700" },
  deleteAction: {
    width: 88,
    marginLeft: 8,
    borderRadius: 16,
    backgroundColor: theme.colors.loss,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  deleteLabel: { color: "#fff", fontWeight: "700", fontSize: 13 },
});
