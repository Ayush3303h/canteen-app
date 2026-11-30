export const theme = {
  colors: {
    background: "#F4F6FB",
    card: "#FFFFFF",
    text: "#0F172A",
    muted: "#64748B",
    border: "#E2E8F0",
    primary: "#4F46E5",
    primaryPressed: "#4338CA",
    primarySoft: "#EEF2FF",
    profit: "#059669",
    profitSoft: "#ECFDF5",
    loss: "#DC2626",
    lossSoft: "#FEF2F2",
    white: "#FFFFFF",
    skeleton: "#E2E8F0",
    danger: "#DC2626",
  },
  radius: {
    md: 12,
    lg: 16,
    pill: 999,
  },
  space: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
  },
} as const;

export const cardShadow = {
  shadowColor: "#0F172A",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.06,
  shadowRadius: 16,
  elevation: 2,
} as const;
