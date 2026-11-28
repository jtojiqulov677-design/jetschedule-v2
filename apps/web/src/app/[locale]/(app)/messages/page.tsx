'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Mail, Inbox, Send, Megaphone, Pin, PinOff, Circle,
  Plus, User, Users, School, Clock, CheckCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

type MessageType = 'announcement' | 'personal' | 'system';
type TabType = 'inbox' | 'sent' | 'announcements';

interface MockMessage {
  id: string;
  senderName: string;
  senderInitials: string;
  senderColor: string;
  messageType: MessageType;
  title: string;
  preview: string;
  content: string;
  time: string;
  isRead: boolean;
  isPinned: boolean;
  targetRole?: string;
}

const MOCK_MESSAGES: MockMessage[] = [
  {
    id: '1',
    senderName: 'Direktor — Karimov A.B.',
    senderInitials: 'KA',
    senderColor: 'bg-indigo-500',
    messageType: 'announcement',
    title: "Yangi o'quv yili boshlanishi haqida",
    preview: "Hurmatli hamkasblar, 2026-2027 o'quv yili 2-sentabrdan boshlanadi...",
    content: "Hurmatli hamkasblar, 2026-2027 o'quv yili 2-sentabrdan boshlanadi. Barcha o'qituvchilar 28-avgustga qadar maktabga kelishlari kerak. Dars jadvali 30-avgustda e'lon qilinadi.",
    time: '10:30',
    isRead: false,
    isPinned: true,
    targetRole: 'all',
  },
  {
    id: '2',
    senderName: "O'quv ishlari bo'yicha — Rahimova S.",
    senderInitials: 'RS',
    senderColor: 'bg-emerald-500',
    messageType: 'personal',
    title: "Dars jadvalidagi o'zgarishlar",
    preview: "Sizning dushanba kungi 3-dars soatingiz o'zgartirildi...",
    content: "Sizning dushanba kungi 3-dars soatingiz o'zgartirildi. Yangi vaqt: 10:00-10:45. Iltimos, tasdiqlang.",
    time: '09:15',
    isRead: false,
    isPinned: false,
  },
  {
    id: '3',
    senderName: 'Tizim',
    senderInitials: 'T',
    senderColor: 'bg-gray-500',
    messageType: 'system',
    title: "Dars jadvali nashr qilindi",
    preview: "2026-2027 o'quv yili uchun dars jadvali muvaffaqiyatli nashr qilindi...",
    content: "2026-2027 o'quv yili uchun dars jadvali muvaffaqiyatli nashr qilindi. Barcha o'qituvchilar va ota-onalar jadvalga kirishi mumkin.",
    time: 'Kecha',
    isRead: true,
    isPinned: false,
  },
  {
    id: '4',
    senderName: 'Aliyeva M.N.',
    senderInitials: 'AM',
    senderColor: 'bg-purple-500',
    messageType: 'personal',
    title: "5A sinf ota-onalar yig'ilishi",
    preview: "Hurmatli o'qituvchi, 5A sinf ota-onalar yig'ilishi...",
    content: "Hurmatli o'qituvchi, 5A sinf ota-onalar yig'ilishi 15-sentabr kuni soat 18:00 da bo'lib o'tadi. Sizni taklif qilamiz.",
    time: 'Kecha',
    isRead: true,
    isPinned: false,
  },
  {
    id: '5',
    senderName: 'Direktor — Karimov A.B.',
    senderInitials: 'KA',
    senderColor: 'bg-indigo-500',
    messageType: 'announcement',
    title: "Pedagogik kengash yig'ilishi",
    preview: "5-sentabr kuni soat 14:00 da pedagogik kengash...",
    content: "5-sentabr kuni soat 14:00 da pedagogik kengash yig'ilishi bo'lib o'tadi. Barcha o'qituvchilarning qatnashishi majburiy. Kun tartibi: 1) O'quv rejasi tahlili. 2) Yangi o'qituvchilar tanishtiruvi.",
    time: '2 kun oldin',
    isRead: true,
    isPinned: true,
    targetRole: 'teacher',
  },
  {
    id: '6',
    senderName: 'Tizim',
    senderInitials: 'T',
    senderColor: 'bg-gray-500',
    messageType: 'system',
    title: "Davomat hisoboti tayyor",
    preview: "Haftalik davomat hisoboti avtomatik tarzda yaratildi...",
    content: "Haftalik davomat hisoboti avtomatik tarzda yaratildi. Umumiy davomat: 94.2%. Eng past ko'rsatkich: 7B sinf — 87%.",
    time: '3 kun oldin',
    isRead: true,
    isPinned: false,
  },
  {
    id: '7',
    senderName: 'Toshmatov J.K.',
    senderInitials: 'TJ',
    senderColor: 'bg-orange-500',
    messageType: 'personal',
    title: "O'rin almashtirish so'rovi",
    preview: "Hurmatli hamkasb, 10-sentabr kuni mening o'rnimga...",
    content: "Hurmatli hamkasb, 10-sentabr kuni mening o'rnimga dars o'tishingiz mumkinmi? Matematika, 6A sinf, 2-3 darslar. Oldindan rahmat.",
    time: '3 kun oldin',
    isRead: false,
    isPinned: false,
  },
  {
    id: '8',
    senderName: "O'quv ishlari bo'yicha — Rahimova S.",
    senderInitials: 'RS',
    senderColor: 'bg-emerald-500',
    messageType: 'announcement',
    title: "Yangi darsliklar keldi",
    preview: "Matematika va fizika fanlari uchun yangi darsliklar kutubxonaga...",
    content: "Matematika va fizika fanlari uchun yangi darsliklar kutubxonaga yetkazildi. O'qituvchilar kutubxonadan olishlari mumkin. Ish vaqti: 09:00-16:00.",
    time: '1 hafta oldin',
    isRead: true,
    isPinned: false,
    targetRole: 'teacher',
  },
];

