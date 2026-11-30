import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import Toast from "react-native-toast-message";
import { errorMessage, fetchItems, queryKeys, updateItem } from "@/src/api";
import { itemToForm, ItemForm } from "@/src/components/ItemForm";
import { ErrorState, SkeletonList } from "@/src/components/ui";
import { theme } from "@/src/theme";

export default function EditItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const itemId = typeof id === "string" ? id : "";
  const queryClient = useQueryClient();
  const items = useQuery({ queryKey: queryKeys.items, queryFn: fetchItems });
  const item = items.data?.find((entry) => entry.id === itemId);
  const update = useMutation({
    mutationFn: (input: Parameters<typeof updateItem>[1]) => updateItem(itemId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.items });
      await queryClient.invalidateQueries({ queryKey: ["sales"] });
      Toast.show({ type: "success", text1: "Item updated" });
      router.back();
    },
    onError: (error) => Toast.show({ type: "error", text1: errorMessage(error) }),
  });

  if (items.isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background, padding: 16 }}>
        <SkeletonList />
      </View>
    );
  }

  if (!item) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <ErrorState message={items.error ? errorMessage(items.error) : "This item is no longer available."} onRetry={() => void items.refetch()} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ItemForm key={item.updatedAt} initial={itemToForm(item)} submitLabel="Save changes" loading={update.isPending} onSubmit={(input) => update.mutate(input)} />
    </View>
  );
}
