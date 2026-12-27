import type { EditorI18nApi, EditorI18nBridge, EditorTranslate } from '../types/editor-services';
import en from './en.json' with { type: 'json' };

function lookup(key: string): unknown {
  let node: unknown = en;
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object') return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return node;
}

/** English catalog lookup with `{{name}}` interpolation and `_one` / `_other` plurals. */
const translateEnglish: EditorTranslate = (key, options) => {
  const count = options?.count;
  const plural =
    typeof count === 'number' ? lookup(`${key}_${count === 1 ? 'one' : 'other'}`) : undefined;
  const found = plural ?? lookup(key);
  const fallback = options?.defaultValue;
  const template =
    typeof found === 'string' ? found : typeof fallback === 'string' ? fallback : key;
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name: string) =>
    options && name in options ? String(options[name]) : match,
  );
};

const englishApi: EditorI18nApi = {
  t: translateEnglish,
  i18n: {
    language: 'en',
    dir: () => 'ltr',
  },
};

/**
 * Fallback when the host omits `services.i18n`: the package's English catalog
 * (`i18n/en.json`). Returns a stable `t`.
 */
export const noopEditorI18n: EditorI18nBridge = {
  useTranslation: () => englishApi,
};
