const TOKEN_KEY = "gv_session_token";
const REFRESH_KEY = "gv_refresh_token";

export function sessionToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function saveSession(result) {
  if (result && result.token) localStorage.setItem(TOKEN_KEY, result.token);
  if (result && result.refreshToken) localStorage.setItem(REFRESH_KEY, result.refreshToken);
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export async function refreshSessionToken() {
  const refreshToken = localStorage.getItem(REFRESH_KEY);
  if (!refreshToken) return sessionToken();
  try {
    const response = await fetch("/api/auth/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.token) return sessionToken();
    saveSession(result);
    return result.token;
  } catch {
    return sessionToken();
  }
}
