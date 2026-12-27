import { createContext } from 'react';
import type { LiveActivityStore } from './store';
import type { LiveActivityPeek } from './types';

export interface LiveActivityScope extends LiveActivityStore {
  publishPeek: (peek: LiveActivityPeek) => void;
}

export const LiveActivityContext = createContext<LiveActivityScope | null>(null);
