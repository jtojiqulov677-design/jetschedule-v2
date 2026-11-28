'use client';

import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Users,
  BookOpen,
  School,
  DoorOpen,
  Calendar,
  Plus,
  Eye,
  ShieldAlert,
  Clock,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  TrendingUp,
  LayoutDashboard,
  Database,
  Rocket,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useSchoolData } from '@/contexts/SchoolDataContext';
import { useAuth } from '@/contexts/AuthContext';

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const params = useParams();
  const locale = params.locale as string;
  const { user } = useAuth();

  const teachers = useSchoolData((s) => s.teachers);
  const subjects = useSchoolData((s) => s.subjects);
  const classes = useSchoolData((s) => s.classes);
  const rooms = useSchoolData((s) => s.rooms);
  const schoolName = useSchoolData((s) => s.schoolName);
  const hasData = useSchoolData((s) => s._hasData);
  const importDemoData = useSchoolData((s) => s.importDemoData);

  const statCards = [
    {
      key: 'totalTeachers' as const,
      value: teachers.length,
      icon: Users,
      gradient: 'from-blue-500/15 to-blue-600/5',
      iconBg: 'bg-blue-500/15',
      iconColor: 'text-blue-600',
      border: 'border-blue-200/60 dark:border-blue-800/40',
    },
    {
      key: 'totalSubjects' as const,
      value: subjects.length,
      icon: BookOpen,
      gradient: 'from-emerald-500/15 to-emerald-600/5',
      iconBg: 'bg-emerald-500/15',
      iconColor: 'text-emerald-600',
      border: 'border-emerald-200/60 dark:border-emerald-800/40',
    },
    {
      key: 'totalClasses' as const,
      value: classes.length,
      icon: School,
      gradient: 'from-violet-500/15 to-violet-600/5',
      iconBg: 'bg-violet-500/15',
      iconColor: 'text-violet-600',
      border: 'border-violet-200/60 dark:border-violet-800/40',
    },
    {
      key: 'totalRooms' as const,
      value: rooms.length,
      icon: DoorOpen,
      gradient: 'from-amber-500/15 to-amber-600/5',
      iconBg: 'bg-amber-500/15',
      iconColor: 'text-amber-600',
      border: 'border-amber-200/60 dark:border-amber-800/40',
    },
  ];

  const quickActions = [
    {
      key: 'generateTimetable' as const,
      href: `/${locale}/timetable`,
      icon: Calendar,
      description: 'AI yordamida jadval yaratish',
      color: 'text-indigo-600',
      bg: 'bg-indigo-500/10 group-hover:bg-indigo-500/20',
    },
    {
      key: 'addTeacher' as const,
      href: `/${locale}/teachers`,
      icon: Plus,
      description: "Yangi o'qituvchi qo'shish",
      color: 'text-emerald-600',
      bg: 'bg-emerald-500/10 group-hover:bg-emerald-500/20',
    },
    {
      key: 'viewTimetable' as const,
      href: `/${locale}/timetable`,
      icon: Eye,
      description: "Joriy jadvallarni ko'rish",
      color: 'text-blue-600',
      bg: 'bg-blue-500/10 group-hover:bg-blue-500/20',
    },
    {
      key: 'manageConstraints' as const,
      href: `/${locale}/constraints`,
      icon: ShieldAlert,
      description: "Cheklovlarni boshqarish",
      color: 'text-amber-600',
      bg: 'bg-amber-500/10 group-hover:bg-amber-500/20',
    },
  ];

  const today = new Date();
  const dateStr = today.toLocaleDateString('uz-UZ', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const displaySchoolName = schoolName || user?.schoolName || 'JetSchedule';

  // ── Empty state: user has no data yet ──
  if (!hasData) {
    return (
      <div className="mx-auto max-w-3xl space-y-8 p-2 pt-12">
        <div className="text-center space-y-3">
          <Database className="size-16 mx-auto text-muted-foreground/40" />
          <h1 className="text-2xl font-bold">Ma&apos;lumotlar kiritilmagan</h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            Maktab ma&apos;lumotlarini kiriting yoki demo ma&apos;lumotlarni yuklang
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Import Demo Data */}
          <Card className="border-2 border-dashed border-indigo-300 hover:border-indigo-400 transition-colors cursor-pointer"
            onClick={() => importDemoData()}>
            <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10">
                <Rocket className="h-7 w-7 text-indigo-600" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Demo ma&apos;lumotlarni yuklash</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Zamin xususiy maktabi ma&apos;lumotlari (36 o&apos;qituvchi, 34 fan, 22 sinf, 7 xona)
                </p>
              </div>
              <Button className="w-full">
                <Sparkles className="size-4 mr-1" />
                Demo ma&apos;lumotlarni yuklash
              </Button>
            </CardContent>
          </Card>

          {/* Start Fresh */}
          <Card className="border-2 border-dashed hover:border-foreground/20 transition-colors">
            <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10">
                <Plus className="h-7 w-7 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Noldan boshlash</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  O&apos;qituvchilar, fanlar, sinflar va xonalarni o&apos;zingiz kiriting
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 w-full">
                <Link href={`/${locale}/teachers`}>
                  <Button variant="outline" className="w-full" size="sm">
                    <Users className="size-3.5 mr-1" />
                    O&apos;qituvchilar
                  </Button>
                </Link>
                <Link href={`/${locale}/subjects`}>
                  <Button variant="outline" className="w-full" size="sm">
                    <BookOpen className="size-3.5 mr-1" />
                    Fanlar
                  </Button>
                </Link>
                <Link href={`/${locale}/classes`}>
                  <Button variant="outline" className="w-full" size="sm">
                    <School className="size-3.5 mr-1" />
                    Sinflar
                  </Button>
                </Link>
                <Link href={`/${locale}/rooms`}>
                  <Button variant="outline" className="w-full" size="sm">
                    <DoorOpen className="size-3.5 mr-1" />
                    Xonalar
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // ── Normal dashboard (user has data) ──
  const recentActivities = [
    { text: 'Jadval tuzildi — Strategiya A — 94.5%', time: '2 soat oldin', icon: Calendar },
    { text: "Yangi o'qituvchi qo'shildi: Jurayev Bobur", time: '5 soat oldin', icon: Users },
    { text: "Cheklov qo'shildi: Matematika kuniga max 1", time: 'Kecha', icon: ShieldAlert },
    { text: "5A sinf o'quv rejasi yangilandi", time: 'Kecha', icon: BookOpen },
    { text: "Maktab sozlamalari o'zgartirildi", time: '2 kun oldin', icon: CheckCircle2 },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-2">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-8 text-white shadow-lg">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyem0wLTMwVjBoLTEydjRoMTJ6TTI0IDI0aDEydi0ySDI0djJ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-30" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-5 w-5 text-yellow-200" />
            <span className="text-sm font-medium text-white/80">{dateStr}</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{displaySchoolName}</h1>
          <p className="mt-2 text-base text-white/80 max-w-lg">
            {t('schoolOverview')}
          </p>
        </div>
      </div>

      {/* Stats Row */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-lg font-semibold">{t('quickStats')}</h2>
        </div>
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {statCards.map(({ key, value, icon: Icon, gradient, iconBg, iconColor, border }) => (
            <Card key={key} className={`relative overflow-hidden ${border} transition-shadow hover:shadow-md`}>
              <div className={`absolute inset-0 bg-gradient-to-br ${gradient}`} />
              <CardContent className="relative flex items-center gap-4 p-5">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
                  <Icon className={`h-6 w-6 ${iconColor}`} />
                </div>
                <div>
                  <div className="text-3xl font-bold tracking-tight">{value}</div>
                  <div className="text-sm text-muted-foreground">{t(key)}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Middle Section: Timetable Status + Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Timetable Status */}
        <Card className="transition-shadow hover:shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <LayoutDashboard className="h-5 w-5 text-muted-foreground" />
              <CardTitle>{t('timetableStatus')}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Status</span>
              <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-200 px-3 py-1">
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                Tayyor
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{t('constraintSatisfaction')}</span>
                <span className="text-sm font-bold text-emerald-600">94.5%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-400 to-emerald-500 h-3 rounded-full transition-all"
                  style={{ width: '94.5%' }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>2 soat oldin yangilangan</span>
            </div>

            <Link href={`/${locale}/timetable`}>
              <Button variant="outline" className="w-full mt-2 group">
                <Eye className="mr-2 h-4 w-4" />
                {t('viewTimetable')}
                <ArrowRight className="ml-auto h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="transition-shadow hover:shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-muted-foreground" />
              <CardTitle>{t('quickActions')}</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map(({ key, href, icon: Icon, description, color, bg }) => (
                <Link key={key} href={href}>
                  <div className="group flex flex-col items-center gap-3 rounded-xl border p-5 text-center hover:border-foreground/20 hover:shadow-sm transition-all cursor-pointer">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${bg} transition-colors`}>
                      <Icon className={`h-6 w-6 ${color}`} />
                    </div>
                    <div>
                      <span className="text-sm font-medium leading-tight block">{t(key)}</span>
                      <span className="text-xs text-muted-foreground mt-1 block leading-snug">{description}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="transition-shadow hover:shadow-md">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-muted-foreground" />
            <CardTitle>{t('recentActivity')}</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {recentActivities.map((activity, i) => (
              <div
                key={i}
                className="flex items-center gap-4 rounded-lg px-3 py-3 transition-colors hover:bg-muted/50"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted">
                  <activity.icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{activity.text}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
