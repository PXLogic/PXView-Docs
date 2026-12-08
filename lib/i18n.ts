import { defineI18n } from 'fumadocs-core/i18n';
import { defineI18nUI } from 'fumadocs-ui/i18n';

export const i18n = defineI18n({
  defaultLanguage: 'zh-CN',
  languages: ['zh-CN', 'en'],
  parser: 'dot',
  hideLocale: 'default-locale',
  fallbackLanguage: null,
});

export const i18nUI = defineI18nUI(i18n, {
  en: { displayName: 'English' },
  'zh-CN': {
    displayName: '简体中文',
    'Choose a language(language switcher)': '选择语言',
    'Language(language switcher)': '语言',
    'Search(search dialog)': '搜索',
    'Search(search trigger)': '搜索',
    'No results found(search dialog)': '没有找到结果',
    'Search failed(search dialog)': '搜索失败',
    'On this page(table of contents)': '本页目录',
    'Table of Contents(inline table of contents)': '目录',
    'Next Page(pagination)': '下一页',
    'Previous Page(pagination)': '上一页',
    'Copy Markdown(page actions)': '复制 Markdown',
    'Copied Markdown(page actions)': '已复制 Markdown',
    'View as Markdown(page actions)': '查看 Markdown',
    'Open in GitHub(page actions)': '在 GitHub 中打开',
    'Open(page actions)': '打开',
    'Theme(site menu)': '主题',
    'Skip to Content(skip link)': '跳转到正文',
  },
});
