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
/**
 * Catalog quality gates that `messages.test.ts` does not cover.
 *
 * These were previously ad-hoc scripts under /tmp, which meant they were only
 * run when someone remembered to run them. Porting them here puts them in CI:
 * a locale that drifts from en-US, loses a placeholder, or gains an ASCII
 * apostrophe (an ICU escape character) now fails `yarn jest` instead of
 * shipping. See src/i18n/STATUS.md, "How to verify a change".
 */
import * as fs from 'fs';
import * as path from 'path';

import { createIntl, createIntlCache } from 'react-intl';

import messagesByLocale from 'i18n/messages';
import { SUPPORTED_LOCALES } from 'i18n/locales';

const MESSAGES_DIR = path.join(__dirname, 'messages');

/** Locale-tagged domain files, e.g. `fr-FR/common.json`. */
const domainFiles = (locale: string): string[] =>
  fs
    .readdirSync(path.join(MESSAGES_DIR, locale))
    .filter((file) => file.endsWith('.json'))
    .sort();

const readDomain = (locale: string, file: string): Record<string, string> =>
  JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, locale, file), 'utf8'));

/**
 * Values that are code, not prose, and must keep their ASCII apostrophes.
 * Only fr-FR is gated on this (see below); the other locales legitimately use
 * ASCII apostrophes in English-derived contractions and quoted code tokens.
 */
const CODE_KEEP = new Set([
  "subsystem == 'com.apple.securityd'",
  // quoted literal separator tokens in the ','-separated field-list help texts
  "Une liste de champs de messages séparés par des ',' utilisée comme filtre pour la requête de messages environnante.",
  "Une liste de champs de messages séparés par des ',' pour lesquels les fonctionnalités d’analyse comme QuickValues seront désactivées dans l’interface web.",
]);

/**
 * An ASCII apostrophe is an ICU escape character. It only actually breaks a
 * message when it is followed by `{`, `}` or another `'` — that is what turns
 * `'{title}'` into a literal `{title}` that never interpolates (bug class 11).
 * A `'` before an ordinary letter (an English contraction, or the documented
 * Polish vowel-final-stem form `Pipeline’y`) is inert.
 */
const ICU_ESCAPE = /'[{}']/;

const PLACEHOLDER = /\{(\w+)\}/g;

/**
 * Collapses `{name, plural, …}` / `{name, select, …}` blocks to `{name}` so the
 * text inside the branches is not mistaken for a placeholder of its own.
 */
