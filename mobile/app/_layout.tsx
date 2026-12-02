import "react-native-gesture-handler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { persistQueryCache, restoreQueryCache } from "@/src/lib/queryCache";
import { theme } from "@/src/theme";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 20_000,
            gcTime: 24 * 60 * 60 * 1000,
          },
        },
      }),
  );

  useEffect(() => {
    let unsubscribe: () => void = () => undefined;
    let cancelled = false;
    restoreQueryCache(queryClient)
      .catch(() => undefined)
      .finally(() => {
        if (cancelled) return;
        unsubscribe = persistQueryCache(queryClient);
        setReady(true);
        SplashScreen.hideAsync().catch(() => undefined);
      });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [queryClient]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShadowVisible: false,
              headerStyle: { backgroundColor: theme.colors.background },
              headerTintColor: theme.colors.primary,
              headerTitleStyle: { color: theme.colors.text, fontWeight: "700" },
              contentStyle: { backgroundColor: theme.colors.background },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="item/new" options={{ title: "Add item" }} />
            <Stack.Screen name="item/[id]" options={{ title: "Edit item" }} />
            <Stack.Screen name="reports/[date]" options={{ title: "Daily report" }} />
          </Stack>
          <Toast topOffset={56} />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
