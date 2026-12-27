import type { EditorI18nBridge } from '@publikit/block-editor';
import { usePreviewEnv, type LocaleCode } from '../../kit';

import en from '@publikit/block-editor/i18n/en.json';
import tr from '@publikit/block-editor/i18n/tr.json';
import ar from '@publikit/block-editor/i18n/ar.json';

const RESOURCES: Record<LocaleCode, Record<string, unknown>> = { en, tr, ar };

function lookup(resource: Record<string, unknown> | undefined, key: string): string | undefined {
  let current: unknown = resource;
  for (const part of key.split('.')) {
    if (typeof current !== 'object' || current === null) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : undefined;
}

function translate(locale: LocaleCode, key: string, options?: Record<string, unknown>): string {
  const fallback = typeof options?.defaultValue === 'string' ? options.defaultValue : key;
  const template = lookup(RESOURCES[locale], key) ?? lookup(RESOURCES.en, key) ?? fallback;
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_match, name: string) => String(options?.[name] ?? ''));
}

/*
 * One stable bridge value per locale and direction: the editor lists `t` in
 * effect dependencies, as a react-i18next `t` allows.
 */
const cache = new Map<string, ReturnType<EditorI18nBridge['useTranslation']>>();

function useTranslation() {
  const { locale, dir } = usePreviewEnv();
  const cacheKey = `${locale}:${dir}`;
  let value = cache.get(cacheKey);
  if (!value) {
    value = {
      t: (key: string, options?: Record<string, unknown>) => translate(locale, key, options),
      i18n: { language: locale, dir: () => dir },
    };
    cache.set(cacheKey, value);
  }
  return value;
}

/** `services.i18n` for the stories: follows the toolbar language. */
export const previewI18n: EditorI18nBridge = { useTranslation };
