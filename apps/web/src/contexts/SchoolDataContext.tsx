'use client';

import * as React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { getSchoolStore, type SchoolDataState } from '@/stores/useSchoolStore';
import { useStore } from 'zustand';

const SchoolDataContext = React.createContext<ReturnType<typeof getSchoolStore> | null>(null);

export function SchoolDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? '__guest__';
  const store = React.useMemo(() => getSchoolStore(userId), [userId]);

  return (
    <SchoolDataContext.Provider value={store}>
      {children}
    </SchoolDataContext.Provider>
  );
}

/**
 * Hook to access the per-user school data store.
 * Uses zustand useStore() with a selector for optimal reactivity.
 */
export function useSchoolData(): SchoolDataState;
export function useSchoolData<T>(selector: (state: SchoolDataState) => T): T;
export function useSchoolData<T>(selector?: (state: SchoolDataState) => T) {
  const store = React.useContext(SchoolDataContext);
  if (!store) {
    throw new Error('useSchoolData must be used within SchoolDataProvider');
  }
  return useStore(store, selector ?? ((s) => s as unknown as T));
}
