import type { ComponentType } from 'react';

/** Any icon that accepts an optional `className` (Lucide, custom SVG, …). */
export type DynamicBarIcon = ComponentType<{ className?: string }>;
