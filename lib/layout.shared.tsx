import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { appName, gitConfig } from './shared';

/**
 * Shared layout options. The logo/home link must stay inside the current
 * language, so the locale decides `nav.url`.
 */
export function baseOptions(locale: 'zh-CN' | 'en' = 'zh-CN'): BaseLayoutProps {
  return {
    nav: {
      // JSX supported
      title: appName,
      url: locale === 'en' ? '/en' : '/',
    },
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
  };
}
