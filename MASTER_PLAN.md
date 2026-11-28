# 🏫 JetSchedule V2 — Master Plan

> **Missiya:** Dunyodagi eng yaxshi 5 dasturning eng kuchli tomonlarini birlashtirgan, O'zbekiston maktablari uchun moslashtirilgan zamonaviy dars jadvali platformasi

---

## 📊 Raqobatchilardan nima olamiz

| Qayerdan | Nima olamiz | Nima uchun |
|----------|-------------|------------|
| **Prime Timetable** | Zamonaviy card-based UI, 10+ skin/tema, marker constraint sistema, floating extra views | Eng chiroyli UI — foydalanuvchi "vau" deyishi kerak |
| **FET** | Recursive Swapping algoritm (ochiq, isbotlangan), 0-100% constraint weight sistema, 500K activity scale | Eng kuchli solver — har qanday murakkab jadval yechadi |
| **aSc TimeTables** | AI chat panel (tabiiy tilda tahrirlash), o'rin almashtirish boshqaruvi, verification sistema | AI — kelajak; substitution — kundalik hayot |
| **Untis** | 5 xil optimization strategiya (tez→tungi), What-If rejim, diagnostika, break supervision | Eng chuqur tahlil va optimizatsiya |
| **EduPage** | Jadval-markazli maktab OS konsepti (davomat, baholar, uy vazifa, xabarlar) | Jadval faqat boshlanish nuqtasi — butun maktab tizimi |

---

## 🎯 Nomi va Branding

