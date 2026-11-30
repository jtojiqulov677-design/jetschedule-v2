'use client';

import * as React from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider } from '@/contexts/AuthContext';
import { SchoolDataProvider } from '@/contexts/SchoolDataContext';
import { AccessGate } from './AccessGate';

const SIDEBAR_KEY = 'sidebar-collapsed';
const SIDEBAR_EVENT = 'jet-sidebar-change';

function readSidebar() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === 'true';
  } catch {
    return false;
  }
}

function subscribeSidebar(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(SIDEBAR_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(SIDEBAR_EVENT, onChange);
  };
}

export function AppShell({
  children,
  locale,
}: {
  children: React.ReactNode;
  locale: string;
}) {
  // The saved choice lives in the browser, so the server always renders the open
  // sidebar and the browser switches to the saved state right after loading.
  // (Reading localStorage during the first render made server and browser HTML
  // differ, and React then threw the whole page away and rebuilt it.)
  const sidebarCollapsed = React.useSyncExternalStore(subscribeSidebar, readSidebar, () => false);

  const toggleSidebar = React.useCallback(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, String(!readSidebar()));
    } catch {
      /* private mode: nothing to remember */
    }
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  }, []);

  return (
    <AuthProvider>
      <AccessGate locale={locale}>
      <SchoolDataProvider>
      <TooltipProvider>
        <div className="flex h-screen w-full max-w-full overflow-hidden">
          <Sidebar locale={locale} collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
          <div className="flex flex-1 flex-col overflow-hidden min-w-0">
            <Header locale={locale} onToggleSidebar={toggleSidebar} />
            <main className="flex-1 overflow-y-auto overflow-x-hidden w-full max-w-full p-4 md:p-6">{children}</main>
          </div>
        </div>
      </TooltipProvider>
      </SchoolDataProvider>
      </AccessGate>
    </AuthProvider>
  );
}
