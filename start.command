#!/bin/bash
# JetSchedule — bitta bosishda ishga tushirish (macOS).
# Finder'da shu faylni ikki marta bosing. To'xtatish: shu oynada Ctrl+C.

cd "$(dirname "$0")/apps/web" || exit 1

# Bir vaqtda faqat bitta nusxa ishlaydi (fayl ikki marta ochilib qolsa, ikkinchisi darhol chiqadi).
LOCK="$PWD/.jet-start.lock"
if ! mkdir "$LOCK" 2>/dev/null; then
  sleep 1
  if [ -f "$LOCK/pid" ] && kill -0 "$(cat "$LOCK/pid")" 2>/dev/null; then
    echo "JetSchedule boshqa oynada allaqachon ishga tushirilmoqda. Bu oynani yopishingiz mumkin."
    exit 0
  fi
  rm -rf "$LOCK"; mkdir "$LOCK" 2>/dev/null || exit 0
fi
echo $$ > "$LOCK/pid"
unlock() { rm -rf "$LOCK"; }
trap unlock EXIT INT TERM HUP

stop() { unlock; echo; echo "$1"; echo "Oynani yopish uchun Enter bosing."; read -r; exit 1; }

echo "== JetSchedule =="
command -v node >/dev/null 2>&1 || stop "Node.js topilmadi. https://nodejs.org saytidan o'rnating va qayta urinib ko'ring."

if [ ! -f .env.local ]; then
  cp .env.example .env.local
  stop "apps/web/.env.local fayli yaratildi. Unga DATABASE_URL va JWT_SECRET qiymatlarini yozing, so'ng shu faylni qayta ishga tushiring."
fi

# DATABASE_URL ni .env.local dan o'qiymiz (Prisma CLI .env.local ni o'zi o'qimaydi)
DB_URL=$(grep -E '^DATABASE_URL=' .env.local | head -1 | sed -E 's/^DATABASE_URL=//; s/^["'"'"']//; s/["'"'"']$//')
[ -n "$DB_URL" ] || stop ".env.local ichida DATABASE_URL topilmadi."
DB_HOST=$(echo "$DB_URL" | sed -E 's|^[a-z]+://([^@]*@)?([^:/?]+).*|\2|')
DB_PORT=$(echo "$DB_URL" | sed -E 's|^[a-z]+://([^@]*@)?[^:/?]+:([0-9]+).*|\2|')
case "$DB_PORT" in ''|*[!0-9]*) DB_PORT=5432 ;; esac
reachable() { nc -z -G 6 "$DB_HOST" "$1" >/dev/null 2>&1; }

echo "1/3  Kutubxonalar tekshirilmoqda (npm install)..."
npm install --no-audit --no-fund || stop "npm install bajarilmadi (internetni tekshiring)."

echo "2/3  Baza tuzilmasi yangilanmoqda (prisma db push)..."
echo "     Baza serveri: $DB_HOST"
PUSHED=no
if [ "$DB_PORT" = "6543" ]; then
  # Supabase: 6543 — transaction pooler. Tuzilmani o'zgartirish uchun avval 5432 (session) sinab ko'riladi.
  if reachable 5432; then
    DATABASE_URL="${DB_URL/:6543\//:5432/}" npx prisma db push && PUSHED=yes
  else
    echo "     5432-port ochilmadi, 6543-port orqali urinib ko'riladi..."
  fi
  if [ "$PUSHED" = no ] && reachable 6543; then
    SEP='?'; case "$DB_URL" in *\?*) SEP='&' ;; esac
    case "$DB_URL" in *pgbouncer=*) PUSH_URL="$DB_URL" ;; *) PUSH_URL="${DB_URL}${SEP}pgbouncer=true" ;; esac
    DATABASE_URL="$PUSH_URL" npx prisma db push && PUSHED=yes
  fi
else
  DATABASE_URL="$DB_URL" npx prisma db push && PUSHED=yes
fi

