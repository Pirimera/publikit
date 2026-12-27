import type { LocaleCode } from 'publikit-catalog';
export const scenes = ['filter', 'board', 'locked', 'link', 'draft', 'denied'] as const;
export type Scene = (typeof scenes)[number];
type Copy = {
  title: string;
  local: string;
  run: string;
  reset: string;
  snapshot: string;
  example: string;
  result: string;
  screen: string;
  before: string;
  after: string;
  actions: string;
  none: string;
  refresh: string;
  scenes: string[];
  tasks: string[];
  search: string;
  word: string;
  todo: string;
  done: string;
  board: string;
  pages: string[];
  nav: string;
  name: string;
  private: string;
  count: (n: number) => string;
  empty: string;
  statuses: Record<'denied' | 'applied' | 'unchanged' | 'failed' | 'stale', string>;
};
export const copy: Record<LocaleCode, Copy> = {
  en: {
    title: 'Test an agent',
    local: 'Local demo',
    run: 'Run example',
    reset: 'Reset',
    snapshot: 'Agent view',
    example: 'Example call',
    result: 'Outcome',
    screen: 'Application',
    before: 'Before',
    after: 'After',
    actions: 'Actions',
    none: 'Read only',
    refresh: 'Refresh',
    scenes: ['Filter', 'Move a card', 'Read-only board', 'Navigate', 'Fill a draft', 'Denied action'],
    tasks: ['Review launch copy', 'Check the budget', 'Review translations'],
    search: 'Search tasks',
    word: 'Review',
    todo: 'To do',
    done: 'Done',
    board: 'Task board',
    pages: ['Inbox', 'Tasks'],
    nav: 'Navigation',
    name: 'Display name',
    private: 'Private code',
    count: (n) => n + ' results',
    empty: 'No matching tasks',
    statuses: {
      denied: 'Denied',
      applied: 'Applied',
      unchanged: 'Unchanged',
      failed: 'Could not verify',
      stale: 'Session expired',
    },
  },
  tr: {
    title: 'Ajanı dene',
    local: 'Yerel demo',
    run: 'Örneği çalıştır',
    reset: 'Sıfırla',
    snapshot: 'Ajanın gördükleri',
    example: 'Örnek çağrı',
    result: 'Sonuç',
    screen: 'Uygulama',
    before: 'Önce',
    after: 'Sonra',
    actions: 'İşlemler',
    none: 'Salt okunur',
    refresh: 'Yenile',
    scenes: ['Filtrele', 'Kart taşı', 'Salt okunur pano', 'Gezin', 'Taslak doldur', 'Reddedilen işlem'],
    tasks: ['İçeriği incele', 'Bütçeyi kontrol et', 'İlanı incele'],
    search: 'Görevlerde ara',
    word: 'İncele',
    todo: 'Yapılacak',
    done: 'Tamamlandı',
    board: 'Görev panosu',
    pages: ['Gelen kutusu', 'Görevler'],
    nav: 'Gezinme',
    name: 'Görünen ad',
    private: 'Özel kod',
    count: (n) => n + ' sonuç',
    empty: 'Eşleşen görev yok',
    statuses: {
      denied: 'Reddedildi',
      applied: 'Uygulandı',
      unchanged: 'Değişmedi',
      failed: 'Doğrulanamadı',
      stale: 'Oturum sona erdi',
    },
  },
  ar: {
    title: 'جرّب الوكيل',
    local: 'تجربة محلية',
    run: 'تشغيل المثال',
    reset: 'إعادة ضبط',
    snapshot: 'ما يراه الوكيل',
    example: 'مثال على الطلب',
    result: 'النتيجة',
    screen: 'التطبيق',
    before: 'قبل',
    after: 'بعد',
    actions: 'الإجراءات',
    none: 'للقراءة فقط',
    refresh: 'تحديث',
    scenes: ['تصفية', 'نقل بطاقة', 'لوحة للقراءة فقط', 'تصفّح', 'ملء مسودة', 'إجراء مرفوض'],
    tasks: ['مراجعة المحتوى', 'تدقيق الميزانية', 'مراجعة الترجمة'],
    search: 'البحث في المهام',
    word: 'مراجعة',
    todo: 'للتنفيذ',
    done: 'مكتملة',
    board: 'لوحة المهام',
    pages: ['الوارد', 'المهام'],
    nav: 'التنقل',
    name: 'الاسم المعروض',
    private: 'رمز خاص',
    count: (n) => 'عدد النتائج ' + n.toLocaleString('ar'),
    empty: 'لا توجد مهام مطابقة',
    statuses: {
      denied: 'مرفوض',
      applied: 'تم التطبيق',
      unchanged: 'بلا تغيير',
      failed: 'تعذّر التحقق',
      stale: 'انتهت الجلسة',
    },
  },
};
