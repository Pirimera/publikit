import { languages, type Language } from '../routes';

const text = {
  start: [
    'Choose a component from the menu and open an example that matches your task. For a multi-file example, copy every file into the same folder and check the listed dependencies.',
    'Menüden bir bileşen seçin ve ihtiyacınıza en yakın örneği açın. Birden fazla dosya varsa hepsini aynı klasöre kopyalayın ve listelenen bağımlılıkları kontrol edin.',
    'اختر مكوّنًا من القائمة وافتح مثالًا يناسب مهمتك. إذا تعددت الملفات فانسخها كلها إلى مجلد واحد وراجع التبعيات المذكورة.',
  ],
  theme: [
    'Keep the layer order in one stylesheet. Import each package stylesheet once, then load the optional palette. Override tokens after the palette and toggle the dark class on the document root.',
    'Katman sırasını tek bir stil dosyasında tanımlayın. Her paketin stilini bir kez, isteğe bağlı paleti en son yükleyin. Renkleri paletten sonra değiştirin. Koyu tema için belge köküne dark sınıfını ekleyin.',
    'حدّد ترتيب الطبقات في ملف واحد. استورد أنماط كل حزمة مرة واحدة ثم لوحة الألوان الاختيارية. خصّص الألوان بعد اللوحة وأضف فئة dark إلى جذر المستند للمظهر الداكن.',
  ],
  access: [
    'Set lang and dir on the document so popups inherit them. Supply translated labels through UiLabelsProvider. Try Tab, arrow keys and Escape. Check focus after closing a dialog in both reading directions.',
    'Açılır öğelerin de devralması için belgeye lang ve dir ekleyin. Etiketleri UiLabelsProvider ile çevirin. Tab, yön tuşları ve Escape ile deneyin. İki okuma yönünde de pencere kapandığında odağı kontrol edin.',
    'اضبط lang وdir على المستند كي ترثهما النوافذ. مرّر الترجمات عبر UiLabelsProvider. جرّب Tab والأسهم وEscape وتحقّق من موضع التركيز عند إغلاق الحوار بالاتجاهين.',
  ],
  inspect: [
    'Use the CLI in a project with matching local archives. Ask the Publikit Skill to inspect the installed version. Search by task, inspect the chosen export, then read its recipe and verify it before editing.',
    'CLI’ı eşleşen yerel arşivlerin kurulu olduğu bir projede çalıştırın. Publikit Skill ile kurulu sürümü inceleyin. Göreve göre arayın, seçtiğiniz bileşenin API’sini ve tarifini okuyun, değiştirmeden önce doğrulayın.',
    'استخدم CLI في مشروع ثُبّتت فيه أرشيفات متطابقة. اطلب من Publikit Skill فحص الإصدار المثبّت. ابحث بالمهمة وافحص المكوّن واقرأ وصفته وتحقّق منها قبل التعديل.',
  ],
  grant: [
    'Create a session with createPublikitAgent. Register the visible control, expose only the required state and validate arguments before running an action. Check the resulting state, handle refusals and dispose the session on exit.',
    'createPublikitAgent ile oturum başlatın. Görünür bileşeni kaydedin, yalnızca gerekli durumu paylaşın ve eylem öncesinde argümanları doğrulayın. Sonucu kontrol edin, reddedilen istekleri ele alın ve çıkışta oturumu kapatın.',
    'أنشئ جلسة باستخدام createPublikitAgent. سجّل المكوّن المرئي واكشف الحالة اللازمة فقط وتحقّق من الوسائط قبل التنفيذ. راجع النتيجة وعالج الرفض وأنهِ الجلسة عند الخروج.',
  ],
  schema: [
    'Define the allowed sections and source identifiers before requesting a layout. Keep records and totals in the application. Validate the schema version and each reference before passing a layout to ReportView.',
    'Düzen istemeden önce izin verilen bölümleri ve veri kaynağı kimliklerini tanımlayın. Kayıtları ve toplamları uygulamada tutun. Düzeni ReportView bileşenine vermeden önce şema sürümünü ve her referansı doğrulayın.',
    'حدّد الأقسام ومصادر البيانات المسموحة قبل طلب التخطيط. احتفظ بالسجلات والمجاميع في التطبيق. تحقّق من إصدار المخطط وكل مرجع قبل عرض التخطيط عبر ReportView.',
  ],
  stream: [
    'Only display validated sections while streaming. Cancel an outdated request. Keep a useful summary if a response is malformed or interrupted. Remove data when access is revoked. Try the invalid-source and connection-loss cases in the generator.',
    'Akış sırasında yalnızca doğrulanan bölümleri gösterin. Güncelliğini yitiren isteği iptal edin. Yanıt bozuksa veya kesilirse özet görünümünü koruyun. Yetki kaldırıldığında veriyi gizleyin. Oluşturucuda geçersiz kaynak ve bağlantı kaybı durumlarını deneyin.',
    'اعرض الأقسام المتحقّق منها فقط أثناء التدفق وألغِ الطلب القديم. احتفظ بملخص مفيد عند الخطأ أو الانقطاع وأخفِ البيانات عند سحب الصلاحية. جرّب المصدر غير الصالح وانقطاع الاتصال في المنشئ.',
  ],
} satisfies Record<string, [string, string, string]>;

export const guide = (lang: Language, key: keyof typeof text) => text[key][languages.indexOf(lang)];
