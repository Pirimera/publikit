import { catalogVersion, type ReportData, type ReportLabels, type Scope } from '@publikit/generative';
import type { Layout, Reason } from '@publikit/generative/schema';
import type { LocaleCode } from '../kit';

export const scenarios = ['full', 'slow', 'interrupted', 'source', 'version', 'empty', 'revoked'] as const;
export type Scenario = (typeof scenarios)[number];
type Copy = {
  title: string;
  offline: string;
  request: string;
  data: string;
  scene: string;
  code: string;
  view: string;
  play: string;
  stop: string;
  idle: string;
  done: string;
  loading: string;
  empty: string;
  hidden: string;
  prompts: string[];
  cases: Record<Scenario, string>;
  errors: Record<Reason, string>;
  metrics: string;
  list: string;
  groups: string;
  priorities: string[];
  tasks: string[];
  summary: string;
  count: ReportLabels['count'];
  restricted: string;
};
export const copy: Record<LocaleCode, Copy> = {
  en: {
    title: 'Build a report',
    offline: 'Offline replay',
    request: 'Request',
    data: 'Sample data',
    scene: 'Scenario',
    code: 'Generated layout',
    view: 'Report preview',
    play: 'Replay',
    stop: 'Stop',
    idle: 'Replay to validate your changes.',
    done: 'Verified',
    loading: 'Receiving layout…',
    empty: 'No overdue tasks.',
    hidden: 'No data is visible.',
    prompts: [
      'Show my overdue tasks and the total.',
      'Group overdue tasks by priority.',
      'How many tasks are overdue?',
    ],
    cases: {
      full: 'Complete response',
      slow: 'Slow stream',
      interrupted: 'Connection lost',
      source: 'Unknown source',
      version: 'Version mismatch',
      empty: 'No results',
      revoked: 'Access revoked',
    },
    errors: {
      invalid: 'Invalid layout. Showing the saved summary.',
      source: 'This source is unavailable.',
      version: 'The catalog version changed.',
      limit: 'Response limit exceeded.',
      timeout: 'The response timed out.',
      interrupted: 'The connection closed early.',
      empty: 'No layout received.',
    },
    metrics: 'Overdue tasks',
    list: 'Task list',
    groups: 'By priority',
    priorities: ['High', 'Medium', 'Low'],
    tasks: [
      'Review launch copy',
      'Approve illustrations',
      'Update the brief',
      'Check translations',
      'Schedule interviews',
      'Prepare the newsletter',
      'Verify image credits',
      'Edit the landing page',
      'Send the proposal',
      'Revise the checklist',
    ],
    summary: 'You have 17 overdue tasks.',
    count: (n, total) => n + ' of ' + total,
    restricted: 'Access revoked. Report removed.',
  },
  tr: {
    title: 'Rapor oluştur',
    offline: 'Çevrimdışı oynatma',
    request: 'İstek',
    data: 'Örnek veriler',
    scene: 'Senaryo',
    code: 'Üretilen yapı',
    view: 'Rapor önizlemesi',
    play: 'Yeniden oynat',
    stop: 'Durdur',
    idle: 'Değişiklikleri doğrulamak için yeniden oynatın.',
    done: 'Doğrulandı',
    loading: 'Görünüm alınıyor…',
    empty: 'Geciken görev yok.',
    hidden: 'Veriler gizlendi.',
    prompts: [
      'Geciken görevlerimi ve toplam sayıyı göster.',
      'Geciken görevleri önceliğe göre grupla.',
      'Kaç görev gecikti?',
    ],
    cases: {
      full: 'Tam yanıt',
      slow: 'Yavaş akış',
      interrupted: 'Bağlantı koptu',
      source: 'Bilinmeyen kaynak',
      version: 'Sürüm uyuşmazlığı',
      empty: 'Boş sonuç',
      revoked: 'Erişim kaldırıldı',
    },
    errors: {
      invalid: 'Geçersiz yapı. Kayıtlı özet gösteriliyor.',
      source: 'Bu kaynağa erişilemiyor.',
      version: 'Katalog sürümü değişti.',
      limit: 'Yanıt sınırı aşıldı.',
      timeout: 'Yanıt zaman aşımına uğradı.',
      interrupted: 'Bağlantı erken kesildi.',
      empty: 'Görünüm alınamadı.',
    },
    metrics: 'Geciken görevler',
    list: 'Görev listesi',
    groups: 'Önceliğe göre',
    priorities: ['Yüksek', 'Orta', 'Düşük'],
    tasks: [
      'Tanıtım metnini incele',
      'Çizimleri onayla',
      'Proje özetini güncelle',
      'Çevirileri kontrol et',
      'Görüşmeleri planla',
      'Bülteni hazırla',
      'Görsel kaynaklarını doğrula',
      'Açılış sayfasını düzenle',
      'Teklifi gönder',
      'Kontrol listesini güncelle',
    ],
    summary: 'Geciken 17 göreviniz var.',
    count: (n, total) => total + ' görevden ' + n + ' tanesi',
    restricted: 'Erişim kaldırıldı. Rapor gizlendi.',
  },
  ar: {
    title: 'إنشاء تقرير',
    offline: 'تشغيل دون اتصال',
    request: 'الطلب',
    data: 'بيانات تجريبية',
    scene: 'السيناريو',
    code: 'البنية المولّدة',
    view: 'معاينة التقرير',
    play: 'إعادة التشغيل',
    stop: 'إيقاف',
    idle: 'أعد التشغيل للتحقق من التغييرات.',
    done: 'تم التحقق',
    loading: 'جارٍ استلام العرض…',
    empty: 'لا توجد مهام متأخرة.',
    hidden: 'البيانات مخفية.',
    prompts: ['اعرض مهامي المتأخرة وعددها الإجمالي.', 'صنّف المهام المتأخرة حسب الأولوية.', 'كم عدد المهام المتأخرة؟'],
    cases: {
      full: 'استجابة كاملة',
      slow: 'بث بطيء',
      interrupted: 'انقطع الاتصال',
      source: 'مصدر غير معروف',
      version: 'إصدار مختلف',
      empty: 'لا نتائج',
      revoked: 'تم إلغاء الوصول',
    },
    errors: {
      invalid: 'البنية غير صالحة. يُعرض الملخص المحفوظ.',
      source: 'المصدر غير متاح.',
      version: 'تغير إصدار الكتالوج.',
      limit: 'تجاوزت الاستجابة الحد المسموح.',
      timeout: 'انتهت مهلة الاستجابة.',
      interrupted: 'انقطع الاتصال قبل اكتمال الاستجابة.',
      empty: 'لم يصل أي عرض.',
    },
    metrics: 'المهام المتأخرة',
    list: 'قائمة المهام',
    groups: 'حسب الأولوية',
    priorities: ['عالية', 'متوسطة', 'منخفضة'],
    tasks: [
      'مراجعة نص الإطلاق',
      'اعتماد الرسوم',
      'تحديث الملخص',
      'تدقيق الترجمات',
      'جدولة المقابلات',
      'إعداد النشرة',
      'التحقق من مصادر الصور',
      'تعديل الصفحة الرئيسية',
      'إرسال المقترح',
      'مراجعة قائمة التحقق',
    ],
    summary: 'لديك ١٧ مهمة متأخرة.',
    count: (n, total) => n + ' من ' + total,
    restricted: 'أُلغي الوصول وأُزيل التقرير.',
  },
};

