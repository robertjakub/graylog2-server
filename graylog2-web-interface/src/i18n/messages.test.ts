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
import * as fs from 'fs';
import * as path from 'path';

import messagesByLocale from 'i18n/messages';
import { SUPPORTED_LOCALES } from 'i18n/locales';

const MESSAGES_DIR = path.join(__dirname, 'messages');

describe('message catalogs', () => {
  it('provides a catalog for every supported locale', () => {
    SUPPORTED_LOCALES.forEach((locale) => {
      expect(messagesByLocale[locale]).toBeDefined();
    });
  });

  it('uses the same keys in all catalogs', () => {
    const [referenceLocale, ...otherLocales] = SUPPORTED_LOCALES;
    const referenceKeys = Object.keys(messagesByLocale[referenceLocale]).sort();

    otherLocales.forEach((locale) => {
      expect(Object.keys(messagesByLocale[locale]).sort()).toEqual(referenceKeys);
    });
  });

  it('has no empty or non-string translations', () => {
    SUPPORTED_LOCALES.forEach((locale) => {
      const invalidEntries = Object.entries(messagesByLocale[locale]).filter(
        ([, message]) => typeof message !== 'string' || !message,
      );

      expect(invalidEntries.map(([key]) => key)).toEqual([]);
    });
  });
});

describe('message catalog layout', () => {
  const domainFiles = (locale: string) =>
    fs
      .readdirSync(path.join(MESSAGES_DIR, locale))
      .filter((file) => file.endsWith('.json'))
      .sort();

  it('ships the same set of domain files for every locale', () => {
    const [reference, ...others] = SUPPORTED_LOCALES;
    const referenceFiles = domainFiles(reference);

    expect(referenceFiles.length).toBeGreaterThan(0);

    others.forEach((locale) => {
      expect(domainFiles(locale)).toEqual(referenceFiles);
    });
  });

  it('has no key in more than one domain file within a locale', () => {
    SUPPORTED_LOCALES.forEach((locale) => {
      const seen = new Map<string, string>();
      const duplicates: string[] = [];

      for (const file of domainFiles(locale)) {
        const part = JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, locale, file), 'utf8'));
        for (const key of Object.keys(part)) {
          if (seen.has(key)) {
            duplicates.push(`${key} (${seen.get(key)} + ${file})`);
          } else {
            seen.set(key, file);
          }
        }
      }

      expect(duplicates).toEqual([]);
    });
  });

  it('has no duplicate key within a single domain file', () => {
    // JSON.parse silently keeps the last occurrence of a repeated key, so within-file
    // duplicates are invisible to key-based checks — scan the raw text instead.
    // (Two such duplicates shipped unnoticed: 'Resize {column} column' and
    // 'Archiving is enabled' in streams.)
    const keyLine = /^ {2}((?:[^"\\]|\\.)*)":/gm;

    SUPPORTED_LOCALES.forEach((locale) => {
      const duplicates: string[] = [];

      for (const file of domainFiles(locale)) {
        const raw = fs.readFileSync(path.join(MESSAGES_DIR, locale, file), 'utf8');
        const seen = new Set<string>();

        for (const match of raw.matchAll(keyLine)) {
          const key = JSON.parse(`"${match[1]}"`);

          if (seen.has(key)) {
            duplicates.push(`${key} (${file})`);
          } else {
            seen.add(key);
          }
        }
      }

      expect(duplicates).toEqual([]);
    });
  });

  it('merges every domain key into the combined catalog exactly once', () => {
    SUPPORTED_LOCALES.forEach((locale) => {
      let domainKeyCount = 0;
      for (const file of domainFiles(locale)) {
        domainKeyCount += Object.keys(
          JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, locale, file), 'utf8')),
        ).length;
      }

      expect(Object.keys(messagesByLocale[locale]).length).toBe(domainKeyCount);
    });
  });
});
