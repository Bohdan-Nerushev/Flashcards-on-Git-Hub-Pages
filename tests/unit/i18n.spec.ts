import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import {
  MESSAGES,
  resolveLocalizedText,
  useI18n,
  type MessageKey,
} from '@/i18n/messages';

describe('i18n messages and useI18n', () => {
  it('resolves UI strings for uk, en, and de with parameter interpolation', () => {
    const uk = useI18n('uk');
    const en = useI18n('en');
    const de = useI18n('de');

    expect(uk.t('app.title')).toBe(MESSAGES.uk['app.title']);
    expect(en.t('app.title')).toBe(MESSAGES.en['app.title']);
    expect(de.t('app.title')).toBe(MESSAGES.de['app.title']);

    expect(uk.t('topics.cardCount', { count: 12 })).toContain('12');
    expect(en.t('topics.cardCount', { count: 12 })).toBe('12 cards');
    expect(de.t('topics.cardCount', { count: 12 })).toBe('12 Karten');

    expect(en.t('topics.resumeBadge', { current: 3, total: 10 })).toBe('Card 3 of 10');
    expect(de.t('study.progress', { current: 4, total: 20 })).toBe('4 / 20');
  });

  it('reacts to reactive uiLang refs or getters', () => {
    const lang = ref<'uk' | 'en' | 'de'>('uk');
    const { t, locale } = useI18n(lang);

    expect(locale.value).toBe('uk');
    expect(t('study.flip')).toBe(MESSAGES.uk['study.flip']);

    lang.value = 'de';
    expect(locale.value).toBe('de');
    expect(t('study.flip')).toBe(MESSAGES.de['study.flip']);
  });

  it('falls back to en when UI locale or key is unexpectedly missing', () => {
    const unsupported = useI18n('fr');
    expect(unsupported.locale.value).toBe('en');
    expect(unsupported.t('study.next')).toBe(MESSAGES.en['study.next']);

    const ukWithMissingKey = useI18n('uk');
    const unknownKey = 'nonexistent.key' as MessageKey;
    expect(ukWithMissingKey.t(unknownKey)).toBe('nonexistent.key');
  });

  it('defaults to en when useI18n is called without arguments', () => {
    const { locale, t } = useI18n();
    expect(locale.value).toBe('en');
    expect(t('study.flipHint')).toBe('Tap to flip · Swipe ←/→');
  });

  it('has identical keys across uk, en, and de dictionaries', () => {
    const enKeys = Object.keys(MESSAGES.en).sort();
    const ukKeys = Object.keys(MESSAGES.uk).sort();
    const deKeys = Object.keys(MESSAGES.de).sort();

    expect(ukKeys).toEqual(enKeys);
    expect(deKeys).toEqual(enKeys);
  });
});

describe('resolveLocalizedText', () => {
  it('follows exact fallback order: uiLang -> defaultLang -> en -> first available key -> fallbackId', () => {
    const fullMap = {
      uk: 'Повсякденні предмети',
      de: 'Alltagsgegenstände',
      en: 'Everyday Objects',
    };
    expect(resolveLocalizedText(fullMap, 'uk', 'de', 'everyday-objects')).toBe(
      'Повсякденні предмети',
    );

    const missingUiLang = {
      de: 'Alltagsgegenstände',
      en: 'Everyday Objects',
    };
    expect(resolveLocalizedText(missingUiLang, 'uk', 'de', 'everyday-objects')).toBe(
      'Alltagsgegenstände',
    );

    const missingUiAndDefault = {
      en: 'Everyday Objects',
      fr: 'Objets du quotidien',
    };
    expect(resolveLocalizedText(missingUiAndDefault, 'uk', 'de', 'everyday-objects')).toBe(
      'Everyday Objects',
    );

    const onlyOtherLang = {
      es: 'Objetos cotidianos',
      fr: 'Objets du quotidien',
    };
    expect(resolveLocalizedText(onlyOtherLang, 'uk', 'de', 'everyday-objects')).toBe(
      'Objetos cotidianos',
    );

    expect(resolveLocalizedText({}, 'uk', 'de', 'everyday-objects')).toBe('everyday-objects');
    expect(resolveLocalizedText(undefined, 'uk', 'de', 'everyday-objects')).toBe('everyday-objects');
  });

  it('skips empty or whitespace-only translations during fallback', () => {
    const mapWithBlanks = {
      uk: '   ',
      de: '',
      en: 'Everyday Objects',
    };
    expect(resolveLocalizedText(mapWithBlanks, 'uk', 'de', 'everyday-objects')).toBe(
      'Everyday Objects',
    );
  });
});
