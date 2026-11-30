import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import Toast from "react-native-toast-message";
import { createItem, errorMessage, queryKeys } from "@/src/api";
import { emptyItemForm, ItemForm } from "@/src/components/ItemForm";
import { theme } from "@/src/theme";
import { View } from "react-native";

export default function NewItemScreen() {
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: createItem,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.items });
      Toast.show({ type: "success", text1: "Item added" });
      router.back();
    },
    onError: (error) => Toast.show({ type: "error", text1: errorMessage(error) }),
  });

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ItemForm initial={emptyItemForm()} submitLabel="Save item" loading={create.isPending} onSubmit={(input) => create.mutate(input)} />
    </View>
  );
}
