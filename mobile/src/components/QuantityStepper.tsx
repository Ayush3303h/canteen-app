import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { theme } from "@/src/theme";

export function QuantityStepper({ value, onChange }: { value: number; onChange: (next: number) => void }) {
  const change = (next: number) => {
    const clamped = Math.max(0, Math.min(100000, next));
    if (clamped === value) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onChange(clamped);
  };

  return (
    <View style={styles.row}>
      <Pressable accessibilityLabel="Decrease quantity" onPress={() => change(value - 1)} style={styles.minus}>
        <Ionicons name="remove" size={22} color={theme.colors.primary} />
      </Pressable>
      <TextInput
        accessibilityLabel="Quantity"
        value={String(value)}
        onChangeText={(text) => {
          const digits = text.replace(/[^0-9]/g, "");
          if (digits.length === 0) {
            onChange(0);
            return;
          }
          onChange(Math.min(100000, Number(digits)));
        }}
        keyboardType="number-pad"
        selectTextOnFocus
        style={styles.input}
      />
      <Pressable accessibilityLabel="Increase quantity" onPress={() => change(value + 1)} style={styles.plus}>
        <Ionicons name="add" size={22} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  minus: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  plus: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    width: 56,
    height: 48,
    borderRadius: 14,
    backgroundColor: theme.colors.primarySoft,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "800",
    color: theme.colors.text,
  },
});
