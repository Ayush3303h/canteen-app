import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { formatLongDate, parseISODate, todayISO } from "@/src/lib/dates";
import { theme } from "@/src/theme";
import { Button } from "@/src/components/ui";

export function DateField({ value, onChange, maximumDate }: { value: string; onChange: (iso: string) => void; maximumDate?: Date }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(parseISODate(value));

  const apply = (date: Date) => {
    const iso = todayISO(date);
    if (maximumDate && date > maximumDate) {
      onChange(todayISO(maximumDate));
      return;
    }
    onChange(iso);
  };

  const onAndroidChange = (event: DateTimePickerEvent, date?: Date) => {
    setOpen(false);
    if (event.type === "set" && date) apply(date);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choose date"
        onPress={() => {
          setDraft(parseISODate(value));
          setOpen(true);
        }}
        style={styles.button}
      >
        <Ionicons name="calendar-outline" size={20} color={theme.colors.primary} />
        <Text style={styles.label}>{formatLongDate(value)}</Text>
        <Ionicons name="chevron-down" size={18} color={theme.colors.muted} />
      </Pressable>
      {open && Platform.OS === "android" ? (
        <DateTimePicker value={parseISODate(value)} mode="date" maximumDate={maximumDate} onChange={onAndroidChange} />
      ) : null}
      {Platform.OS === "ios" ? (
        <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
          <View style={styles.backdrop}>
            <View style={styles.sheet}>
              <Text style={styles.sheetTitle}>Select date</Text>
              <DateTimePicker
                value={draft}
                mode="date"
                display="spinner"
                maximumDate={maximumDate}
                onChange={(_event, date) => {
                  if (date) setDraft(date);
                }}
              />
              <Button
                label="Done"
                onPress={() => {
                  apply(draft);
                  setOpen(false);
                }}
              />
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  label: { flex: 1, fontSize: 16, fontWeight: "700", color: theme.colors.text },
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15, 23, 42, 0.35)" },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    paddingBottom: 28,
  },
  sheetTitle: { fontSize: 18, fontWeight: "700", textAlign: "center", marginBottom: 8, color: theme.colors.text },
});
