'use client';

import { useI18n } from 'fumadocs-ui/contexts/i18n';

export type UiLocale = 'zh-CN' | 'en';

/** A translatable string: [Simplified Chinese, English]. */
export type Pair = readonly [string, string];

/**
 * Resolve the active documentation locale from the Fumadocs provider.
 * Falls back to the default locale (zh-CN) when the provider has none.
 */
export function useUiLocale(): UiLocale {
  const { locale } = useI18n();
  return locale === 'en' ? 'en' : 'zh-CN';
}

/** Pick the matching entry of a [zh, en] pair. */
export function pick(pair: Pair, locale: UiLocale): string {
  return locale === 'en' ? pair[1] : pair[0];
}

/** Hook form of `pick`, bound to the active locale. */
export function usePick(): (pair: Pair) => string {
  const locale = useUiLocale();
  return (pair: Pair) => pick(pair, locale);
}

/** Convert machine values (option values, protocol ids) independently of locale. */
export function isEnglish(locale: UiLocale): boolean {
  return locale === 'en';
}
