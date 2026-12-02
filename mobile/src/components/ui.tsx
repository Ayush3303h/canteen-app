import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { cardShadow, theme } from "@/src/theme";
import { formatInr, profitColor } from "@/src/lib/money";

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function MoneyText({
  paise,
  style,
  colored = false,
}: {
  paise: number;
  style?: StyleProp<TextStyle>;
  colored?: boolean;
}) {
  return <Text style={[styles.money, colored ? { color: profitColor(paise) } : null, style]}>{formatInr(paise)}</Text>;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  icon,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  disabled?: boolean;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === "primary" && styles.primary,
        variant === "secondary" && styles.secondary,
        variant === "danger" && styles.danger,
        variant === "ghost" && styles.ghost,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? "#fff" : theme.colors.primary} />
      ) : (
        <View style={styles.buttonContent}>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={variant === "primary" ? "#fff" : variant === "danger" ? theme.colors.danger : theme.colors.primary}
            />
          ) : null}
          <Text
            style={[
              styles.buttonLabel,
              variant === "primary" && styles.primaryLabel,
              variant === "danger" && styles.dangerLabel,
              variant !== "primary" && variant !== "danger" && styles.secondaryLabel,
            ]}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function TextField({
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  error,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "decimal-pad" | "number-pad";
  error?: boolean;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={theme.colors.muted}
      keyboardType={keyboardType}
      style={[styles.input, error ? styles.inputError : null]}
    />
  );
}

export function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={28} color={theme.colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

export function SkeletonList() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.skeletonWrap}>
      {[0, 1, 2, 3].map((item) => (
        <View key={item} style={styles.skeleton} />
      ))}
      {slow ? (
        <Text style={styles.slow}>
          Still reaching the server. After the app has been closed for a while, the free server can take up to a minute to wake up.
        </Text>
      ) : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.empty}>
      <EmptyState icon="cloud-offline-outline" title="Couldn't load data" message={message} actionLabel="Try again" onAction={onRetry} />
    </View>
  );
}

export function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function StatTile({ label, paise, emphasize = false }: { label: string; paise: number; emphasize?: boolean }) {
  return (
    <View style={[styles.stat, emphasize && styles.statEmphasize]}>
      <Text style={[styles.statLabel, emphasize && styles.statLabelLight]}>{label}</Text>
      <Text style={[styles.statValue, { color: emphasize ? "#fff" : profitColor(paise) }]} numberOfLines={1} adjustsFontSizeToFit>
        {formatInr(paise)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    padding: 16,
    ...cardShadow,
  },
  money: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
  },
  button: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  primary: { backgroundColor: theme.colors.primary },
  secondary: { backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.border },
  danger: { backgroundColor: theme.colors.lossSoft },
  ghost: { backgroundColor: "transparent" },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
  buttonLabel: { fontSize: 16, fontWeight: "700" },
  primaryLabel: { color: "#fff" },
  secondaryLabel: { color: theme.colors.primary },
  dangerLabel: { color: theme.colors.danger },
  field: { marginBottom: 14 },
  fieldLabel: { fontSize: 14, fontWeight: "600", color: theme.colors.text, marginBottom: 6 },
  error: { color: theme.colors.loss, marginTop: 6, fontSize: 13 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    color: theme.colors.text,
    backgroundColor: "#fff",
  },
  inputError: { borderColor: theme.colors.loss },
  empty: { alignItems: "center", paddingVertical: 28, paddingHorizontal: 12, gap: 8 },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: theme.colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: theme.colors.text, textAlign: "center" },
  emptyMessage: { fontSize: 15, color: theme.colors.muted, textAlign: "center", lineHeight: 22 },
  skeletonWrap: { gap: 12 },
  skeleton: { height: 92, borderRadius: 16, backgroundColor: theme.colors.skeleton },
  slow: { color: theme.colors.muted, fontSize: 14, lineHeight: 20 },
  section: { marginBottom: 10, marginTop: 8 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: theme.colors.text },
  sectionSubtitle: { fontSize: 13, color: theme.colors.muted, marginTop: 2 },
  stat: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    minHeight: 84,
    justifyContent: "space-between",
    ...cardShadow,
  },
  statEmphasize: { backgroundColor: theme.colors.primary },
  statLabel: { fontSize: 13, fontWeight: "600", color: theme.colors.muted },
  statLabelLight: { color: "#E0E7FF" },
  statValue: { fontSize: 18, fontWeight: "800", marginTop: 8 },
});
