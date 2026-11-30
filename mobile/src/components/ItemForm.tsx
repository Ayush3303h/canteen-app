import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Field, TextField } from "@/src/components/ui";
import { formatInr, formatMargin, paiseToInput, rupeesInputToPaise } from "@/src/lib/money";
import { theme } from "@/src/theme";
import type { ItemInput } from "@/src/types";

export type ItemFormValues = {
  name: string;
  sellingPrice: string;
  costPrice: string;
  category: string;
  isActive: boolean;
};

type Errors = Partial<Record<"name" | "sellingPrice" | "costPrice" | "category", string>>;

export function emptyItemForm(): ItemFormValues {
  return { name: "", sellingPrice: "", costPrice: "", category: "", isActive: true };
}

export function itemToForm(item: {
  name: string;
  sellingPrice: number;
  costPrice: number;
  category: string | null;
  isActive: boolean;
}): ItemFormValues {
  return {
    name: item.name,
    sellingPrice: paiseToInput(item.sellingPrice),
    costPrice: paiseToInput(item.costPrice),
    category: item.category ?? "",
    isActive: item.isActive,
  };
}

export function ItemForm({
  initial,
  submitLabel,
  loading,
  onSubmit,
}: {
  initial: ItemFormValues;
  submitLabel: string;
  loading: boolean;
  onSubmit: (input: ItemInput) => void;
}) {
  const insets = useSafeAreaInsets();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});

  const selling = rupeesInputToPaise(values.sellingPrice);
  const cost = rupeesInputToPaise(values.costPrice);
  const preview = selling != null && cost != null ? selling - cost : null;

  const submit = () => {
    const next = validate(values);
    setErrors(next);
    if (Object.keys(next).length > 0 || selling == null || cost == null) return;
    onSubmit({
      name: values.name.trim(),
      sellingPrice: selling,
      costPrice: cost,
      category: values.category.trim().length === 0 ? null : values.category.trim(),
      isActive: values.isActive,
    });
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      >
        <Field label="Name" error={errors.name}>
          <TextField
            value={values.name}
            onChangeText={(name) => setValues((current) => ({ ...current, name }))}
            placeholder="Samosa"
            error={Boolean(errors.name)}
          />
        </Field>
        <Field label="Selling price (₹)" error={errors.sellingPrice}>
          <TextField
            value={values.sellingPrice}
            onChangeText={(sellingPrice) => setValues((current) => ({ ...current, sellingPrice }))}
            placeholder="15"
            keyboardType="decimal-pad"
            error={Boolean(errors.sellingPrice)}
          />
        </Field>
        <Field label="Cost price (₹)" error={errors.costPrice}>
          <TextField
            value={values.costPrice}
            onChangeText={(costPrice) => setValues((current) => ({ ...current, costPrice }))}
            placeholder="6"
            keyboardType="decimal-pad"
            error={Boolean(errors.costPrice)}
          />
        </Field>
        <Field label="Category (optional)" error={errors.category}>
          <TextField
            value={values.category}
            onChangeText={(category) => setValues((current) => ({ ...current, category }))}
            placeholder="Snacks"
            error={Boolean(errors.category)}
          />
        </Field>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={styles.switchTitle}>Active</Text>
            <Text style={styles.switchHint}>Inactive items stay in old reports but are hidden from new sales.</Text>
          </View>
          <Switch
            value={values.isActive}
            onValueChange={(isActive) => setValues((current) => ({ ...current, isActive }))}
            trackColor={{ true: theme.colors.primary, false: theme.colors.border }}
          />
        </View>
        {preview != null && selling != null ? (
          <View style={styles.preview}>
            <Text style={styles.previewLabel}>Profit per unit</Text>
            <Text style={[styles.previewValue, { color: preview >= 0 ? theme.colors.profit : theme.colors.loss }]}>
              {formatInr(preview)} · {formatMargin(selling === 0 ? null : Math.round((preview / selling) * 1000) / 10)}
            </Text>
          </View>
        ) : null}
        <Button label={submitLabel} onPress={submit} loading={loading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function validate(values: ItemFormValues): Errors {
  const errors: Errors = {};
  const name = values.name.trim();
  if (name.length === 0) errors.name = "Name is required";
  else if (name.length > 80) errors.name = "Use 80 characters or fewer";
  if (rupeesInputToPaise(values.sellingPrice) == null) errors.sellingPrice = "Enter a price with up to 2 decimals";
  if (rupeesInputToPaise(values.costPrice) == null) errors.costPrice = "Enter a cost with up to 2 decimals";
  if (values.category.trim().length > 40) errors.category = "Use 40 characters or fewer";
  return errors;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 4 },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  switchTitle: { fontSize: 16, fontWeight: "700", color: theme.colors.text },
  switchHint: { fontSize: 13, color: theme.colors.muted, marginTop: 2, lineHeight: 18 },
  preview: {
    backgroundColor: theme.colors.primarySoft,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  previewLabel: { fontSize: 13, color: theme.colors.muted, fontWeight: "600" },
  previewValue: { fontSize: 18, fontWeight: "800", marginTop: 4 },
});
