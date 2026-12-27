import { createContext } from 'react';
import { IMAGE_PICKER_CONSTANTS } from './constants';
import type { ImagePickerLabels, ResolvedImagePickerLabels } from '../types';

export const DEFAULT_IMAGE_PICKER_LABELS: ResolvedImagePickerLabels = {
  changeTitle: 'Change image',
  chooseTitle: 'Choose image',
  cropTitle: 'Crop image',
  uploadLabel: 'Upload an image',
  removeLabel: 'Remove image',
  presetsTab: 'Presets',
  uploadTab: 'Upload',
  back: 'Back',
  apply: 'Apply',
  processing: 'Processing…',
  uploading: 'Uploading…',
  cropPreviewAlt: 'Crop preview',
  chooseFile: 'Choose file',
  uploadHint: `JPG, PNG, GIF or WebP. Max ${IMAGE_PICKER_CONSTANTS.MAX_FILE_SIZE_MB} MB.`,
  dropHint: 'Or drop an image here',
  presets: 'Preset images',
  invalidFileType: 'Please select an image file',
  fileTooLarge: `Image must be smaller than ${IMAGE_PICKER_CONSTANTS.MAX_FILE_SIZE_MB} MB`,
  cropAreaRequired: 'Please select an area to crop',
  uploadFailed: 'Failed to upload image',
  processFailed: 'Failed to process image',
};

export const ImagePickerLabelsContext =
  createContext<ResolvedImagePickerLabels>(DEFAULT_IMAGE_PICKER_LABELS);

export function resolveImagePickerLabels(labels?: ImagePickerLabels): ResolvedImagePickerLabels {
  return { ...DEFAULT_IMAGE_PICKER_LABELS, ...labels } as ResolvedImagePickerLabels;
}
