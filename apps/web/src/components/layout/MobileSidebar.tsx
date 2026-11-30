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
  Settings,
  Bot,
  BookOpenCheck,
  History,
  UserCog,
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/AuthContext';

const navItems = [
  { key: 'dashboard', href: '/dashboard', icon: LayoutDashboard },
  { key: 'timetable', href: '/timetable', icon: Calendar },
  { key: 'teachers', href: '/teachers', icon: Users },
  { key: 'subjects', href: '/subjects', icon: BookOpen },
  { key: 'classes', href: '/classes', icon: School },
  { key: 'rooms', href: '/rooms', icon: DoorOpen },
  { key: 'constraints', href: '/constraints', icon: ShieldAlert },
  { key: 'curriculum', href: '/curriculum', icon: BookOpenCheck },
  { key: 'history', href: '/history', icon: History },
  { key: 'settings', href: '/settings', icon: Settings },
  { key: 'ai', href: '/ai', icon: Bot },
] as const;
// only platform administrators see this one
const adminItem = { key: 'users', href: '/admin/users', icon: UserCog } as const;

export function MobileSidebar({ locale }: { locale: string }) {
  const pathname = usePathname();
  const t = useTranslations('nav');
  const { user } = useAuth();
  const items = user?.isAdmin ? [...navItems, adminItem] : navItems;

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 shrink-0 items-center px-4 gap-3 border-b">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-sm">
          JS
        </div>
        <span className="font-semibold text-lg tracking-tight">
          JetSchedule
        </span>
      </div>

      <ScrollArea className="min-h-0 flex-1 py-2">
        <nav className="flex flex-col gap-1 px-2">
          {items.map(({ key, href, icon: Icon }) => {
            const fullHref = `/${locale}${href}`;
            const isActive = pathname === fullHref || pathname.startsWith(`${fullHref}/`);

            return (
              <Link
                key={key}
                href={fullHref}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{t(key)}</span>
              </Link>
            );
          })}
        </nav>
      </ScrollArea>

      <Separator className="shrink-0" />
    </div>
  );
}
