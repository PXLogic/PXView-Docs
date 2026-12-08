import { source } from '@/lib/source';
import { createFromSource } from 'fumadocs-core/search/server';

export const revalidate = false;

// The default tokenizer is `multilingual`, which indexes Chinese and English in
// one database. Locale filtering is enabled automatically because the loader is
// configured with i18n, so `?locale=en` returns English pages only.
export const { staticGET: GET } = createFromSource(source);
