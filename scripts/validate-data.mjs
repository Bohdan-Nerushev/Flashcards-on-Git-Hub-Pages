import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SUPPORTED_SCHEMA_VERSION = 1;
const OPTIONAL_TRANSLATION_FIELDS = ['article', 'plural', 'example', 'notes'];

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isNonNegativeInteger(value) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function readJsonFile(filePath, label) {
  if (!existsSync(filePath)) {
    throw new Error(`Missing ${label} file: ${filePath}`);
  }

  const raw = readFileSync(filePath, 'utf-8');
  try {
    return JSON.parse(raw);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid JSON in ${label} (${filePath}): ${message}`, { cause: error });
  }
}

function assertLocalizedTextMap(value, label) {
  if (!isRecord(value)) {
    throw new Error(`${label} must be an object mapping language codes to non-empty strings`);
  }

  const entries = Object.entries(value);
  if (entries.length === 0) {
    throw new Error(`${label} must contain at least one language entry`);
  }

  for (const [lang, text] of entries) {
    if (!isNonEmptyString(lang) || !isNonEmptyString(text)) {
      throw new Error(`${label} has invalid entry for language "${lang}"`);
    }
  }
}

function validateLanguageMeta(item, index) {
  if (
    !isRecord(item) ||
    !isNonEmptyString(item.code) ||
    !isNonEmptyString(item.name) ||
    !isNonEmptyString(item.nativeName)
  ) {
    throw new Error(`topics.json supportedLanguages[${index}] is missing required fields`);
  }
}

function validateTopicMeta(item, index, dataDir) {
  if (!isRecord(item)) {
    throw new Error(`topics.json topics[${index}] must be an object`);
  }
  if (!isNonEmptyString(item.id)) {
    throw new Error(`topics.json topics[${index}] is missing required field "id"`);
  }
  if (item.id.trim().toLowerCase() === 'favorites') {
    throw new Error(`topics.json topics[${index}] uses reserved id "favorites"`);
  }
  if (!isNonEmptyString(item.file)) {
    throw new Error(`topics.json topics[${index}] ("${item.id}") is missing required field "file"`);
  }
  if (!isNonNegativeInteger(item.wordCount)) {
    throw new Error(`topics.json topics[${index}] ("${item.id}") must have a non-negative integer wordCount`);
  }

  assertLocalizedTextMap(item.title, `topics.json topics[${index}].title`);
  if (item.description !== undefined) {
    assertLocalizedTextMap(item.description, `topics.json topics[${index}].description`);
  }

  const resolvedDataDir = resolve(dataDir);
  const resolvedTopicFile = resolve(resolvedDataDir, item.file);
  if (resolvedTopicFile !== resolvedDataDir && !resolvedTopicFile.startsWith(`${resolvedDataDir}${sep}`)) {
    throw new Error(`Topic "${item.id}" file path escapes data directory: ${item.file}`);
  }
  if (!existsSync(resolvedTopicFile)) {
    throw new Error(`Missing topic file for "${item.id}": ${item.file}`);
  }

  return resolvedTopicFile;
}

function validateTopicsRegistry(registry, dataDir) {
  if (!isRecord(registry)) {
    throw new Error('topics.json must be a JSON object');
  }
  if (registry.schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    throw new Error(`topics.json has unsupported or missing schemaVersion: ${String(registry.schemaVersion)}`);
  }
  if (!isNonEmptyString(registry.defaultSourceLang) || !isNonEmptyString(registry.defaultTargetLang)) {
    throw new Error('topics.json requires non-empty defaultSourceLang and defaultTargetLang');
  }
  if (!Array.isArray(registry.supportedLanguages) || registry.supportedLanguages.length === 0) {
    throw new Error('topics.json requires non-empty supportedLanguages array');
  }
  registry.supportedLanguages.forEach(validateLanguageMeta);

  if (!Array.isArray(registry.topics)) {
    throw new Error('topics.json requires a topics array');
  }

  const seenIds = new Set();
  return registry.topics.map((topicMeta, index) => {
    const filePath = validateTopicMeta(topicMeta, index, dataDir);
    if (seenIds.has(topicMeta.id)) {
      throw new Error(`Duplicate topic id in topics.json: "${topicMeta.id}"`);
    }
    seenIds.add(topicMeta.id);
    return { meta: topicMeta, filePath };
  });
}

function validateWordTranslation(translation, wordId, lang, topicId) {
  if (!isRecord(translation) || !isNonEmptyString(translation.text)) {
    throw new Error(`Topic "${topicId}" word "${wordId}" translation "${lang}" is missing required field "text"`);
  }

  for (const field of OPTIONAL_TRANSLATION_FIELDS) {
    const value = translation[field];
    if (value !== undefined && typeof value !== 'string') {
      throw new Error(`Topic "${topicId}" word "${wordId}" translation "${lang}" field "${field}" must be a string`);
    }
  }
}

function validateWordEntry(word, index, topicId) {
  if (!isRecord(word) || !isNonEmptyString(word.id)) {
    throw new Error(`Topic "${topicId}" words[${index}] is missing required field "id"`);
  }
  if (!isRecord(word.translations)) {
    throw new Error(`Topic "${topicId}" word "${word.id}" is missing required field "translations"`);
  }

  const entries = Object.entries(word.translations);
  if (entries.length === 0) {
    throw new Error(`Topic "${topicId}" word "${word.id}" must have at least one translation`);
  }

  for (const [lang, translation] of entries) {
    if (!isNonEmptyString(lang)) {
      throw new Error(`Topic "${topicId}" word "${word.id}" has an empty language key`);
    }
    validateWordTranslation(translation, word.id, lang, topicId);
  }
}

function validateTopicFile(topicMeta, topicFilePath) {
  const payload = readJsonFile(topicFilePath, `topic "${topicMeta.id}"`);
  if (!isRecord(payload)) {
    throw new Error(`Topic file "${topicMeta.file}" must be a JSON object`);
  }
  if (payload.schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    throw new Error(`Topic "${topicMeta.id}" has unsupported or missing schemaVersion`);
  }
  if (!isNonEmptyString(payload.id) || payload.id !== topicMeta.id) {
    throw new Error(`Topic file "${topicMeta.file}" id "${String(payload.id)}" does not match topics.json id "${topicMeta.id}"`);
  }
  if (!Array.isArray(payload.words)) {
    throw new Error(`Topic "${topicMeta.id}" is missing required array field "words"`);
  }
  if (payload.words.length !== topicMeta.wordCount) {
    throw new Error(
      `wordCount mismatch for topic "${topicMeta.id}": topics.json declares ${topicMeta.wordCount}, but ${topicMeta.file} has ${payload.words.length}`,
    );
  }

  const seenWordIds = new Set();
  payload.words.forEach((word, index) => {
    validateWordEntry(word, index, topicMeta.id);
    if (seenWordIds.has(word.id)) {
      throw new Error(`Duplicate word id "${word.id}" in topic "${topicMeta.id}"`);
    }
    seenWordIds.add(word.id);
  });

  return payload.words.length;
}

/**
 * Validates topics.json and all referenced topic JSON files inside `dataDir`.
 * Throws an Error on any schema, reference, or wordCount integrity failure.
 */
export function validateDataDirectory(dataDir) {
  const resolvedDir = resolve(dataDir);
  const topicsJsonPath = resolve(resolvedDir, 'topics.json');
  const registry = readJsonFile(topicsJsonPath, 'topics.json');
  const topicEntries = validateTopicsRegistry(registry, resolvedDir);

  let totalWords = 0;
  for (const { meta, filePath } of topicEntries) {
    totalWords += validateTopicFile(meta, filePath);
  }

  return {
    topicCount: topicEntries.length,
    totalWords,
  };
}

function isDirectExecution() {
  if (!process.argv[1]) {
    return false;
  }
  return resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isDirectExecution()) {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const defaultDataDir = resolve(scriptDir, '../public/data');
  const targetDir = process.argv[2] ? resolve(process.argv[2]) : defaultDataDir;

  try {
    const { topicCount, totalWords } = validateDataDirectory(targetDir);
    console.log(`Validated ${topicCount} topics and ${totalWords} words in ${targetDir}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Data validation failed: ${message}`);
    process.exit(1);
  }
}