export const scope: Scope = { scopeId: 'sample', requestId: 'example', revision: 'v1', version: catalogVersion };
export function example(locale: LocaleCode, empty = false) {
  const t = copy[locale];
  const total = empty ? 0 : 17;
  const data: ReportData = [
    { type: 'Metric', key: 'overdueCount', description: t.metrics, label: t.metrics, value: total },
    {
      type: 'RecordList',
      key: 'overdueItems',
      description: t.list,
      label: t.list,
      total,
      items: empty ? [] : t.tasks.map((label, i) => ({ id: 'task-' + i, label, detail: t.priorities[i % 3] })),
    },
    {
      type: 'Breakdown',
      key: 'priorityCounts',
      description: t.groups,
      label: t.groups,
      items: empty ? [] : t.priorities.map((label, i) => ({ id: 'p' + i, label, value: [5, 8, 4][i] })),
    },
  ];
  const labels: ReportLabels = { title: t.view, empty: t.empty, loading: t.loading, count: t.count };
  return { data, labels, locale, fallback: empty ? t.empty : t.summary };
}

export function fixture(prompt: number, invalid = false) {
  const sections: Layout['sections'] = [{ type: 'Metric', source: invalid ? 'restrictedCount' : 'overdueCount' }];
  if (prompt === 0) sections.push({ type: 'RecordList', source: 'overdueItems' });
  if (prompt === 1) sections.push({ type: 'Breakdown', source: 'priorityCounts' });
  return JSON.stringify({ type: 'Report', sections } satisfies Layout, null, 2);
}
