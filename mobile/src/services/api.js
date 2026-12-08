import * as SecureStore from "expo-secure-store";

const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL || "http://YOUR_COMPUTER_LAN_IP:5000/api"
).replace(/\/$/, "");
let authToken = null;

export async function setAuthToken(token) {
  authToken = token || null;
  if (token) await SecureStore.setItemAsync("carequeue_token", token);
  else await SecureStore.deleteItemAsync("carequeue_token");
}

export async function restoreAuthToken() {
  authToken = await SecureStore.getItemAsync("carequeue_token");
  return authToken;
}

export function getAuthToken() {
  return authToken;
}

export async function api(path, { method = "GET", body, query } = {}) {
  if (/YOUR_COMPUTER_LAN_IP|localhost|127\.0\.0\.1/i.test(API_BASE_URL)) {
    throw new Error(
      "Set EXPO_PUBLIC_API_BASE_URL in mobile/.env to your computer’s LAN address so this device can reach the backend.",
    );
  }
  const url = new URL(`${API_BASE_URL}${path}`);
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "")
      url.searchParams.set(key, String(value));
  });
  let response;
  try {
    response = await fetch(url.toString(), {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error(
      `Cannot reach CareQueue at ${API_BASE_URL}. Check that the phone and computer are on the same Wi-Fi, the address in mobile/.env is current, and the backend is running.`,
    );
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) await setAuthToken(null);
    throw new Error(
      payload.message || "Something went wrong. Please try again.",
    );
  }
  return payload;
}

export const apiBaseUrl = API_BASE_URL;
