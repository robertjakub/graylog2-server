/*
 * Copyright (C) 2020 Graylog, Inc.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the Server Side Public License, version 1,
 * as published by MongoDB, Inc.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * Server Side Public License for more details.
 *
 * You should have received a copy of the Server Side Public License
 * along with this program. If not, see
 * <http://www.mongodb.com/licensing/server-side-public-license>.
 */
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, detectBrowserLocale, normalizeLocale, resolveLocale } from 'i18n/locales';

describe('normalizeLocale', () => {
  it('matches supported locales', () => {
    expect(normalizeLocale('en-US')).toBe('en-US');
    expect(normalizeLocale('de-DE')).toBe('de-DE');
    expect(normalizeLocale('pl-PL')).toBe('pl-PL');
  });

  it('normalizes underscores, casing and whitespace', () => {
    expect(normalizeLocale('en_US')).toBe('en-US');
    expect(normalizeLocale('DE-de')).toBe('de-DE');
    expect(normalizeLocale(' pl_PL ')).toBe('pl-PL');
  });

  it('falls back to the language subtag', () => {
    expect(normalizeLocale('de-AT')).toBe('de-DE');
    expect(normalizeLocale('pl')).toBe('pl-PL');
    expect(normalizeLocale('fr')).toBe('fr-FR');
    expect(normalizeLocale('fr-CA')).toBe('fr-FR');
    expect(normalizeLocale('FR_fr')).toBe('fr-FR');
  });

  it('returns undefined for unsupported or invalid values', () => {
    expect(normalizeLocale('es-ES')).toBeUndefined();
    expect(normalizeLocale('')).toBeUndefined();
    expect(normalizeLocale('   ')).toBeUndefined();
    expect(normalizeLocale(undefined)).toBeUndefined();
    expect(normalizeLocale(null)).toBeUndefined();
    expect(normalizeLocale(42)).toBeUndefined();
  });
});

describe('detectBrowserLocale', () => {
  const originalLanguages: readonly string[] | undefined = navigator.languages;
  const originalLanguage = navigator.language;

  const setBrowserLanguages = (languages: readonly string[] | undefined, language: string) => {
    Object.defineProperty(window.navigator, 'languages', { value: languages, configurable: true });
    Object.defineProperty(window.navigator, 'language', { value: language, configurable: true });
  };

  afterEach(() => {
    setBrowserLanguages(originalLanguages, originalLanguage);
  });

  it('picks the first supported language from navigator.languages', () => {
    setBrowserLanguages(['es-ES', 'de-DE', 'en-US'], 'es-ES');

    expect(detectBrowserLocale()).toBe('de-DE');
  });

  it('falls back to navigator.language', () => {
    setBrowserLanguages(undefined, 'pl-PL');

    expect(detectBrowserLocale()).toBe('pl-PL');
  });

  it('returns undefined when no browser language is supported', () => {
    setBrowserLanguages(['es-ES', 'ja-JP'], 'es-ES');

    expect(detectBrowserLocale()).toBeUndefined();
  });
});

describe('resolveLocale', () => {
  const originalLanguages: readonly string[] | undefined = navigator.languages;
  const originalLanguage = navigator.language;

  const setBrowserLanguages = (languages: readonly string[] | undefined, language: string) => {
    Object.defineProperty(window.navigator, 'languages', { value: languages, configurable: true });
    Object.defineProperty(window.navigator, 'language', { value: language, configurable: true });
  };

  afterEach(() => {
    setBrowserLanguages(originalLanguages, originalLanguage);
  });

  it('prefers the stored preference over the browser language', () => {
    setBrowserLanguages(['de-DE'], 'de-DE');

    expect(resolveLocale('pl_PL')).toBe('pl-PL');
    expect(resolveLocale('fr_FR')).toBe('fr-FR');
  });

  it('uses the browser language when there is no valid preference', () => {
    setBrowserLanguages(['de-DE'], 'de-DE');

    expect(resolveLocale(undefined)).toBe('de-DE');
    expect(resolveLocale('es-ES')).toBe('de-DE');
  });

  it(`falls back to ${DEFAULT_LOCALE} when nothing matches`, () => {
    setBrowserLanguages(['es-ES'], 'es-ES');

    expect(resolveLocale(undefined)).toBe(DEFAULT_LOCALE);
    expect(DEFAULT_LOCALE).toBe('en-US');
  });

  it('only resolves supported locales', () => {
    SUPPORTED_LOCALES.forEach((locale) => {
      expect(resolveLocale(locale)).toBe(locale);
    });
  });
});
