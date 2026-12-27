import { createContext, useContext, type Dispatch, type SetStateAction } from 'react';
import type { ImageCrop } from '@publikit/ui';
import type {
  ImagePickerClassNames,
  ImagePickerConfig,
  ImagePickerPreset,
  ImagePickerShape,
  ImagePickerSize,
  ImagePickerSlots,
  ResolvedImagePickerLabels,
} from '../types';

export type ImagePickerContextValue = {
  isOnboarding: boolean;
  config: ImagePickerConfig;
  presets: ImagePickerPreset[];
  selectedUrl: string | null;
  initials: string;
  size: ImagePickerSize;
  shape: ImagePickerShape;
  alt: string;
  labels: ResolvedImagePickerLabels;
  classNames: Required<ImagePickerClassNames>;
  slots?: ImagePickerSlots;
  disabled: boolean;
  showPresets: boolean;
  showRemove: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  cropMode: boolean;
  imageSrc: string;
  crop: ImageCrop | undefined;
  setCrop: Dispatch<SetStateAction<ImageCrop | undefined>>;
  error: string | null;
  onImageError: () => void;
  uploading: boolean;
  processing: boolean;
  onSelectFile: (file: File) => void;
  onRejectFiles: (reasons: readonly string[]) => void;
  applyCrop: (image: HTMLImageElement) => Promise<boolean>;
  cancelCrop: () => void;
  selectPreset: (url: string) => Promise<boolean>;
  remove: () => Promise<boolean>;
};

export const ImagePickerContext = createContext<ImagePickerContextValue | null>(null);

export function useImagePickerContext(part: string): ImagePickerContextValue {
  const value = useContext(ImagePickerContext);
  if (!value) {
    throw new Error(`<${part}> must be used inside <ImagePicker>.`);
  }
  return value;
}