**JetSchedule** — tez, zamonaviy, O'zbekiston brendi
- Tagline: "Dars jadvalini aqlli tuzish"
- Logo: Jet (samolyot/tezlik) + Calendar grid
- Ranglar: Indigo (#4F46E5) primary + Amber (#F59E0B) accent

---

## 🏗️ Arxitektura

### Tech Stack

```
┌─────────────────────────────────────────────────┐
│                   FRONTEND                       │
│  Next.js 16 + TypeScript + Tailwind CSS 4        │
│  shadcn/ui (Radix) + @dnd-kit + Framer Motion   │
│  next-intl (UZ/RU/EN) + Zustand state           │
├─────────────────────────────────────────────────┤
│                   BACKEND                        │
│  FastAPI + SQLAlchemy 2.0 + PostgreSQL           │
│  Alembic migrations + Redis (cache/queue)        │
│  Celery (background solver tasks)                │
├─────────────────────────────────────────────────┤
│                   SOLVER ENGINE                  │
│  Python + Rust/C++ (performance-critical)        │
│  Recursive Swapping + Tabu Search hybrid         │
│  5 Strategy modes (A→E: tez→tungi)              │
├─────────────────────────────────────────────────┤
│                   AI LAYER                        │
│  Claude/Gemini API — tabiiy til → jadval buyruq  │
│  "5A sinfni Dushanba kuni Matematika qo'y"      │
├─────────────────────────────────────────────────┤
│                   INTEGRATIONS                   │
│  Telegram Bot (bildirishnomalar + mini-app)      │
│  REST API (tashqi tizimlar uchun)                │
│  Excel import/export + PDF/HTML chiqish          │
└─────────────────────────────────────────────────┘
```

### Deployment Options
- **Cloud (SaaS):** VPS da deploy — ko'p maktablar uchun
- **Self-hosted:** Docker Compose — internet zaif maktablar uchun
- **Offline-first:** PWA + local sync — internet yo'q paytda ham ishlaydi

---

## 📋 Modullar va Fazalar

### FAZA 1: Core Timetable Engine (Prompt 1-8) 🔥
> Maqsad: Jadval tuzish va tahrirlashning asosiy tizimi

**Prompt 1: Loyiha skeleti + DB schema**
- Next.js 16 + FastAPI loyiha strukturasi
- PostgreSQL schema: schools, academic_years, terms, periods, bell_schedules
- Docker Compose (postgres + redis + api + web)
- next-intl sozlash (UZ/RU/EN)
- Auth: NextAuth.js (email + password)

**Prompt 2: Ma'lumot kiritish — Maktab sozlamalari**
- Maktab profili (nomi, manzili, logo)
- O'quv yili va semestrlar
- Qo'ng'iroq jadvali (bell schedule) — har xil guruhlar uchun har xil
- Dars kunlari (Dush-Shanba, 6 kunlik hafta)
- Dars soatlari (1-dars 8:00-8:45, tanaffus, ...)

**Prompt 3: Ma'lumot kiritish — O'qituvchi, Fan, Sinf**
- O'qituvchilar CRUD (ism, fan, staj, rasm, telefon)
- Fanlar CRUD (nomi, rang, qisqartma, haftalik soat)
- Sinflar CRUD (1A, 2B, ... — parallellar va guruhlar)
- Xonalar CRUD (nomi, sig'imi, jihozlar: kompyuter, proyektor, lab)
- Excel import — massiv yuklash

**Prompt 4: Constraint (Cheklov) tizimi**
- O'qituvchi bandligi (qaysi kun/soat ishlamaydi)
- Xona bandligi
- Fan cheklovlari (PE faqat sport zal, Informatika faqat komp xona)
- Ketma-ket dars limiti (max 4 dars ketma-ket)
- Kunlik fan takrorlanishi (Matematika kuniga max 1 marta)
- Gap (bo'sh soat) cheklovi
- **Constraint weight: 0-100%** (FET dan) — har bir cheklov muhimlik darajasi
- **Marker sistema** (Prime dan): 🔴 taqiqlangan / 🟡 istalmagan / 🔵 majburiy
- UI: Cheklovlar to'g'ridan-to'g'ri jadval grid ustiga chiziladi

**Prompt 5: Solver Engine — Core Algorithm**
- Recursive Swapping algoritm (FET ga asoslangan, Python)
- Tabu Search optimizatsiya (JetSchedule V1 dan)
- Activity sorting: eng qiyin darslar birinchi
- Constraint satisfaction scoring
- Multi-threaded: Celery task sifatida ishga tushadi
- Real-time progress: WebSocket orqali frontend ga yuborish
- **5 Strategy rejim:**
  - A: Tezkor (1-2 min) — xatolarni topish uchun
  - B: Standart (5-10 min) — ishchi jadval
  - C: Yaxshilash (mavjud jadvalni optimize)
  - D: Bosqichma-bosqich (% bo'yicha)
  - E: Tungi (soatlab) — eng yaxshi natija

**Prompt 6: Timetable Grid UI — Master View**
- **Card-based design** (Prime dan):
  - Har bir dars = rangli card (fan rangida)
  - Card da: fan qisqartmasi, o'qituvchi, xona
  - Drag-and-drop: @dnd-kit bilan
  - Multi-select (Ctrl/Shift + click)
  - Pin/lock (generator ko'chirmasin)
- **Master view:** Barcha sinflar × kunlar/soatlar grid
- **Individual views:** Bitta o'qituvchi / sinf / xona jadvali
- **Extra views:** Floating windows — yonma-yon solishtirish
- **Real-time validation:** Har bir o'zgartishda konfliktlar ko'rsatiladi
  - 🔴 Qattiq xato (o'qituvchi 2 joyda)
  - 🟡 Yengil ogohlantirish (ko'p ketma-ket dars)
  - 🟢 Yaxshi
- Undo/Redo + tarix logi
- **Responsive:** Desktop=haftalik grid, Tablet=3 kun, Mobile=1 kun

**Prompt 7: Jadval generatsiya UI + Diagnostika**
- "Jadval tuzish" tugmasi → strategiya tanlash (A-E)
- Real-time progress bar (WebSocket):
  - Joylashtirılgan darslar soni
  - Conflict counter
  - Har bir constraint satisfaction %
- "To'xtatish" tugmasi — joriy natijani saqlash
- **Diagnostika paneli** (Untis dan):
  - Generatsiyadan OLDIN: constraint consistency check
  - Generatsiyadan KEYIN: har bir buzilgan cheklov ro'yxati
  - Tavsiyalar: "Bu cheklovni yumshatíng"
- **What-If rejim** (Untis dan): O'zgarishni sinab ko'rish → tasdiqlash yoki bekor qilish

**Prompt 8: Eksport va Nashr**
- PDF eksport (sinf bo'yicha, o'qituvchi bo'yicha, xona bo'yicha)
- Excel eksport
- HTML jadval — maktab saytiga embed qilish
- **Nashr qilish:** Har bir sinf/o'qituvchi uchun public link
- QR code — devorga osish uchun
- Print-ready format (A4, A3)
- **Mavzular/Skinlar** (Prime dan): 10+ rang sxemasi

---

### FAZA 2: Daily Operations (Prompt 9-13)
> Maqsad: Kundalik maktab operatsiyalari

**Prompt 9: O'rin almashtirish (Substitution) tizimi**
- Kasal/yo'q o'qituvchi kiritish
- Avtomatik o'rin almashtirgich taklifi:
  - Fan bo'yicha mos o'qituvchi
  - Band bo'lmagan soatlar
  - Ish yuklamasi balansi
- Bir klik bilan tasdiqlash
- Telegram bildirishnoma: yangi o'rin almashtirgichga xabar
- Jadval avtomatik yangilanadi (barcha view larda)

**Prompt 10: Davomat tizimi**
- Dars boshlanishida o'qituvchi davomat oladi (web/mobile)
- Jadvalga bog'langan — faqat joriy darsda davomat olish mumkin
- O'quvchi holati: keldi / kelmadi / kechikdi / sababli
- Statistika: sinf bo'yicha, o'quvchi bo'yicha, fan bo'yicha
- Ota-ona Telegram bildirishnomasi (bola kelmasa)

**Prompt 11: Baholar va Uy vazifa**
- Fan bo'yicha baholar kiritish
- Uy vazifa berish va tekshirish
- O'quvchi progress analytics
- Ota-ona portali: bola baholari va uy vazifasi

**Prompt 12: Xabarlar va Bildirishnomalar**
- Ichki xabar tizimi (admin → o'qituvchi, o'qituvchi → ota-ona)
- Telegram bot integratsiyasi:
  - Jadval o'zgarishlar
  - O'rin almashtirishlar
  - Davomat xabarlari
  - Baholar
- Push notification (PWA)
- E'lon taxtasi

**Prompt 13: Telegram Mini App**
- O'qituvchilar uchun: bugungi jadval, davomat olish
- O'quvchilar uchun: jadval, uy vazifa, baholar
- Ota-onalar uchun: bola jadvali, davomat, baholar
- Admin uchun: tezkor o'rin almashtirish

---

### FAZA 3: AI & Analytics (Prompt 14-17)
> Maqsad: AI yordamchi va chuqur tahlil

**Prompt 14: AI Chat Panel**
- Tabiiy tilda jadval boshqarish:
  - "5A sinfni Dushanba 3-darsga Matematika qo'y"
  - "Karimov o'qituvchi Chorshanba ishlamaydi"
  - "Eng ko'p bo'sh soati bor o'qituvchi kim?"
  - "Jadvalda qancha konflikt bor?"
- Claude/Gemini API orqali
- O'zbek + Rus + Ingliz tilida
- Kontekst: joriy jadval holati + constraint lar

**Prompt 15: Analytics Dashboard**
- O'qituvchi ish yuklama tahlili (grafik)
- Xona bandlik % (heat map)
- Constraint satisfaction score (umumiy va har biri uchun)
- Haftalik/oylik statistika
- Solishtirish: bu hafta vs o'tgan hafta

**Prompt 16: Smart Suggestions**
- Jadval yaxshilash takliflari:
  - "Bu o'qituvchini Seshanba ga ko'chirsa 2 ta gap yo'qoladi"
  - "3A sinf Juma kuni juda og'ir — Fizikani Dushanba ga o'tkazing"
- O'quvchi tanlov fan konflikti:
  - "Agar Ingliz tili va Informatikani tanlasa, Payshanba to'qnashadi"

**Prompt 17: Multi-jadval solishtirish**
- Bir necha variant jadval generatsiya
- Yonma-yon solishtirish:
  - Variant A: 95% constraint, 3 gap
  - Variant B: 92% constraint, 0 gap
- Eng yaxshisini tanlash va tasdiqlash

---

### FAZA 4: Maktab OS (Prompt 18-20)
> Maqsad: To'liq maktab boshqaruv tizimi

**Prompt 18: Multi-maktab va Admin panel**
- SaaS rejim: bir platformada ko'p maktab
- Super admin: barcha maktablarni boshqarish
- Maktab admin: faqat o'z maktabi
- Role-based access: direktor, zavuch, o'qituvchi, ota-ona, o'quvchi
- API: tashqi tizimlar uchun REST API

**Prompt 19: Xona va Resurs boshqaruvi**
- Xona bron qilish (jadvaldan tashqari)
- Jihozlar (proyektor, kompyuter) boshqaruvi
- Navbat jadvali (bugungi navbat qaysi sinf)
- Tadbir kalendari (ekskursiya, bayram, imtihon)

**Prompt 20: Mobile App (PWA + Telegram)**
- PWA: install qilsa native app kabi ishlaydi
- Offline rejim: internet yo'qda ham jadval ko'rish
- Sync: internet qaytganda avtomatik sinxronlash
- Telegram bot: to'liq funksional mini-app

---

## 🎨 UI/UX Dizayn Prinsiplari

### Design System
```
Rang palittrasi:
  Primary:    Indigo (#4F46E5) — ishonch, professional
  Secondary:  Amber (#F59E0B) — diqqat, harakatlar
  Success:    Green (#22C55E) — to'g'ri, bajarildi
  Warning:    Amber (#F59E0B) — ogohlantirish
  Error:      Red (#EF4444) — xato, konflikt
  Neutral:    Slate (#64748B) — matn, border

Fan ranglari (12 ta):
  Matematika:  #3B82F6 (blue)
  Ona tili:    #22C55E (green)
  Ingliz tili: #8B5CF6 (violet)
  Fizika:      #F97316 (orange)
  Kimyo:       #EC4899 (pink)
  Biologiya:   #14B8A6 (teal)
  Tarix:       #A855F7 (purple)
  Geografiya:  #EAB308 (yellow)
  Informatika: #06B6D4 (cyan)
  Jismoniy T:  #EF4444 (red)
  Musiqa:      #F472B6 (pink-400)
  Rasmlar:     #FB923C (orange-400)

Tipografiya:
  UI:       Inter (Latin/Cyrillic)
  Vaqt:     JetBrains Mono
  
Komponentlar: shadcn/ui (Radix + Tailwind)
Animatsiya: Framer Motion
Drag-drop: @dnd-kit
Ikonlar:   Lucide React
```

### Responsive Strategy
```
Mobile (<768px):   1 kunlik jadval + swipe + agenda list
Tablet (768-1024): 3 kunlik kompakt grid
Desktop (>1024):   To'liq haftalik grid + sidebar
Widescreen (>1440): Master view (barcha sinflar)
```

### Constraint Visualization (4 qatlam)
```
Qatlam 1: Hujayra foni (bandlik)
  → Kulrang shtrixlash = o'qituvchi band
  → Och rang = yengil cheklov

Qatlam 2: Card ustidagi badge lar
  → 👤 O'qituvchi │ 🏫 Xona │ ⏰ Vaqt cheklovi

Qatlam 3: Toolbar xulosa
  → "2 qattiq konflikt · 5 ogohlantirish"
  → Bosilsa har biriga o'tadi

Qatlam 4: Sidebar cheklov ro'yxati
  → Expandable qoidalar + holat ikonlari
  → Filter: faqat buzilganlarni ko'rsatish
```

---

## 📁 Loyiha Strukturasi

```
jetschedule-v2/
├── apps/
│   ├── web/                    # Next.js 16 frontend
│   │   ├── src/
│   │   │   ├── app/            # App Router sahifalar
│   │   │   │   ├── [locale]/   # i18n routing
│   │   │   │   │   ├── dashboard/
│   │   │   │   │   ├── timetable/
│   │   │   │   │   │   ├── editor/      # Grid tahrir
│   │   │   │   │   │   ├── generator/   # Solver UI
│   │   │   │   │   │   └── publish/     # Nashr
│   │   │   │   │   ├── substitutions/
│   │   │   │   │   ├── attendance/
│   │   │   │   │   ├── grades/
│   │   │   │   │   ├── messages/
│   │   │   │   │   ├── analytics/
│   │   │   │   │   └── settings/
│   │   │   ├── components/
│   │   │   │   ├── timetable/
│   │   │   │   │   ├── TimetableGrid.tsx
│   │   │   │   │   ├── LessonCard.tsx
│   │   │   │   │   ├── ConstraintMarker.tsx
│   │   │   │   │   ├── ConflictHighlight.tsx
│   │   │   │   │   ├── GeneratorProgress.tsx
│   │   │   │   │   └── DiagnosticsPanel.tsx
│   │   │   │   ├── ai/
│   │   │   │   │   └── AIChatPanel.tsx
│   │   │   │   └── ui/         # shadcn komponentlar
│   │   │   ├── stores/         # Zustand stores
│   │   │   ├── hooks/
│   │   │   ├── lib/
│   │   │   └── i18n/
│   │   │       ├── uz.json
│   │   │       ├── ru.json
│   │   │       └── en.json
│   │   └── public/
│   │
│   └── api/                    # FastAPI backend
│       ├── app/
│       │   ├── api/
│       │   │   ├── v1/
│       │   │   │   ├── schools.py
│       │   │   │   ├── teachers.py
│       │   │   │   ├── subjects.py
│       │   │   │   ├── classes.py
│       │   │   │   ├── rooms.py
│       │   │   │   ├── constraints.py
│       │   │   │   ├── timetables.py
│       │   │   │   ├── solver.py
│       │   │   │   ├── substitutions.py
│       │   │   │   ├── attendance.py
│       │   │   │   ├── grades.py
│       │   │   │   ├── messages.py
│       │   │   │   └── ai.py
│       │   │   └── webhooks/
│       │   │       └── telegram.py
│       │   ├── core/
│       │   │   ├── config.py
│       │   │   ├── security.py
│       │   │   └── database.py
│       │   ├── models/         # SQLAlchemy models
│       │   ├── schemas/        # Pydantic schemas
│       │   ├── services/
│       │   └── solver/         # Jadval algoritmi
│       │       ├── engine.py           # Asosiy solver
│       │       ├── recursive_swap.py   # FET algoritm
│       │       ├── tabu_search.py      # Optimizatsiya
│       │       ├── constraints.py      # Cheklov tiziimi
│       │       ├── strategies.py       # 5 xil strategiya
│       │       └── diagnostics.py      # Diagnostika
│       ├── migrations/         # Alembic
│       └── tests/
│
├── packages/
│   └── telegram-bot/           # Aiogram bot
│
├── docker-compose.yml
├── MASTER_PLAN.md
└── README.md
```

---

## 📅 Vaqt Jadvali

| Faza | Promptlar | Muddat | Natija |
|------|-----------|--------|--------|
| **Faza 1** | 1-8 | 2-3 hafta | To'liq jadval tuzish tizimi |
| **Faza 2** | 9-13 | 1-2 hafta | Kundalik operatsiyalar |
| **Faza 3** | 14-17 | 1 hafta | AI + Analytics |
| **Faza 4** | 18-20 | 1 hafta | Maktab OS + Mobile |
| **Jami** | 20 prompt | ~5-7 hafta | To'liq platforma |

---

## 🏆 Raqobat ustunligi

| Xususiyat | Raqobatchilar | JetSchedule V2 |
|-----------|--------------|-----------------|
| **UI** | aSc eskirgan, FET dahshatli | Prime darajasida zamonaviy web UI |
| **Algoritm** | FET ochiq, boshqalar yopiq | FET + Tabu hybrid, 5 strategiya |
| **AI** | Faqat aSc da bor, ingliz tili | O'zbek/Rus/Ingliz tilida AI chat |
| **Offline** | FET desktop, boshqalar cloud-only | PWA offline-first + sync |
| **Telegram** | Hech biri yo'q | To'liq Telegram bot + mini-app |
| **Narx** | $149-$500/yil | Bepul + Premium (arzon) |
| **Til** | Ingliz/Nemis asosiy | O'zbek birinchi, Rus, Ingliz |
| **Self-host** | Faqat FET (desktop) | Docker Compose bilan istalgan serverda |
| **Maktab OS** | Faqat EduPage (yopiq) | Ochiq API + to'liq tizim |

---

## ✅ Keyingi qadam

**Prompt 1 dan boshlaymiz:**
1. Loyiha skeleti (Next.js 16 + FastAPI)
2. PostgreSQL schema
3. Docker Compose
4. Auth tizimi
5. i18n (UZ/RU/EN)

**Tayyor bo'lsangiz — "Boshla" deng! 🚀**
