'use client';

import * as React from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider } from '@/contexts/AuthContext';
import { SchoolDataProvider } from '@/contexts/SchoolDataContext';

export function AppShell({
  children,
  locale,
}: {
  children: React.ReactNode;
  locale: string;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sidebar-collapsed') === 'true';
    }
    return false;
  });

  const toggleSidebar = React.useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar-collapsed', String(next));
      return next;
    });
  }, []);

  return (
    <AuthProvider>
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
    </AuthProvider>
  );
}
