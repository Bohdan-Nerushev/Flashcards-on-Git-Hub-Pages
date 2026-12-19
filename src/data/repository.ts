import { validateTopicData, validateTopicsRegistry } from '@/data/validators';
import type { TopicData, TopicsRegistry } from '@/types/models';

export type RepositoryErrorCode =
  | 'NOT_FOUND'
  | 'HTTP_ERROR'
  | 'NETWORK_ERROR'
  | 'INVALID_JSON';

/** Typed error thrown when fetching or parsing static JSON data fails. */
export class RepositoryError extends Error {
  readonly code: RepositoryErrorCode;
  readonly status?: number;
  readonly url?: string;

  constructor(
    message: string,
    code: RepositoryErrorCode,
    options?: { status?: number; url?: string; cause?: unknown },
  ) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'RepositoryError';
    this.code = code;
    this.status = options?.status;
    this.url = options?.url;
    Object.setPrototypeOf(this, RepositoryError.prototype);
  }
}

let registryCache: TopicsRegistry | null = null;
const topicCache = new Map<string, TopicData>();

/**
 * Joins a relative path under `data/` with Vite's BASE_URL so requests
 * work identically at `/` and `/<repo>/` subpaths.
 */
export function buildDataUrl(
  relativePath: string,
  baseUrl: string = import.meta.env.BASE_URL,
): string {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const trimmedPath = relativePath.replace(/^\/+/, '');
  const pathUnderData = trimmedPath.startsWith('data/')
    ? trimmedPath.slice('data/'.length)
    : trimmedPath;
  return `${normalizedBase}data/${pathUnderData}`;
}

function resolveTopicRelativePath(fileOrId: string): string {
  const trimmed = fileOrId.trim().replace(/^\/+/, '');
  const withExtension = trimmed.endsWith('.json') ? trimmed : `${trimmed}.json`;
  return withExtension.includes('/') ? withExtension : `topics/${withExtension}`;
}

async function fetchJson(url: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { cache: 'no-cache' });
  } catch (err) {
    throw new RepositoryError(`Network request failed for ${url}`, 'NETWORK_ERROR', {
      url,
      cause: err,
    });
  }

  if (!response.ok) {
    const code: RepositoryErrorCode = response.status === 404 ? 'NOT_FOUND' : 'HTTP_ERROR';
    throw new RepositoryError(
      `HTTP ${response.status} while fetching ${url}`,
      code,
      { status: response.status, url },
    );
  }

  try {
    return await response.json();
  } catch (err) {
    throw new RepositoryError(`Invalid JSON syntax in ${url}`, 'INVALID_JSON', {
      url,
      cause: err,
    });
  }
}

/** Clears all in-memory cached registry and topic data. */
export function clearRepositoryCache(): void {
  registryCache = null;
  topicCache.clear();
}

/**
 * Fetches, validates, and caches the top-level topics registry (`data/topics.json`).
 */
export async function fetchTopicsRegistry(): Promise<TopicsRegistry> {
  if (registryCache !== null) {
    return registryCache;
  }

  const url = buildDataUrl('topics.json');
  const payload = await fetchJson(url);
  const validated = validateTopicsRegistry(payload);
  registryCache = validated;
  return validated;
}

/**
 * Fetches, validates, and caches a single topic deck by relative file path or topic ID.
 */
export async function fetchTopicData(fileOrId: string): Promise<TopicData> {
  const relativePath = resolveTopicRelativePath(fileOrId);
  const cached = topicCache.get(relativePath);
  if (cached !== undefined) {
    return cached;
  }

  const url = buildDataUrl(relativePath);
  const payload = await fetchJson(url);
  const validated = validateTopicData(payload);
  topicCache.set(relativePath, validated);
  return validated;
}
