'use client';

import { useLocale } from 'next-intl';
import { useCallback } from 'react';
import type { Text } from './api/types';

export const textIn = (text: Text, locale: string): string => (locale === 'ar' ? text.ar : text.en);

/** `const t2 = useText(); t2(row.name)`: a text of the API in the reader's language. */
export function useText(): (text: Text) => string {
  const locale = useLocale();
  return useCallback((text: Text) => textIn(text, locale), [locale]);
}
