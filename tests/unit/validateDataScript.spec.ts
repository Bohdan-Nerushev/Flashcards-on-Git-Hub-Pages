import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { validateDataDirectory } from '../../scripts/validate-data.mjs';

const tempDirs: string[] = [];

function createTempDataDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'flashcards-validate-'));
  tempDirs.push(dir);
  mkdirSync(join(dir, 'topics'), { recursive: true });
  return dir;
}

function writeValidFixture(dir: string, overrides?: {
  topicsJson?: unknown;
  topicFileContent?: string;
}): void {
  const defaultTopicsJson = {
    schemaVersion: 1,
    defaultSourceLang: 'de',
    defaultTargetLang: 'uk',
    supportedLanguages: [
      { code: 'de', name: 'German', nativeName: 'Deutsch' },
      { code: 'uk', name: 'Ukrainian', nativeName: 'Українська' },
    ],
    topics: [
      {
        id: 'sample-topic',
        title: { de: 'Beispiel', uk: 'Приклад' },
        wordCount: 1,
        file: 'topics/sample-topic.json',
      },
    ],
  };

  const defaultTopicFile = JSON.stringify({
    schemaVersion: 1,
    id: 'sample-topic',
    words: [
      {
        id: 'word-1',
        translations: {
          de: { text: 'Tisch', article: 'der' },
          uk: { text: 'стіл' },
        },
      },
    ],
  });

  writeFileSync(
    join(dir, 'topics.json'),
    JSON.stringify(overrides?.topicsJson ?? defaultTopicsJson),
    'utf-8',
  );
  writeFileSync(
    join(dir, 'topics/sample-topic.json'),
    overrides?.topicFileContent ?? defaultTopicFile,
    'utf-8',
  );
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('validateDataDirectory', () => {
  it('passes cleanly against the repository public/data directory', () => {
    const repoDataDir = resolve(process.cwd(), 'public/data');
    const result = validateDataDirectory(repoDataDir);

    expect(result.topicCount).toBeGreaterThan(0);
    expect(result.totalWords).toBeGreaterThan(0);
  });

  it('validates a valid topics.json and referenced topic files', () => {
    const dir = createTempDataDir();
    writeValidFixture(dir);

    const result = validateDataDirectory(dir);
    expect(result).toEqual({ topicCount: 1, totalWords: 1 });
  });

  it('fails when a referenced topic file is missing', () => {
    const dir = createTempDataDir();
    writeFileSync(
      join(dir, 'topics.json'),
      JSON.stringify({
        schemaVersion: 1,
        defaultSourceLang: 'de',
        defaultTargetLang: 'uk',
        supportedLanguages: [{ code: 'de', name: 'German', nativeName: 'Deutsch' }],
        topics: [
          {
            id: 'missing-topic',
            title: { de: 'Fehlt' },
            wordCount: 0,
            file: 'topics/does-not-exist.json',
          },
        ],
      }),
      'utf-8',
    );

    expect(() => validateDataDirectory(dir)).toThrow(/does-not-exist\.json/i);
  });

  it('fails when a topic file contains invalid JSON', () => {
    const dir = createTempDataDir();
    writeValidFixture(dir, { topicFileContent: '{ invalid json' });

    expect(() => validateDataDirectory(dir)).toThrow(/invalid json/i);
  });

  it('fails when a topic file is missing required fields', () => {
    const dir = createTempDataDir();
    writeValidFixture(dir, {
      topicFileContent: JSON.stringify({
        schemaVersion: 1,
        id: 'sample-topic',
        words: [{ id: 'word-1', translations: { de: {} } }],
      }),
    });

    expect(() => validateDataDirectory(dir)).toThrow();
  });

  it('fails when topics.json has missing required fields', () => {
    const dir = createTempDataDir();
    writeValidFixture(dir, {
      topicsJson: {
        schemaVersion: 1,
        topics: [],
      },
    });

    expect(() => validateDataDirectory(dir)).toThrow();
  });

  it('fails when wordCount in topics.json mismatches actual words length', () => {
    const dir = createTempDataDir();
    writeValidFixture(dir, {
      topicsJson: {
        schemaVersion: 1,
        defaultSourceLang: 'de',
        defaultTargetLang: 'uk',
        supportedLanguages: [{ code: 'de', name: 'German', nativeName: 'Deutsch' }],
        topics: [
          {
            id: 'sample-topic',
            title: { de: 'Beispiel' },
            wordCount: 5,
            file: 'topics/sample-topic.json',
          },
        ],
      },
    });

    expect(() => validateDataDirectory(dir)).toThrow(/wordCount/i);
  });

  it('fails when a topic uses the reserved id "favorites"', () => {
    const dir = createTempDataDir();
    writeValidFixture(dir, {
      topicsJson: {
        schemaVersion: 1,
        defaultSourceLang: 'de',
        defaultTargetLang: 'uk',
        supportedLanguages: [{ code: 'de', name: 'German', nativeName: 'Deutsch' }],
        topics: [
          {
            id: 'favorites',
            title: { de: 'Favoriten' },
            wordCount: 1,
            file: 'topics/sample-topic.json',
          },
        ],
      },
      topicFileContent: JSON.stringify({
        schemaVersion: 1,
        id: 'favorites',
        words: [
          {
            id: 'word-1',
            translations: { de: { text: 'Tisch', article: 'der' } },
          },
        ],
      }),
    });

    expect(() => validateDataDirectory(dir)).toThrow(/reserved.*favorites|favorites.*reserved/i);
  });

  it('fails when a topic uses case or whitespace variants of the reserved id "favorites"', () => {
    const dir = createTempDataDir();
    writeValidFixture(dir, {
      topicsJson: {
        schemaVersion: 1,
        defaultSourceLang: 'de',
        defaultTargetLang: 'uk',
        supportedLanguages: [{ code: 'de', name: 'German', nativeName: 'Deutsch' }],
        topics: [
          {
            id: ' Favorites ',
            title: { de: 'Favoriten' },
            wordCount: 1,
            file: 'topics/sample-topic.json',
          },
        ],
      },
      topicFileContent: JSON.stringify({
        schemaVersion: 1,
        id: ' Favorites ',
        words: [
          {
            id: 'word-1',
            translations: { de: { text: 'Tisch', article: 'der' } },
          },
        ],
      }),
    });

    expect(() => validateDataDirectory(dir)).toThrow(/reserved.*favorites|favorites.*reserved/i);
  });
});
