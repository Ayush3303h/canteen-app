const API_URL =
  process.env.EXPO_PUBLIC_API_URL?.trim() ||
  "https://canteen-app-4box.onrender.com";

export const apiBaseUrl = API_URL.replace(/\/$/, "");