const stripPluralBlocks = (message: string): string => {
  let out = '';
  let i = 0;

  while (i < message.length) {
    if (message[i] !== '{') {
      out += message[i];
      i += 1;
      continue;
    }

    let depth = 0;
    let j = i;

    while (j < message.length) {
      if (message[j] === '{') {
        depth += 1;
      } else if (message[j] === '}') {
        depth -= 1;
        if (depth === 0) {
          break;
        }
      }
      j += 1;
    }

    const block = message.slice(i, j + 1);
    const selector = block.match(/^\{\s*(\w+)\s*,\s*(plural|select|selectordinal)\s*,/);

    out += selector ? `{${selector[1]}}` : block;
    i = j + 1;
  }

  return out;
};

/**
 * The set of placeholder *names* a message interpolates. Deliberately a set:
 * react-intl substitutes the same value for every occurrence, so a translation
 * that mentions `{total}` twice where the source says it three times is fine —
 * what must not happen is a name going missing (or a new one appearing).
 */
const placeholdersOf = (message: string): string[] =>
  [...new Set([...stripPluralBlocks(message).matchAll(PLACEHOLDER)].map((m) => m[1]))].sort();

describe('message catalog quality', () => {
  it('keeps the same key order in every locale as in en-US', () => {
    const reference = domainFiles('en-US').map((file) => Object.keys(readDomain('en-US', file)));
    const referenceOrder = reference.flat();

    SUPPORTED_LOCALES.filter((locale) => locale !== 'en-US').forEach((locale) => {
      const actual = domainFiles(locale)
        .map((file) => Object.keys(readDomain(locale, file)))
        .flat();

      expect({ locale, actual }).toEqual({ locale, actual: referenceOrder });
    });
  });

  it('interpolates exactly the same placeholders as the en-US source', () => {
    const drift: string[] = [];

    SUPPORTED_LOCALES.filter((locale) => locale !== 'en-US').forEach((locale) => {
      domainFiles('en-US').forEach((file) => {
        const source = readDomain('en-US', file);
        const target = readDomain(locale, file);

        Object.entries(source).forEach(([key, value]) => {
          const expected = placeholdersOf(value);
          const actual = placeholdersOf(target[key] ?? '');

          if (expected.join(',') !== actual.join(',')) {
            drift.push(`${locale}/${file} ${key}: en=[${expected}] ${locale}=[${actual}]`);
          }
        });
      });
    });

    expect(drift).toEqual([]);
  });

  it('has balanced braces in every value', () => {
    const unbalanced: string[] = [];

    SUPPORTED_LOCALES.forEach((locale) => {
      domainFiles(locale).forEach((file) => {
        Object.entries(readDomain(locale, file)).forEach(([key, value]) => {
          const open = (value.match(/{/g) ?? []).length;
          const close = (value.match(/}/g) ?? []).length;

          if (open !== close) {
            unbalanced.push(`${locale}/${file} ${key}`);
          }
        });
      });
    });

    expect(unbalanced).toEqual([]);
  });

  it('never escapes a placeholder with an ASCII apostrophe', () => {
    // `'{title}'` renders as a literal {title} because ICU treats the apostrophe
    // as an escape character. This is bug class 11 and it silently broke 39
    // messages before it was fixed; the gate keeps it fixed.
    const offenders: string[] = [];

    SUPPORTED_LOCALES.forEach((locale) => {
      domainFiles(locale).forEach((file) => {
        Object.entries(readDomain(locale, file)).forEach(([key, value]) => {
          if (ICU_ESCAPE.test(value)) {
            offenders.push(`${locale}/${file} ${key}`);
          }
        });
      });
    });

    expect(offenders).toEqual([]);
  });

  it('uses typographic apostrophes in fr-FR', () => {
    // French orthography requires ’ (U+2019), which is also ICU-safe.
    // Other locales are deliberately NOT gated: en-US uses ASCII apostrophes in
    // contractions ("we're", "collector's") and de/pl in quoted code tokens
    // ("'_' '-' '+'"), all of which are correct there.
    const offenders: string[] = [];

    domainFiles('fr-FR').forEach((file) => {
      Object.entries(readDomain('fr-FR', file)).forEach(([key, value]) => {
        if (value.includes("'") && !CODE_KEEP.has(value)) {
          offenders.push(`fr-FR/${file} ${key}`);
        }
      });
    });

    expect(offenders).toEqual([]);
  });
});

describe('message catalog renders', () => {
  // Formats every message through real react-intl in every locale. A message
  // that throws is a malformed ICU expression; a leftover `{name}` means a
  // placeholder had no value. Both were real bugs, found this way.
  const PLURAL_KEYWORDS = new Set(['one', 'other', 'few', 'many', 'zero', 'two']);

  const autoValues = (message: string): Record<string, string | number> => {
    const values: Record<string, string | number> = { count: 3 };

    for (const match of String(message).matchAll(/\{\s*([A-Za-z_][A-Za-z0-9_]*)/g)) {
      const name = match[1];

      if (!PLURAL_KEYWORDS.has(name)) {
        values[name] = /\b(count|total|n|maxLength|failed)\b/.test(name) ? 3 : `X-${name}`;
      }
    }

    return values;
  };

  const cache = createIntlCache();

  SUPPORTED_LOCALES.forEach((locale) => {
    it(`formats every ${locale} message without throwing or leaking a placeholder`, () => {
      const intl = createIntl({ locale, messages: messagesByLocale[locale], onError: () => {} }, cache);
      const threw: string[] = [];
      const leaked: string[] = [];

      Object.entries(messagesByLocale[locale]).forEach(([id, message]) => {
        let rendered: string;

        try {
          rendered = String(intl.formatMessage({ id, defaultMessage: message }, autoValues(message)));
        } catch (error) {
          threw.push(`${id}: ${String((error as Error).message).slice(0, 120)}`);

          return;
        }

        const leftover = rendered.match(/\{[A-Za-z_][A-Za-z0-9_]*\}/g);

        if (leftover) {
          leaked.push(`${id}: ${leftover.slice(0, 3).join(',')}`);
        }
      });

      expect({ locale, threw }).toEqual({ locale, threw: [] });
      expect({ locale, leaked }).toEqual({ locale, leaked: [] });
    });
  });
});

/**
 * Unicode scripts, as ranges. A catalog value may only use characters from the
 * scripts its locale allows plus {@link COMMON_RANGES} (punctuation, digits,
 * symbols, spaces).
 *
 * These are deliberately an allowlist rather than a denylist of "suspicious"
 * scripts. A denylist only catches the scripts somebody already thought about;
 * an allowlist catches the next one.
 */
const SCRIPT_RANGES: Record<string, [number, number]> = {
  Latin: [0x0000, 0x024f],
  LatinExtended: [0x1e00, 0x1eff],
  LatinIPA: [0x0250, 0x02af],
  LatinPhoneticExt: [0x1d00, 0x1d7f],
  LatinSmallForm: [0xa700, 0xa7ff],
};

/** Punctuation, digits, currency, symbols, spaces, combining marks. */
const COMMON_RANGES: [number, number][] = [
  [0x0000, 0x0040],
  [0x005b, 0x0060],
  [0x007b, 0x007f],
  [0x00a0, 0x00bf],
  [0x0300, 0x036f],
  [0x2000, 0x206f],
  [0x2070, 0x209f],
  [0x20a0, 0x20cf],
  [0x2100, 0x214f],
  [0x2190, 0x21ff],
  [0x2300, 0x23ff],
  [0x2500, 0x257f],
  [0x2b00, 0x2aff],
  [0xfe00, 0xfe0f],
  [0xfeff, 0xfeff],
  [0xfff9, 0xfffb],
];

/**
 * Scripts each locale is allowed to use.
 *
 * Every entry in {@link SUPPORTED_LOCALES} must appear here. A locale with no
 * entry is a hard error rather than a silent default: adding a language is a
 * decision about what its catalog may contain, and guessing that would defeat
 * the point of the gate. When a non-Latin language is added, list its scripts
 * here explicitly.
 */
const LOCALE_SCRIPTS: Record<string, string[]> = {
  'en-US': ['Latin', 'LatinExtended', 'LatinIPA', 'LatinPhoneticExt', 'LatinSmallForm'],
  'en-GB': ['Latin', 'LatinExtended', 'LatinIPA', 'LatinPhoneticExt', 'LatinSmallForm'],
  'de-DE': ['Latin', 'LatinExtended', 'LatinIPA', 'LatinPhoneticExt', 'LatinSmallForm'],
  'fr-FR': ['Latin', 'LatinExtended', 'LatinIPA', 'LatinPhoneticExt', 'LatinSmallForm'],
  'pl-PL': ['Latin', 'LatinExtended', 'LatinIPA', 'LatinPhoneticExt', 'LatinSmallForm'],
};

const codePointAllowed = (code: number, allowed: Set<[number, number]>): boolean => {
  for (const range of allowed) {
    if (code >= range[0] && code <= range[1]) {
      return true;
    }
  }

  return false;
};

describe('message catalog script purity', () => {
  it('lists a script set for every supported locale', () => {
    const missing = SUPPORTED_LOCALES.filter((locale) => !(locale in LOCALE_SCRIPTS));
    const unknown = Object.keys(LOCALE_SCRIPTS).filter(
      (locale) => !SUPPORTED_LOCALES.includes(locale as (typeof SUPPORTED_LOCALES)[number]),
    );

    expect(missing).toEqual([]);
    expect(unknown).toEqual([]);
  });

  it('uses no characters from outside the locale\u0027s allowed scripts', () => {
    const unexpected: string[] = [];

    for (const locale of SUPPORTED_LOCALES) {
      const allowedScripts = LOCALE_SCRIPTS[locale];
      expect(allowedScripts).toBeDefined();

      const allowed = new Set<[number, number]>(COMMON_RANGES);
      for (const script of allowedScripts) {
        const range = SCRIPT_RANGES[script];
        expect(range).toBeDefined();
        allowed.add(range);
      }

      for (const file of domainFiles(locale)) {
        const messages = readDomain(locale, file);

        for (const [key, value] of Object.entries(messages)) {
          const flagged: string[] = [];

          for (const char of value) {
            const code = char.codePointAt(0) ?? 0;
            if (!codePointAllowed(code, allowed)) {
              flagged.push(`${char} (U+${code.toString(16).toUpperCase().padStart(4, '0')})`);
            }
          }

          if (flagged.length > 0) {
            unexpected.push(`${locale}/${file} "${key}": ${flagged.slice(0, 4).join(' ')}`);
          }
        }
      }
    }

    // CJK, Cyrillic, Greek and friends arriving here mean a value was pasted
    // from the wrong place, not that the UI needs another script. This gate
    // exists because three de-DE values picked up CJK characters and the other
    // eight gates did not notice.
    expect(unexpected).toEqual([]);
  });
});
