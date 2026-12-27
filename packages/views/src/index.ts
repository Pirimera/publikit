/**
 * @publikit/views — layouts over `{ id }` items: card, list, table, board,
 * inbox, activity and calendar. Copy and dates
 * are props. Content cards and players
 * are `@publikit/media`.
 *
 * @packageDocumentation
 */

export { CardView } from './components/views/CardView';
export { DEFAULT_CARD_LABELS } from './components/views/cardLabels';
export type { CardViewLabels } from './components/views/cardLabels';
export type { CardViewProps } from './components/views/CardView';
export { ListView } from './components/views/ListView';
export { DEFAULT_LIST_LABELS } from './components/views/listLabels';
export type { ListViewLabels } from './components/views/listLabels';
export type { ListViewProps } from './components/views/ListView';
export { ActivityView } from './components/views/ActivityView';
export { DEFAULT_ACTIVITY_LABELS } from './components/views/activityLabels';
export type { ActivityViewLabels } from './components/views/activityLabels';
export type { ActivityViewProps } from './components/views/ActivityView';
export { CalendarView } from './components/views/CalendarView';
export { DEFAULT_CALENDAR_LABELS } from './components/views/calendarLabels';
export type { CalendarViewLabels } from './components/views/calendarLabels';
export type { CalendarViewProps } from './components/views/CalendarView';
export { TableView } from './components/views/TableView';
export { DEFAULT_TABLE_LABELS } from './components/views/tableLabels';
export type { TableViewLabels } from './components/views/tableLabels';
export type { TableViewProps, TableViewColumn, TableSortState } from './components/views/TableView';
export { KanbanBoardView } from './components/views/KanbanBoardView';
export { DEFAULT_KANBAN_LABELS } from './components/views/kanbanLabels';
export type { KanbanBoardLabels } from './components/views/kanbanLabels';
export type { KanbanBoardViewProps, KanbanColumn, KanbanItem } from './components/views/KanbanBoardView';

export { InboxList, InboxView } from './components/views/InboxView';
export { DEFAULT_INBOX_LABELS } from './components/views/inboxLabels';
export type { InboxViewLabels } from './components/views/inboxLabels';
export type { InboxListProps, InboxViewProps } from './components/views/InboxView';
export { findViewItemControl } from './components/views/viewItemControl';

export type { BaseViewProps, InfiniteScrollConfig, ViewItemState, ViewSelectionProps } from './components/views/viewProps';
export { ViewSelectionBar, type ViewSelectionBarProps } from './components/views/ViewSelection';
export type { ViewState, ViewDensity } from './components/views/viewState';
export { EMPTY_VIEW_STATE } from './components/views/viewState';
export { dateGroupId, groupByKey } from './utils/group-items';
export type { ItemGroup, FlatGroupRow } from './utils/group-items';
export type { CalendarLayout } from './components/views/CalendarView';
