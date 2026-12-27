import type { ImagePickerLabels, ImagePickerPreset, UploadFn } from '@publikit/imagepicker';
import { placeholderImage, type LocaleCode } from '../../kit';

export const PRESETS: ImagePickerPreset[] = [20, 60, 110, 150, 190, 230, 270, 300, 330, 0, 45, 210].map((hue, index) => ({
  id: `preset-${index + 1}`,
  url: placeholderImage(160, 160, String(index + 1), hue),
}));

export const AVATAR = placeholderImage(200, 200, 'DW', 20);

/** Simulate a cancellable storage response without retaining object URLs. */
function waitForStorage(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, 700);
    signal.addEventListener('abort', abort, { once: true });
  });
}

export const fakeUpload: UploadFn = async (blob, signal) => {
  await waitForStorage(signal);
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    const abort = () => reader.abort();
    signal.addEventListener('abort', abort, { once: true });
    reader.onloadend = () => signal.removeEventListener('abort', abort);
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.onabort = () => reject(signal.reason);
    reader.readAsDataURL(blob);
  });
};

export const failingUpload: UploadFn = async (_blob, signal) => {
  await waitForStorage(signal);
  throw new Error('Storage is not reachable');
};

/** The copy of the picker in the three toolbar languages. */
export const AVATAR_LABELS: Record<LocaleCode, ImagePickerLabels> = {
  en: {
    changeTitle: 'Change photo',
    chooseTitle: 'Choose a photo',
    cropTitle: 'Crop your photo',
    uploadLabel: 'Upload a photo',
    removeLabel: 'Remove photo',
  },
  tr: {
    changeTitle: 'Fotoğrafı değiştir',
    chooseTitle: 'Fotoğraf seç',
    cropTitle: 'Fotoğrafı kırp',
    uploadLabel: 'Fotoğraf yükle',
    removeLabel: 'Fotoğrafı kaldır',
    presetsTab: 'Hazır görseller',
    uploadTab: 'Yükle',
    back: 'Geri',
    apply: 'Uygula',
    processing: 'İşleniyor…',
    uploading: 'Yükleniyor…',
    cropPreviewAlt: 'Kırpma önizlemesi',
    chooseFile: 'Dosya seç',
    dropHint: 'Veya bir görsel bırakın',
    presets: 'Hazır görseller',
    processFailed: 'Görsel işlenemedi',
    uploadFailed: 'Görsel yüklenemedi',
    invalidFileType: 'Bir görsel dosyası seçin',
    fileTooLarge: 'En fazla 5 MB yükleyebilirsiniz',
    uploadHint: 'JPG, PNG, GIF veya WebP. En fazla 5 MB.',
  },
  ar: {
    changeTitle: 'تغيير الصورة',
    chooseTitle: 'اختر صورة',
    cropTitle: 'قص الصورة',
    uploadLabel: 'ارفع صورة',
    removeLabel: 'إزالة الصورة',
    presetsTab: 'صور جاهزة',
    uploadTab: 'رفع',
    back: 'رجوع',
    apply: 'تطبيق',
    processing: 'جارٍ المعالجة…',
    uploading: 'جارٍ الرفع…',
    cropPreviewAlt: 'معاينة القص',
    chooseFile: 'اختر ملفًا',
    dropHint: 'أو أفلت صورة هنا',
    presets: 'صور جاهزة',
    processFailed: 'تعذّرت معالجة الصورة',
    uploadFailed: 'تعذّر رفع الصورة',
    invalidFileType: 'اختر ملف صورة',
    fileTooLarge: 'الحد الأقصى لحجم الملف 5 ميغابايت',
    uploadHint: 'JPG أو PNG أو GIF أو WebP. الحد الأقصى 5 ميغابايت.',
  },
};
