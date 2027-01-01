import { createContext } from 'react';
import type { ISOMonth } from '@ui-sdk/react/calendar';

export interface CalendarNavigation {
  /** The controller of the calendar or date picker around. */
  controller: {
    getMonth: () => ISOMonth;
    setMonth: (month: ISOMonth, options: { reason: 'select-change' }) => boolean;
  };
  min?: string;
  max?: string;
}

/** Lets a select inside a calendar turn its months. */
export const CalendarNavigationContext = createContext<CalendarNavigation | null>(null);