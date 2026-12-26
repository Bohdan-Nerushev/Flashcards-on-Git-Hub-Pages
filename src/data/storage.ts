export const STORAGE_KEYS = {
  SETTINGS: 'flashcards:v1:settings',
  PROGRESS: 'flashcards:v1:progress',
  FAVORITES: 'flashcards:v1:favorites',
} as const;

/**
 * Type guard checking whether a value is a non-null, non-array plain object.
 */
export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Reads and validates a JSON payload from localStorage, returning fallback on any failure.
 */
export function readStorage<T>(
  key: string,
  fallback: T,
  validator?: (value: unknown) => boolean,
): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null || raw === '') {
      return fallback;
    }

    const parsed: unknown = JSON.parse(raw);
    if (validator && !validator(parsed)) {
      return fallback;
    }

    return parsed as T;
  } catch {
    return fallback;
  }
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
    window.localStorage.setItem(key, serialized);
    return true;
  } catch {
    return false;
  }
}
