import {
  ActionToolbar,
  type ActionToolbarItem,
} from '@publikit/ui';
import {
  FilePlus,
  Flag,
  CheckCircle2,
  Bookmark,
  ExternalLink,
  Edit,
  Trash2,
} from 'lucide-react';
import { DEFAULT_DETAIL_LABELS, type DetailLabels } from '../labels';

export interface ContentActionsProps {
  onCreate?: () => void;
  onEdit?: () => void;
  onFlag?: () => void;
  onMarkUsed?: () => void;
  onBookmark?: () => void;
  onDelete?: () => void;
  /**
   * The host's own actions (e.g. "create a task from this"), placed after the
   * built-in ones and before delete.
   */
  extraActions?: ActionToolbarItem[];
  externalUrl?: string;
  className?: string;
  labels?: Partial<DetailLabels>;
}

/**
 * The verbs every content item shares (create from it, edit, mark used, flag,
 * save, delete, open the source) as {@link ActionToolbar} items. A verb shows
 * when its handler is set; the host adds its own through `extraActions`.
 */
export function ContentActions({
  onCreate,
  onEdit,
  onFlag,
  onMarkUsed,
  onBookmark,
  onDelete,
  extraActions,
  externalUrl,
  className,
  labels: labelsProp,
}: ContentActionsProps) {
  const labels = labelsProp ? { ...DEFAULT_DETAIL_LABELS, ...labelsProp } : DEFAULT_DETAIL_LABELS;

  const items: ActionToolbarItem[] = [];
  if (onCreate) items.push({ id: 'create', icon: FilePlus, label: labels.create, onClick: onCreate });
  if (onEdit) items.push({ id: 'edit', icon: Edit, label: labels.edit, onClick: onEdit });
  if (onMarkUsed) items.push({ id: 'used', icon: CheckCircle2, label: labels.used, onClick: onMarkUsed });
  if (onFlag) items.push({ id: 'flag', icon: Flag, label: labels.flag, onClick: onFlag });
  if (onBookmark) items.push({ id: 'save', icon: Bookmark, label: labels.save, onClick: onBookmark });
  if (extraActions) items.push(...extraActions);
  if (onDelete) {
    items.push({
      id: 'delete',
      icon: Trash2,
      label: labels.delete,
      onClick: onDelete,
      variant: 'destructive',
    });
  }
  if (externalUrl) {
    items.push({
      id: 'source',
      icon: ExternalLink,
      label: labels.source,
      href: externalUrl,
      target: '_blank',
      rel: 'noopener noreferrer',
    });
  }

  return <ActionToolbar items={items} className={className} />;
}
