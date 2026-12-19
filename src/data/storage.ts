export const STORAGE_KEYS = {
  SETTINGS: 'flashcards:v1:settings',
  PROGRESS: 'flashcards:v1:progress',
} as const;

type ParseResult = { ok: true; value: unknown } | { ok: false };

/**
 * Safely reads a raw string from localStorage, returning null if unavailable or blocked.
 */
function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Safely writes a raw string to localStorage, returning false on SecurityError or QuotaExceededError.
 */
function safeSetItem(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safely parses a JSON string without throwing on malformed input.
 */
function safeParseJson(raw: string): ParseResult {
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch {
    return { ok: false };
  }
}

/**
 * Reads and validates a JSON payload from localStorage, returning fallback on any failure.
 */
export function readStorage<T>(
  key: string,
  fallback: T,
  validator?: (value: unknown) => boolean,
): T {
  const raw = safeGetItem(key);
  if (raw === null || raw === '') {
    return fallback;
  }

  const parsed = safeParseJson(raw);
  if (!parsed.ok) {
    return fallback;
  }

  if (validator && !validator(parsed.value)) {
    return fallback;
  }

  return parsed.value as T;
}

/**
 * Serializes and writes a JSON payload to localStorage, returning false on failure.
 */
export function writeStorage<T>(key: string, value: T): boolean {
  try {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) {
      return false;
    }
    return safeSetItem(key, serialized);
  } catch {
    return false;
  }
}
