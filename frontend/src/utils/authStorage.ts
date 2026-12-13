import type { AuthTokens } from "../types/api";

const TOKEN_STORAGE_KEY = "homeser_auth_tokens";

export function getTokens(): AuthTokens {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return { access: null, refresh: null };
    const parsed = JSON.parse(raw) as Partial<AuthTokens>;
    return {
      access: typeof parsed.access === "string" ? parsed.access : null,
      refresh: typeof parsed.refresh === "string" ? parsed.refresh : null,
    };
  } catch {
    return { access: null, refresh: null };
  }
}

export function setTokens(tokens: AuthTokens): void {
  try {
    if (tokens.access || tokens.refresh) {
      localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens));
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function clearTokens(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}
