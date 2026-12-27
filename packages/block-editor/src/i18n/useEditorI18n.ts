import { useEditorServices } from '../host/BlockEditorRootContext';
import type { EditorI18nApi } from '../types/editor-services';
import { noopEditorI18n } from './noopEditorI18n';

/** Host-injected translations for the block editor composite. */
export function useEditorI18n(): EditorI18nApi {
  const { i18n } = useEditorServices();
  return (i18n ?? noopEditorI18n).useTranslation();
}
