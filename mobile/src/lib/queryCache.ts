import { type QueryClient, type QueryKey } from "@tanstack/react-query";
import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function getCacheFile(): File | null {
  if (Platform.OS === "web") return null;
  return new File(Paths.document, "canteen-query-cache.json");
}

type CacheEntry = {
  queryKey: QueryKey;
  data: unknown;
  updatedAt: number;
};

type Snapshot = {
  savedAt: number;
  queries: CacheEntry[];
};

export async function restoreQueryCache(client: QueryClient): Promise<void> {
  try {
    const file = getCacheFile();
    if (!file || !file.exists) return;
    const snapshot = JSON.parse(await file.text()) as Snapshot;
    if (!snapshot || !Array.isArray(snapshot.queries)) return;
    if (Date.now() - snapshot.savedAt > MAX_AGE_MS) return;
    for (const entry of snapshot.queries) {
      if (!Array.isArray(entry.queryKey) || entry.data === undefined) continue;
      client.setQueryData(entry.queryKey, entry.data, { updatedAt: entry.updatedAt });
    }
  } catch {
    // A corrupt cache should not block the first screen.
  }
}

export function persistQueryCache(client: QueryClient): () => void {
  if (Platform.OS === "web") {
    return () => undefined;
  }
  let timer: ReturnType<typeof setTimeout> | undefined;

  const save = () => {
    const file = getCacheFile();
    if (!file) return;
    const queries: CacheEntry[] = [];
    for (const query of client.getQueryCache().getAll()) {
      if (query.state.status !== "success" || query.state.data === undefined) continue;
      queries.push({
        queryKey: query.queryKey,
        data: query.state.data,
        updatedAt: query.state.dataUpdatedAt,
      });
    }
    const snapshot: Snapshot = { savedAt: Date.now(), queries };
    try {
      if (file.exists) file.delete();
      file.create();
      void file.write(JSON.stringify(snapshot));
    } catch {
      // Ignore disk errors. The screen still loads from the network.
    }
  };

  const unsubscribe = client.getQueryCache().subscribe(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(save, 400);
  });

  return () => {
    if (timer) clearTimeout(timer);
    unsubscribe();
  };
}
