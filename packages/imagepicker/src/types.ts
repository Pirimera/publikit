import type { ComponentType, ReactNode, Ref } from 'react';

/** Data returned when an image is selected (preset or custom crop). */
export interface ImagePickerData {
  type: 'preset' | 'custom';
  url: string;
  blob?: Blob;
}

export interface ImagePickerPreset {
  id: string;
  url: string;
  /** Accessible name of this preset; falls back to the view's shared `alt`. */
  label?: string;
}

export type ImagePickerIcon = ComponentType<{ className?: string }>;

export interface ImagePickerLabels {
  changeTitle?: string;
  chooseTitle?: string;
  cropTitle?: string;
  uploadLabel?: string;
  removeLabel?: string;
  presetsTab?: string;
  uploadTab?: string;
  back?: string;
  apply?: string;
  processing?: string;
  uploading?: string;
  cropPreviewAlt?: string;
  chooseFile?: string;
  uploadHint?: string;
  /** Hint under the upload label for drag-and-drop. */
  dropHint?: string;
  /** Accessible name of the preset listbox. */
  presets?: string;
  invalidFileType?: string;
  fileTooLarge?: string;
  cropAreaRequired?: string;
  uploadFailed?: string;
  processFailed?: string;
}

export type ResolvedImagePickerLabels = Required<ImagePickerLabels>;

/** Messages passed to `onError`. */
export type ImagePickerErrorLabels = Pick<
  ResolvedImagePickerLabels,
  'invalidFileType' | 'fileTooLarge' | 'cropAreaRequired' | 'uploadFailed' | 'processFailed'
>;

/** `circle`: round trigger and tiles, circular crop. `rounded`: rounded-square trigger and tiles, rectangular crop. */
export type ImagePickerShape = 'circle' | 'rounded';

export interface ImagePickerConfig {
  shape: ImagePickerShape;
  /** Crop aspect ratio (width / height); omit for a free crop. */
  aspectRatio?: number;
}

export type ImagePickerSize = 'default' | 'large';

export interface ImagePickerFeatures {
  presets?: boolean;
  remove?: boolean;
}

/** Overrides for the crop surface and the preset grid. Other chrome uses each part's `className`. */
export interface ImagePickerClassNames {
  cropArea?: string;
  cropViewport?: string;
  cropImage?: string;
  cropSelection?: string;
  cropHandle?: string;
  presetGrid?: string;
  presetItem?: string;
  presetImage?: string;
  presetFallback?: string;
  presetCheckBadge?: string;
}

export interface ImagePickerSlots {
  camera?: ImagePickerIcon;
  upload?: ImagePickerIcon;
  sparkles?: ImagePickerIcon;
  trash?: ImagePickerIcon;
  crop?: ImagePickerIcon;
  loader?: ImagePickerIcon;
  check?: ImagePickerIcon;
}

/** The picker aborts the signal when the operation is cancelled or the root is disposed. */
export type UploadFn = (blob: Blob, signal: AbortSignal) => Promise<string | null>;
export type NotifyFn = (message: string) => void;

interface ImagePickerBaseProps {
  config: ImagePickerConfig;
  presets?: ImagePickerPreset[];
  initials?: string;
  size?: ImagePickerSize;
  alt?: string;
  labels?: ImagePickerLabels;
  classNames?: ImagePickerClassNames;
  features?: ImagePickerFeatures;
  slots?: ImagePickerSlots;
  disabled?: boolean;
  onError?: NotifyFn;
  /** Controlled dialog open state. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
  className?: string;
}

export interface ImagePickerEditProps extends ImagePickerBaseProps {
  mode?: 'edit';
  value: string | null;
  onChange: (url: string | null) => void;
  onUpload: UploadFn;
}

export interface ImagePickerOnboardingProps extends ImagePickerBaseProps {
  mode: 'onboarding';
  value: ImagePickerData | null;
  onChange: (data: ImagePickerData | null) => void;
  onUpload?: never;
}

export type ImagePickerProps = ImagePickerEditProps | ImagePickerOnboardingProps;

export interface ImagePickerTriggerProps {
  ref?: Ref<HTMLButtonElement>;
  /** Overrides the root's initials. */
  initials?: string;
  size?: ImagePickerSize;
  shape?: ImagePickerShape;
  className?: string;
  disabled?: boolean;
}

export interface ImagePickerContentProps {
  /** Dialog title; defaults to change/choose from labels. */
  title?: string;
  className?: string;
}

export interface ImagePickerCropProps {
  className?: string;
}

export interface ImagePickerPresetsProps {
  className?: string;
}

export interface ImagePickerUploadProps {
  className?: string;
}
