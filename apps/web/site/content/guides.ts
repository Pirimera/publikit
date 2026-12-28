import { languages, type Language } from '../routes';

const text = {
  manager: ['Package manager', 'Paket yöneticisi', 'مدير الحزم'],
  installation: [
    'Use Node 24 or newer and the package manager your project already uses. Run the install command once the displayed version is published on npm. If you already have the package locally, skip installation.',
    'Node 24 veya üstünü ve projenizin paket yöneticisini kullanın. Gösterilen sürüm npm’de yayımlandığında kurulum komutunu çalıştırın. Paket yerel olarak kuruluysa bu adımı atlayın.',
    'استخدم إصدار Node 24 أو أحدث ومدير الحزم المعتمد في مشروعك. شغّل أمر التثبيت بعد نشر الإصدار المعروض على npm. تجاوز التثبيت إذا كانت الحزمة متوفرة محليًا.',
  ],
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
  skillTitle: [
    'Set up the project skill',
    'Proje skill’ini kurun',
    'إعداد مهارة المشروع',
  ],
  installSkill: [
    'Run these commands in the package that lists @publikit/cli directly in dependencies or devDependencies. In a monorepo, use the root only if it declares the CLI itself. Otherwise, change to the package that does. Run the skill check command in CI to verify the installed instructions and version.',
    'Komutları @publikit/cli paketini doğrudan dependencies veya devDependencies altında tanımlayan dizinde çalıştırın. Monorepo kökünde bu tanım yoksa ilgili alt pakete geçin. CI’da skill check komutuyla kurulu talimatları ve sürümü doğrulayın.',
    'نفّذ الأوامر في مجلد الحزمة التي تُدرج ‎@publikit/cli‎ مباشرة ضمن dependencies أو devDependencies. في المستودع الموحّد، استخدم المجلد الرئيسي فقط إذا كان يعلن هذه التبعية، وإلا فانتقل إلى الحزمة الفرعية التي تعلنها. شغّل أمر ‎skill check‎ في بيئة التكامل المستمر للتحقق من محتوى المهارة وإصدارها.',
  ],
  updateSkill: [
    'After upgrading the CLI, update the skill. If you edited the installed file, review your changes first. The CLI preserves local edits.',
    'CLI sürümünü yükselttikten sonra skill’i güncelleyin. Kurulu dosyayı düzenlediyseniz önce değişikliklerinizi gözden geçirin. CLI yerel değişikliklerinizi korur.',
    'بعد ترقية الأداة، حدّث المهارة. إذا عدّلت الملف المثبّت، فراجع تغييراتك أولًا. تحتفظ الأداة بالتعديلات المحلية.',
  ],
  inspect: [
    'Use the local CLI to check the installed version. Search by task, inspect the chosen export, then read its recipe and verify it before editing.',
    'Yerel CLI ile kurulu sürümü inceleyin. Göreve göre arayın, seçtiğiniz bileşenin API’sini ve tarifini okuyun, değiştirmeden önce doğrulayın.',
    'استخدم الأداة المحلية لفحص الإصدار المثبّت. ابحث بالمهمة وافحص المكوّن واقرأ وصفته وتحقّق منها قبل التعديل.',
  ],
  grant: [
    'Installing the skill grants no runtime access. With explicit permission from the host, start a session with createPublikitAgent. Register the visible control and share only the required state. Check permissions and arguments before each action, verify the result and dispose the session on exit.',
    'Skill kurulumu uygulamaya erişim izni vermez. Uygulama açıkça izin verdiğinde createPublikitAgent ile oturum başlatın. Görünür bileşeni kaydedin ve yalnızca gerekli durumu paylaşın. Her eylemden önce yetkileri ve argümanları doğrulayın, sonucu kontrol edin ve çıkışta oturumu kapatın.',
    'لا يمنح تثبيت المهارة صلاحية الوصول إلى التطبيق أثناء التشغيل. بعد الحصول على إذن صريح من التطبيق، أنشئ جلسة باستخدام createPublikitAgent. سجّل المكوّن المرئي وشارك الحالة اللازمة فقط. تحقّق من الصلاحيات والوسائط قبل كل إجراء، وراجع النتيجة وأنهِ الجلسة عند الخروج.',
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
