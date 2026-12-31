import { createContext } from 'react';
import type { Group } from './group';

/** The grids around a grid or a source that share items. */
export const GroupContext = createContext<Group | null>(null);
