import { useCallback, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  FileText,
  FolderOpen,
  Home,
  Inbox,
  ListChecks,
  MessageSquare,
  Settings,
  Users,
} from 'lucide-react';
import type {
  NavigationItem,
  NavigationRailConfig,
  NavigationRailLabels,
} from '@publikit/navigationrail';
import type { LocaleCode } from '../../kit';

export const ITEMS: NavigationItem[] = [
  { id: 'home', name: 'Home', href: '/', icon: Home, pinned: true },
  { id: 'inbox', name: 'Inbox', href: '/inbox', icon: Inbox, badge: 12, pinned: true },
  { id: 'tasks', name: 'Tasks', href: '/tasks', icon: ListChecks, badge: 3, pinned: true },
  { id: 'calendar', name: 'Calendar', href: '/calendar', icon: CalendarDays },
  { id: 'chat', name: 'Chat', href: '/chat', icon: MessageSquare, badge: 128 },
  { id: 'docs', name: 'Documents', href: '/docs', icon: FileText },
  { id: 'files', name: 'Files', href: '/files', icon: FolderOpen },
  { id: 'people', name: 'People and teams', href: '/people', icon: Users },
  { id: 'reports', name: 'Reports', href: '/reports', icon: BarChart3, visible: false },
  { id: 'settings', name: 'Settings', href: '/settings', icon: Settings },
];

export const RAIL_LABELS: Record<LocaleCode, NavigationRailLabels> = {
  en: {
    root: 'Navigation rail',
    navigation: 'Primary navigation',
    scrollUp: 'Scroll up',
    scrollDown: 'Scroll down',
    more: 'More apps',
    customization: { title: 'Customize navigation', description: 'Drag to reorder. Pin or hide apps.', reset: 'Reset' },
  },
  tr: {
    root: 'Gezinme çubuğu',
    navigation: 'Ana gezinme',
    scrollUp: 'Yukarı kaydır',
    scrollDown: 'Aşağı kaydır',
    more: 'Diğer uygulamalar',
    customization: {
      title: 'Gezinmeyi özelleştir',
      description: 'Sıralamak için sürükleyin. Sabitleyin veya gizleyin.',
      reset: 'Sıfırla',
      reorder: name => `${name} öğesini sırala`,
      pin: name => `${name} öğesini sabitle`,
      show: name => `${name} öğesini göster`,
      dragInstructions: 'Boşluk veya Enter ile tutun. Ok tuşlarıyla taşıyın. Boşluk veya Enter ile bırakın. Escape ile iptal edin.',
      dragStart: name => `${name} tutuldu.`,
      dragOver: (name, over) => `${name}, ${over} üzerinde.`,
      dragEnd: (name, over) => `${name}, ${over} üzerine bırakıldı.`,
      dragCancel: name => `${name} taşıma işlemi iptal edildi.`,
    },
  },
  ar: {
    root: 'شريط التنقل',
    navigation: 'التنقل الرئيسي',
    scrollUp: 'تمرير للأعلى',
    scrollDown: 'تمرير للأسفل',
    more: 'تطبيقات أخرى',
    customization: {
      title: 'تخصيص التنقل',
      description: 'اسحب لإعادة الترتيب. ثبّت التطبيقات أو أخفها.',
      reset: 'إعادة تعيين',
      reorder: name => `إعادة ترتيب ${name}`,
      pin: name => `تثبيت ${name}`,
      show: name => `إظهار ${name}`,
      dragInstructions: 'لالتقاط عنصر، اضغط على مسافة أو Enter. استخدم مفاتيح الأسهم لتحريكه، ثم اضغط على مسافة أو Enter لإفلاته، أو Escape للإلغاء.',
      dragStart: name => `تم التقاط ${name}.`,
      dragOver: (name, over) => `${name} فوق ${over}.`,
      dragEnd: (name, over) => `أُفلت ${name} فوق ${over}.`,
      dragCancel: name => `أُلغي نقل ${name}.`,
    },
  },
};


/** The host side of the rail: keeps order, visibility and pins, as an application would persist them. */
export function useRailConfig(initial: NavigationItem[] = ITEMS): NavigationRailConfig {
  const [items, setItems] = useState(initial);

  const onReorder = useCallback((next: NavigationItem[]) => {
    setItems(next);
    return Promise.resolve();
  }, []);
  const onToggleVisibility = useCallback((id: string) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, visible: item.visible === false } : item)));
    return Promise.resolve();
  }, []);
  const onTogglePinned = useCallback((id: string) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, pinned: !item.pinned } : item)));
    return Promise.resolve();
  }, []);
  const onReset = useCallback(() => {
    setItems(initial);
    return Promise.resolve();
  }, [initial]);

  return useMemo(
    () => ({
      items,
      customization: {
        onReorder,
        onToggleVisibility,
        onTogglePinned,
        onReset,
      },
    }),
    [items, onReorder, onReset, onToggleVisibility, onTogglePinned],
  );
}
