import { Pencil, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@publikit/ui';
import { ActivityCommentAction } from './activity-comment';
import { useActivityLabels } from './labels-context';

export interface ActivityCommentOwnerActionsProps {
  onEdit: () => void;
  /** Runs after the delete confirmation. */
  onDelete: () => void;
  /** This comment is being deleted. */
  deleting?: boolean;
}

/** Edit and delete (with a confirmation) for the author's own comment, inside `ActivityCommentActions`. */
export function ActivityCommentOwnerActions({ onEdit, onDelete, deleting = false }: ActivityCommentOwnerActionsProps) {
  const labels = useActivityLabels();
  return (
    <>
      <ActivityCommentAction icon={<Pencil aria-hidden />} label={labels.edit} onClick={onEdit} />
      <AlertDialog>
        <AlertDialogTrigger
          render={
            <ActivityCommentAction
              icon={<Trash2 aria-hidden />}
              label={labels.delete}
              disabled={deleting}
              aria-busy={deleting || undefined}
              className="hover:bg-destructive/10 hover:text-destructive"
            />
          }
        />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{labels.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>{labels.deleteDescription}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{labels.cancel}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onDelete}>
              {labels.confirmDelete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
