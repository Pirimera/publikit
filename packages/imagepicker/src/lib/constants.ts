export const IMAGE_PICKER_CONSTANTS = {
  MAX_FILE_SIZE_BYTES: 5 * 1024 * 1024,
  MAX_FILE_SIZE_MB: 5,
  ACCEPTED_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const,
  CROP_QUALITY: 0.9,
  CROP_OUTPUT_TYPE: 'image/jpeg' as const,
  DEFAULT_ASPECT_RATIO: 1,
} as const;
