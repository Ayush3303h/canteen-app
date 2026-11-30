const API_URL = process.env.EXPO_PUBLIC_API_URL?.trim() || "http://localhost:4000";

export const apiBaseUrl = API_URL.replace(/\/$/, "");
