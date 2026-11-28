'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Bot, Send, User, Trash2, Sparkles, Calendar, ShieldAlert, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
}

const EXAMPLE_ICONS = [Calendar, ShieldAlert, Users, ShieldAlert];

function getStorageKey(userId: string | undefined): string {
  return `jetschedule-ai-chat-${userId ?? 'anonymous'}`;
}

function loadMessages(userId: string | undefined): Message[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore corrupted data
  }
  return [];
}

function saveMessages(userId: string | undefined, messages: Message[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(messages));
  } catch {
    // ignore storage quota errors
  }
}

export default function AIPage() {
  const t = useTranslations('ai');
  const { user } = useAuth();
  const userId = user?.id;

  const [messages, setMessages] = React.useState<Message[]>([]);
  const [input, setInput] = React.useState('');
  const [isThinking, setIsThinking] = React.useState(false);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const initializedRef = React.useRef(false);

  // Load messages from localStorage on mount
  React.useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      const saved = loadMessages(userId);
      if (saved.length > 0) {
        setMessages(saved);
      }
    }
  }, [userId]);

  // Save messages to localStorage whenever they change
  React.useEffect(() => {
    if (initializedRef.current) {
      saveMessages(userId, messages);
    }
  }, [messages, userId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          context: 'JetSchedule maktab dars jadvali tizimi',
        }),
      });

      const data = await response.json();
      const aiMsg: Message = {
        id: crypto.randomUUID(),
        role: 'ai',
        content: data.content || "Kechirasiz, javob ola olmadim. Iltimos, qaytadan urinib ko'ring.",
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      const aiMsg: Message = {
        id: crypto.randomUUID(),
        role: 'ai',
        content: "⚠️ Tarmoq xatoligi. Iltimos, internet aloqangizni tekshiring va qaytadan urinib ko'ring.",
      };
      setMessages((prev) => [...prev, aiMsg]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const clearChat = () => {
    setMessages([]);
    // Also clear from localStorage
    if (typeof window !== 'undefined') {
      localStorage.removeItem(getStorageKey(userId));
    }
  };

  const examples = [
    { key: 'example1', icon: EXAMPLE_ICONS[0] },
    { key: 'example2', icon: EXAMPLE_ICONS[1] },
    { key: 'example3', icon: EXAMPLE_ICONS[2] },
    { key: 'example4', icon: EXAMPLE_ICONS[3] },
  ] as const;

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Bot className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{t('title')}</h1>
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-indigo-500" />
              <span className="text-xs text-muted-foreground">{t('aiPowered')}</span>
            </div>
          </div>
        </div>
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearChat} className="text-muted-foreground">
            <Trash2 className="mr-1.5 h-4 w-4" />
            Tarixni tozalash
          </Button>
        )}
      </div>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          /* Welcome / Examples */
          <div className="flex h-full flex-col items-center justify-center px-6 py-12">
            <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-950">
              <Bot className="h-10 w-10 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h2 className="mb-2 text-2xl font-bold">{t('title')}</h2>
            <p className="mb-8 text-muted-foreground">{t('askAbout')}</p>

            <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
              {examples.map(({ key, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => sendMessage(t(key))}
                  className="group flex items-start gap-3 rounded-xl border bg-card p-4 text-left transition-all hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-700"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-400 dark:group-hover:bg-indigo-900">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-sm leading-relaxed">{t(key)}</span>
                </button>
              ))}
            </div>

            <Badge variant="secondary" className="mt-6">
              <Sparkles className="mr-1 h-3 w-3" />
              {t('examples')}
            </Badge>
          </div>
        ) : (
          /* Messages */
          <div className="mx-auto max-w-3xl space-y-6 px-6 py-6">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'ai' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
                    <Bot className="h-4 w-4" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-muted'
                  }`}
                >
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                    {msg.content}
                  </pre>
                </div>
                {msg.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-200 dark:bg-gray-700">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}
            {isThinking && (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="rounded-2xl bg-muted px-4 py-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="flex gap-1">
                      <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-indigo-400 [animation-delay:0ms]" />
                      <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-indigo-400 [animation-delay:150ms]" />
                      <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-indigo-400 [animation-delay:300ms]" />
                    </div>
                    {t('thinking')}
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="border-t bg-background px-6 py-4">
        <div className="mx-auto flex max-w-3xl gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('placeholder')}
            disabled={isThinking}
            className="flex-1 rounded-xl border bg-muted/50 px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 disabled:opacity-50"
          />
          <Button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || isThinking}
            size="lg"
            className="rounded-xl bg-indigo-600 px-6 hover:bg-indigo-700"
          >
            <Send className="h-4 w-4" />
            <span className="ml-2 hidden sm:inline">{t('send')}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
