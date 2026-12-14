import { DEFAULT_SETTINGS, SETTINGS_KEY, type Settings } from "../types";

export type { Settings } from "../types";

export async function getSettings(): Promise<Settings> {
  const stored = await chrome.storage.local.get(SETTINGS_KEY);
  const raw = stored[SETTINGS_KEY] as Partial<Settings> | undefined;
  return { ...DEFAULT_SETTINGS, ...(raw ?? {}) };
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const current = await getSettings();
  const next = { ...current, ...patch };
  await chrome.storage.local.set({ [SETTINGS_KEY]: next });
  return next;
}

export async function getAuthToken(): Promise<string | null> {
  const stored = await chrome.storage.local.get("forkai_auth");
  const token = stored["forkai_auth"] as { token?: string } | undefined;
  return token?.token ?? null;
}

export async function setAuthToken(token: string | null, email = ""): Promise<void> {
  if (token) {
    await chrome.storage.local.set({ forkai_auth: { token, email } });
  } else {
    await chrome.storage.local.remove("forkai_auth");
  }
}

/** Hostnames where the extension must stay completely inactive. */
export function isExcluded(hostname: string, exclusions: string[]): boolean {
  const host = hostname.toLowerCase();
  return exclusions.some((e) => {
    const ex = e.trim().toLowerCase().replace(/^\*\./, "");
    if (!ex) return false;
    return host === ex || host.endsWith("." + ex);
  });
}