# ── Zaxira: masofadagi bazaga ulanib bo'lmasa, shu kompyuterdagi PostgreSQL bilan alohida lokal baza ──
# Lokal baza faqat shu loyiha uchun: apps/web/.local-db papkasida, 54329-portda, faqat localhost.
# Kompyuterdagi boshqa PostgreSQL bazalariga tegilmaydi. Skript to'xtaganda lokal baza ham to'xtaydi.
find_pg() {
  for d in "$(dirname "$(command -v pg_ctl 2>/dev/null || echo /nonexistent/x)")" \
           /opt/homebrew/opt/postgresql@*/bin /opt/homebrew/opt/postgresql/bin \
           /usr/local/opt/postgresql@*/bin /usr/local/opt/postgresql/bin \
           /Applications/Postgres.app/Contents/Versions/latest/bin /opt/homebrew/bin /usr/local/bin; do
    if [ -x "$d/initdb" ] && [ -x "$d/pg_ctl" ]; then echo "$d"; return 0; fi
  done
  return 1
}
LOCAL_DIR="$PWD/.local-db"
LOCAL_PORT=54329
LOCAL_URL="postgresql://jetschedule@localhost:$LOCAL_PORT/postgres"
LOCAL_PG=""
stop_local() { [ -n "$LOCAL_PG" ] && "$LOCAL_PG/pg_ctl" -D "$LOCAL_DIR" stop -m fast >/dev/null 2>&1; unlock; }

if [ "$PUSHED" = no ]; then
  echo
  echo "---- Tashxis ----"
  for p in 5432 6543; do
    if reachable "$p"; then echo "  $DB_HOST:$p  — port ochiq (lekin baza javob bermadi)"; else echo "  $DB_HOST:$p  — ULANIB BO'LMADI"; fi
  done
  if nc -z -G 6 registry.npmjs.org 443 >/dev/null 2>&1; then echo "  Internet — ishlayapti"; else echo "  Internet — ishlamayapti"; fi
  echo "  Node: $(node -v)"

  if LOCAL_PG=$(find_pg); then
    echo
    echo "############################################################"
    echo "#  .env.local dagi bazaga ulanib bo'lmadi.                  #"
    echo "#  Shuning uchun LOKAL baza ishlatiladi:                    #"
    echo "#    apps/web/.local-db  (faqat shu kompyuterda)            #"
    echo "#  Masofadagi bazadagi ma'lumotlar bu yerda KO'RINMAYDI.    #"
    echo "############################################################"
    if [ ! -f "$LOCAL_DIR/PG_VERSION" ]; then
      echo "     Lokal baza yaratilmoqda..."
      rm -rf "$LOCAL_DIR"   # yarim yaratilgan papka qolgan bo'lsa
      "$LOCAL_PG/initdb" -D "$LOCAL_DIR" -U jetschedule --auth=trust -E UTF8 --locale=C >/dev/null \
        || stop "Lokal bazani yaratib bo'lmadi (initdb)."
    fi
    if ! "$LOCAL_PG/pg_ctl" -D "$LOCAL_DIR" status >/dev/null 2>&1; then
      "$LOCAL_PG/pg_ctl" -D "$LOCAL_DIR" -l "$LOCAL_DIR/server.log" -w \
        -o "-p $LOCAL_PORT -c listen_addresses=localhost" start >/dev/null \
        || stop "Lokal bazani ishga tushirib bo'lmadi. Jurnal: apps/web/.local-db/server.log"
    fi
    trap stop_local EXIT INT TERM HUP
    DATABASE_URL="$LOCAL_URL" npx prisma db push || stop "Lokal bazada tuzilmani yaratib bo'lmadi."
    export DATABASE_URL="$LOCAL_URL"
    PUSHED=local
  else
    echo "  PostgreSQL bu kompyuterda topilmadi, lokal baza ishlatib bo'lmaydi."
    stop "Bazaga ulanib bo'lmadi. .env.local dagi DATABASE_URL ni tekshiring (Supabase loyihasi to'xtatilgan bo'lishi mumkin)."
  fi
fi

echo "3/3  Ilova ishga tushmoqda: http://localhost:3000"
(sleep 7; open "http://localhost:3000") &
npm run dev
