import { createContext, useContext } from 'react';

export type NavigationGuardHandler = (proceed: () => void) => boolean;

export interface NavigationGuardContextValue {
  setNavigationGuard: (handler: NavigationGuardHandler | null) => void;
  attemptNavigation: (proceed: () => void) => boolean;
}

export const NavigationGuardContext = createContext<NavigationGuardContextValue>({
  setNavigationGuard: () => undefined,
  attemptNavigation: (proceed) => {
    proceed();
    return false;
  },
});

export function useNavigationGuard() {
  return useContext(NavigationGuardContext);
}