const TYPE_CONFIG: Record<MessageType, { color: string; bg: string }> = {
  announcement: { color: 'text-indigo-600', bg: 'bg-indigo-100' },
  personal: { color: 'text-emerald-600', bg: 'bg-emerald-100' },
  system: { color: 'text-gray-600', bg: 'bg-gray-100' },
};

export default function MessagesPage() {
  const t = useTranslations('messages');

  const [messages, setMessages] = React.useState<MockMessage[]>(MOCK_MESSAGES);
  const [activeTab, setActiveTab] = React.useState<TabType>('inbox');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [composeOpen, setComposeOpen] = React.useState(false);

  // Compose form state
  const [composeRecipient, setComposeRecipient] = React.useState('');
  const [composeSubject, setComposeSubject] = React.useState('');
  const [composeContent, setComposeContent] = React.useState('');

  const unreadCount = messages.filter((m) => !m.isRead).length;
  const announcementUnread = messages.filter(
    (m) => m.messageType === 'announcement' && !m.isRead
  ).length;

  const filteredMessages = React.useMemo(() => {
    if (activeTab === 'announcements') {
      return messages.filter((m) => m.messageType === 'announcement');
    }
    if (activeTab === 'sent') {
      return [];
    }
    return messages;
  }, [messages, activeTab]);

  const selectedMessage = selectedId
    ? messages.find((m) => m.id === selectedId)
    : null;

  const handleSelectMessage = (id: string) => {
    setSelectedId(id);
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isRead: true } : m))
    );
  };

  const handleTogglePin = (id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isPinned: !m.isPinned } : m))
    );
  };

  const handleMarkRead = (id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isRead: true } : m))
    );
  };

  const handleComposeSend = () => {
    if (!composeSubject.trim() || !composeContent.trim()) return;
    setComposeOpen(false);
    setComposeRecipient('');
    setComposeSubject('');
    setComposeContent('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Mail className="size-8 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold">{t('title')}</h1>
            <p className="text-sm text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} ${t('unread').toLowerCase()}` : t('noMessages')}
            </p>
          </div>
        </div>

        <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
          <DialogTrigger
            render={
              <Button>
                <Plus className="size-4 mr-2" />
                {t('compose')}
              </Button>
            }
          />
          <DialogContent className="sm:max-w-[520px]">
            <DialogHeader>
              <DialogTitle>{t('compose')}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>{t('selectRecipient')}</Label>
                <Select value={composeRecipient} onValueChange={(v) => v && setComposeRecipient(v)}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('selectRecipient')}>
                      {{ all_teachers: t('allTeachers'), all_parents: t('allParents'), '5A': '5A', '5B': '5B', '6A': '6A' }[composeRecipient] ?? composeRecipient}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all_teachers">
                      <div className="flex items-center gap-2">
                        <Users className="size-4" />
                        {t('allTeachers')}
                      </div>
                    </SelectItem>
                    <SelectItem value="all_parents">
                      <div className="flex items-center gap-2">
                        <Users className="size-4" />
                        {t('allParents')}
                      </div>
                    </SelectItem>
                    <SelectItem value="class_5a">
                      <div className="flex items-center gap-2">
                        <School className="size-4" />
                        {t('specificClass')} — 5A
                      </div>
                    </SelectItem>
                    <SelectItem value="class_6a">
                      <div className="flex items-center gap-2">
                        <School className="size-4" />
                        {t('specificClass')} — 6A
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t('subject')}</Label>
                <Input
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  placeholder={t('subject')}
                />
              </div>
              <div className="space-y-2">
                <Label>{t('content')}</Label>
                <Textarea
                  value={composeContent}
                  onChange={(e) => setComposeContent(e.target.value)}
                  placeholder={t('content')}
                  rows={5}
                />
              </div>
              <div className="flex justify-end">
                <Button onClick={handleComposeSend}>
                  <Send className="size-4 mr-2" />
                  {t('sendTo')}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar — Tabs */}
        <div className="lg:col-span-3 space-y-1">
          <Card>
            <CardContent className="p-2">
              <nav className="space-y-1">
                {([
                  { key: 'inbox' as TabType, icon: Inbox, count: unreadCount },
                  { key: 'sent' as TabType, icon: Send, count: 0 },
                  { key: 'announcements' as TabType, icon: Megaphone, count: announcementUnread },
                ]).map(({ key, icon: Icon, count }) => (
                  <button
                    key={key}
                    onClick={() => { setActiveTab(key); setSelectedId(null); }}
                    className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      activeTab === key
                        ? 'bg-indigo-600 text-white'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="size-4" />
                      <span>{t(key)}</span>
                    </div>
                    {count > 0 && (
                      <Badge
                        variant={activeTab === key ? 'secondary' : 'default'}
                        className={`text-xs px-1.5 min-w-[20px] justify-center ${
                          activeTab === key ? 'bg-white/20 text-white' : ''
                        }`}
                      >
                        {count}
                      </Badge>
                    )}
                  </button>
                ))}
              </nav>
            </CardContent>
          </Card>
        </div>

        {/* Message List */}
        <div className="lg:col-span-4">
          <Card className="h-full">
            <CardContent className="p-0">
              {filteredMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Mail className="size-12 mb-3 opacity-30" />
                  <p className="text-sm">{t('noMessages')}</p>
                </div>
              ) : (
                <div className="divide-y">
                  {filteredMessages
                    .sort((a, b) => {
                      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
                      return 0;
                    })
                    .map((msg) => {
                      const typeConf = TYPE_CONFIG[msg.messageType];
                      return (
                        <button
                          key={msg.id}
                          onClick={() => handleSelectMessage(msg.id)}
                          className={`w-full text-left p-3 hover:bg-muted/50 transition-colors ${
                            selectedId === msg.id ? 'bg-muted/70' : ''
                          } ${!msg.isRead ? 'bg-indigo-50/50' : ''}`}
                        >
                          <div className="flex items-start gap-3">
                            <Avatar className="size-9 shrink-0">
                              <AvatarFallback className={`${msg.senderColor} text-white text-xs`}>
                                {msg.senderInitials}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`text-sm truncate ${!msg.isRead ? 'font-semibold' : 'font-medium'}`}>
                                  {msg.senderName}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  {msg.isPinned && (
                                    <Pin className="size-3 text-indigo-500" />
                                  )}
                                  {!msg.isRead && (
                                    <Circle className="size-2 fill-indigo-500 text-indigo-500" />
                                  )}
                                </div>
                              </div>
                              <p className={`text-sm truncate mt-0.5 ${!msg.isRead ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
                                {msg.title}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 ${typeConf.bg} ${typeConf.color}`}>
                                  {t(msg.messageType)}
                                </Badge>
                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                  <Clock className="size-3" />
                                  {msg.time}
                                </span>
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Message Detail */}
        <div className="lg:col-span-5">
          <Card className="h-full">
            {selectedMessage ? (
              <>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{selectedMessage.title}</CardTitle>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{t('from')}: {selectedMessage.senderName}</span>
                        <span>•</span>
                        <span>{selectedMessage.time}</span>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleTogglePin(selectedMessage.id)}
                        title={selectedMessage.isPinned ? t('unpin') : t('pin')}
                      >
                        {selectedMessage.isPinned ? (
                          <PinOff className="size-4" />
                        ) : (
                          <Pin className="size-4" />
                        )}
                      </Button>
                      {!selectedMessage.isRead && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMarkRead(selectedMessage.id)}
                        >
                          <CheckCheck className="size-4 mr-1" />
                          {t('markRead')}
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge
                      variant="secondary"
                      className={`${TYPE_CONFIG[selectedMessage.messageType].bg} ${TYPE_CONFIG[selectedMessage.messageType].color}`}
                    >
                      {t(selectedMessage.messageType)}
                    </Badge>
                    {selectedMessage.targetRole && (
                      <Badge variant="outline" className="text-xs">
                        {t('to')}: {selectedMessage.targetRole === 'all'
                          ? `${t('allTeachers')} / ${t('allParents')}`
                          : selectedMessage.targetRole === 'teacher'
                            ? t('allTeachers')
                            : t('allParents')
                        }
                      </Badge>
                    )}
                    {selectedMessage.isPinned && (
                      <Badge variant="outline" className="text-xs text-indigo-600 border-indigo-200">
                        <Pin className="size-3 mr-1" />
                        {t('pin')}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <Separator />
                <CardContent className="pt-4">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {selectedMessage.content}
                  </p>
                </CardContent>
              </>
            ) : (
              <CardContent className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                <Inbox className="size-12 mb-3 opacity-30" />
                <p className="text-sm">{t('noMessages')}</p>
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
