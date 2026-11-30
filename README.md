# JetSchedule V2

**Maktablar uchun dars jadvali platformasi** — a school timetable platform.

## Tech stack

| Layer     | Technology                                   |
|-----------|----------------------------------------------|
| App       | Next.js 16 (React 19, TypeScript, Tailwind 4) |
| Database  | PostgreSQL through Prisma                    |
| Solver    | TypeScript, runs in the browser              |
| Languages | Uzbek, Russian, English (next-intl)          |

## Ishga tushirish

**macOS:** loyiha ildizidagi `start.command` faylini ikki marta bosing. U kutubxonalarni o'rnatadi,
baza tuzilmasini yangilaydi va ilovani `http://localhost:3000` da ochadi.

Agar `apps/web/.env.local` dagi bazaga ulanib bo'lmasa va kompyuterda PostgreSQL o'rnatilgan bo'lsa,
skript faqat shu loyiha uchun alohida lokal baza yaratadi (`apps/web/.local-db`, 54329-port) va shuni ishlatadi.

Qo'lda:

```bash
cd apps/web
cp .env.example .env.local              # DATABASE_URL, JWT_SECRET va boshqalar
npm install
DATABASE_URL="..." npx prisma db push   # sxema o'zgarganda har safar
npm run dev
```

## Deploy (Vercel + Neon)

1. **Baza:** [neon.com](https://neon.com) da loyiha oching va ulanish satrini (`postgresql://...neon.tech/...`) oling.
2. **Vercel:** GitHub repozitoriyni ulang, *Root Directory* = `apps/web`.
3. **Muhit o'zgaruvchilari** (Vercel → Settings → Environment Variables):
   - `DATABASE_URL` — Neon ulanish satri
   - `JWT_SECRET` — kamida 16 belgili tasodifiy satr
   - `APP_URL` — sayt manzili, masalan `https://schedule.jetedu.uz`
   - `ADMIN_EMAILS` — administrator(lar) emaili, vergul bilan
   - ixtiyoriy: `RESEND_API_KEY` + `MAIL_FROM` (xatlar), `GEMINI_API_KEY` (AI chat)
4. Deploy paytida `vercel-build` skripti baza tuzilmasini o'zi yangilaydi (`prisma db push`).
5. **Domen:** Vercel → Domains ga `schedule.jetedu.uz` qo'shing va domen panelida ko'rsatilgan CNAME yozuvini kiriting.

## Kim foydalana oladi

`ADMIN_EMAILS` berilgan bo'lsa, yangi ro'yxatdan o'tgan hisob "ruxsat kutmoqda" holatida bo'ladi.
Administrator **Foydalanuvchilar** bo'limida (faqat unga ko'rinadi) ruxsat beradi yoki hisobni to'xtatadi.
Ruxsat berilgan har bir foydalanuvchi faqat o'z maktabining ma'lumotlari bilan ishlaydi.
`ADMIN_EMAILS` bo'sh bo'lsa (lokal ishlab chiqish), ro'yxatdan o'tish hammaga ochiq.

## Tekshiruvlar

```bash
cd apps/web
node scripts/test.cjs    # solver va tuzishdan oldingi tekshiruv
npm run lint
```

## Tuzilishi

```
jetschedule-v2/
├── apps/web/                 # ilova
│   ├── prisma/schema.prisma  # baza sxemasi
│   ├── messages/             # uz / ru / en matnlar
│   ├── scripts/              # testlar va yordamchi skriptlar
│   └── src/
│       ├── app/[locale]/     # sahifalar
│       ├── app/api/          # server yo'llari
│       ├── components/jet/   # jadval, tekshiruv, tarix komponentlari
│       └── lib/timetable/    # solver, tekshiruv (diagnose), turlar
├── packages/telegram-bot/    # Telegram bot (aiogram)
├── docker-compose.yml        # ixtiyoriy lokal PostgreSQL
├── start.command             # bitta bosishda ishga tushirish (macOS)
└── MASTER_PLAN.md
```

## License

Private — All rights reserved.
