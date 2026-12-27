import { createContext } from 'react';
import type { ColorPickerLabels } from '../types';
import { DEFAULT_COLOR_PICKER_LABELS } from './labels';

export const ColorPickerLabelsContext = createContext<ColorPickerLabels>(DEFAULT_COLOR_PICKER_LABELS);
