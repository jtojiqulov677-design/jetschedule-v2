'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  LayoutDashboard,
  Calendar,
  Users,
  BookOpen,
  School,
  DoorOpen,
  ShieldAlert,
  BookOpenCheck,
  Settings,
  Bot,
  UserCheck,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Mail,
  CalendarDays,
  History,
  UserCog,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/contexts/AuthContext';

const navItems = [
  { key: 'dashboard', href: '/dashboard', icon: LayoutDashboard },
  { key: 'timetable', href: '/timetable', icon: Calendar },
  { key: 'substitutions', href: '/substitutions', icon: UserCheck },
  { key: 'teachers', href: '/teachers', icon: Users },
  { key: 'subjects', href: '/subjects', icon: BookOpen },
  { key: 'classes', href: '/classes', icon: School },
  { key: 'rooms', href: '/rooms', icon: DoorOpen },
  { key: 'constraints', href: '/constraints', icon: ShieldAlert },
  { key: 'curriculum', href: '/curriculum', icon: BookOpenCheck },
  { key: 'analytics', href: '/analytics', icon: BarChart3 },
  { key: 'messages', href: '/messages', icon: Mail },
  { key: 'events', href: '/events', icon: CalendarDays },
  { key: 'history', href: '/history', icon: History },
  { key: 'settings', href: '/settings', icon: Settings },
  { key: 'ai', href: '/ai', icon: Bot },
] as const;
// only platform administrators see this one
const adminItem = { key: 'users', href: '/admin/users', icon: UserCog } as const;

export function Sidebar({
  locale,
  collapsed,
  onToggle,
}: {
  locale: string;
  collapsed: boolean;
  onToggle: () => void;
}) {
  const pathname = usePathname();
  const t = useTranslations('nav');
  const { user } = useAuth();
  const items = user?.isAdmin ? [...navItems, adminItem] : navItems;

  return (
    <aside
      className={`hidden md:flex flex-col border-r bg-sidebar text-sidebar-foreground transition-all duration-300 shrink-0 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center px-4 gap-3 border-b">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-sm shrink-0">
          JS
        </div>
        {!collapsed && (
          <span className="font-semibold text-lg tracking-tight">
            JetSchedule
          </span>
        )}
      </div>

      {/* Navigation */}
      <ScrollArea className="min-h-0 flex-1 py-2">
        <nav className="flex flex-col gap-1 px-2">
          {items.map(({ key, href, icon: Icon }) => {
            const fullHref = `/${locale}${href}`;
            const isActive = pathname === fullHref || pathname.startsWith(`${fullHref}/`);

            const linkEl = (
              <Link
                key={key}
                href={fullHref}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                } ${collapsed ? 'justify-center' : ''}`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span>{t(key)}</span>}
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={key}>
                  <TooltipTrigger render={<div />}>
                    {linkEl}
                  </TooltipTrigger>
                  <TooltipContent side="right">{t(key)}</TooltipContent>
                </Tooltip>
              );
            }

            return linkEl;
          })}
        </nav>
      </ScrollArea>

      <Separator className="shrink-0" />

      {/* Collapse toggle */}
      <div className="shrink-0 p-2">
        <Button
          variant="ghost"
          size="sm"
          className="w-full"
          onClick={onToggle}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4 mr-2" />
              <span>Collapse</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  );
}
