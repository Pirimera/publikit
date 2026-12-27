import { createContext, useContext } from 'react';

/** `RuleBuilder`'s `disabled`, read by every control instead of threading it through each editor. */
export const RuleBuilderDisabledContext = createContext(false);

export function useRuleBuilderDisabled(): boolean {
  return useContext(RuleBuilderDisabledContext);
}
