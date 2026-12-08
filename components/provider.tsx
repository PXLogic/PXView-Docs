'use client';
import SearchDialog from '@/components/search';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { i18nUI } from '@/lib/i18n';

export function Provider({ children, locale, englishPaths }: {
  children: ReactNode; locale: 'zh-CN' | 'en'; englishPaths: string[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  return <RootProvider search={{ SearchDialog }} i18n={{
    ...i18nUI.provider(locale),
    onLocaleChange(next) {
      if (next === locale) return;
      const current = pathname.replace(/^\/en(?=\/|$)/, '') || '/';
      const normalized = current.replace(/\/$/, '') || '/';
      const target = next === 'en' ? (normalized === '/' ? '/en' :
        englishPaths.includes(normalized) ? '/en' + normalized : '/en/docs') : normalized;
      router.push(target);
    },
  }}>{children}</RootProvider>;
}
