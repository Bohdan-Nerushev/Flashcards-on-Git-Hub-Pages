import type {
  LanguageMeta,
  LocalizedTextMap,
  TopicData,
  TopicMeta,
  TopicsRegistry,
  WordEntry,
  WordTranslation,
} from '@/types/models';

const SUPPORTED_SCHEMA_VERSION = 1;
const OPTIONAL_TRANSLATION_FIELDS = ['article', 'plural', 'example', 'notes'] as const;

export type ValidationErrorCode =
  | 'INVALID_PAYLOAD'
  | 'UNSUPPORTED_SCHEMA'
  | 'INVALID_STRUCTURE';

/** Typed error thrown when a JSON payload fails structural validation. */
export class ValidationError extends Error {
  readonly code: ValidationErrorCode;

  constructor(message: string, code: ValidationErrorCode = 'INVALID_STRUCTURE') {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === 'string';
}

function assertHeader(payload: unknown, label: string): Record<string, unknown> {
  if (!isRecord(payload)) {
    throw new ValidationError(`${label} must be a JSON object`, 'INVALID_PAYLOAD');
  }
  if (payload.schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    throw new ValidationError(
      `${label} has unsupported or missing schemaVersion`,
      'UNSUPPORTED_SCHEMA',
    );
  }
  return payload;
}

function parseLocalizedTextMap(value: unknown): LocalizedTextMap | null {
  if (!isRecord(value)) {
    return null;
  }

  const map: LocalizedTextMap = {};
  for (const [lang, text] of Object.entries(value)) {
    if (!isNonEmptyString(lang) || !isNonEmptyString(text)) {
      return null;
    }
    map[lang] = text;
  }

  return Object.keys(map).length > 0 ? map : null;
}

function parseLanguageMeta(value: unknown): LanguageMeta | null {
  if (!isRecord(value)) {
    return null;
  }
  if (
    !isNonEmptyString(value.code) ||
    !isNonEmptyString(value.name) ||
    !isNonEmptyString(value.nativeName)
  ) {
    return null;
  }
  return {
    code: value.code,
    name: value.name,
    nativeName: value.nativeName,
  };
}

function parseTopicMeta(value: unknown): TopicMeta | null {
  if (!isRecord(value)) {
    return null;
  }
  if (
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.file) ||
    !isNonNegativeInteger(value.wordCount)
  ) {
    return null;
  }

  const title = parseLocalizedTextMap(value.title);
  if (!title) {
    return null;
  }

  const meta: TopicMeta = {
    id: value.id,
    title,
    wordCount: value.wordCount,
    file: value.file,
  };

  if (value.description !== undefined) {
    const description = parseLocalizedTextMap(value.description);
    if (!description) {
      return null;
    }
    meta.description = description;
  }

  return meta;
}

function parseWordTranslation(value: unknown): WordTranslation | null {
  if (!isRecord(value) || !isNonEmptyString(value.text)) {
    return null;
  }

  const translation: WordTranslation = { text: value.text };
  for (const field of OPTIONAL_TRANSLATION_FIELDS) {
    const fieldValue = value[field];
    if (!isOptionalString(fieldValue)) {
      return null;
    }
    if (fieldValue !== undefined) {
      translation[field] = fieldValue;
    }
  }

  return translation;
}

function parseWordEntry(value: unknown): WordEntry | null {
  if (!isRecord(value) || !isNonEmptyString(value.id) || !isRecord(value.translations)) {
    return null;
  }

  const translations: Record<string, WordTranslation> = {};
  for (const [lang, rawTranslation] of Object.entries(value.translations)) {
    if (!isNonEmptyString(lang)) {
      continue;
    }
    const parsed = parseWordTranslation(rawTranslation);
    if (parsed) {
      translations[lang] = parsed;
    }
  }

  return Object.keys(translations).length > 0
    ? { id: value.id, translations }
    : null;
}

function parseSupportedLanguages(raw: unknown): LanguageMeta[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new ValidationError('TopicsRegistry requires non-empty supportedLanguages');
  }

  const languages: LanguageMeta[] = [];
  for (const item of raw) {
    const parsed = parseLanguageMeta(item);
    if (!parsed) {
      throw new ValidationError('TopicsRegistry contains malformed LanguageMeta entry');
    }
    languages.push(parsed);
  }
  return languages;
}

function parseTopicsList(raw: unknown): TopicMeta[] {
  if (!Array.isArray(raw)) {
    throw new ValidationError('TopicsRegistry topics must be an array');
  }

  const topics: TopicMeta[] = [];
  for (const item of raw) {
    const parsed = parseTopicMeta(item);
    if (!parsed) {
      throw new ValidationError('TopicsRegistry contains malformed TopicMeta entry');
    }
    topics.push(parsed);
  }
  return topics;
}

/**
 * Validates an unknown JSON payload against the TopicsRegistry contract.
 * Throws ValidationError if the payload or any required entry is malformed.
 */
export function validateTopicsRegistry(payload: unknown): TopicsRegistry {
  const root = assertHeader(payload, 'TopicsRegistry');

  if (!isNonEmptyString(root.defaultSourceLang) || !isNonEmptyString(root.defaultTargetLang)) {
    throw new ValidationError(
      'TopicsRegistry requires defaultSourceLang and defaultTargetLang',
    );
  }

  return {
    schemaVersion: SUPPORTED_SCHEMA_VERSION,
    defaultSourceLang: root.defaultSourceLang,
    defaultTargetLang: root.defaultTargetLang,
    supportedLanguages: parseSupportedLanguages(root.supportedLanguages),
    topics: parseTopicsList(root.topics),
  };
}

/**
 * Validates an unknown JSON payload against the TopicData contract.
 * Malformed individual word entries are skipped with a console.warn.
 */
export function validateTopicData(payload: unknown): TopicData {
  const root = assertHeader(payload, 'TopicData');

  if (!isNonEmptyString(root.id)) {
    throw new ValidationError('TopicData requires a non-empty id');
  }
  if (!Array.isArray(root.words)) {
    throw new ValidationError('TopicData words must be an array');
  }

  const words: WordEntry[] = [];
  for (const [index, rawWord] of root.words.entries()) {
    const parsed = parseWordEntry(rawWord);
    if (!parsed) {
      console.warn(
        `[validateTopicData] Skipping malformed word entry at index ${index} in topic "${root.id}"`,
      );
      continue;
    }
    words.push(parsed);
  }

  return {
    schemaVersion: SUPPORTED_SCHEMA_VERSION,
    id: root.id,
    words,
  };
}
