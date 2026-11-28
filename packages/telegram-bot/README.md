# JetSchedule V2 — Telegram Bot

Telegram bot for JetSchedule built with [aiogram 3.x](https://docs.aiogram.dev/).

## Setup

```bash
cd packages/telegram-bot
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill in BOT_TOKEN
```

## Run

```bash
python bot.py
```

## Commands

| Command    | Description               |
|------------|---------------------------|
| `/start`   | Main menu with buttons    |
| `/jadval`  | Today's timetable         |
| `/davomat` | Attendance statistics     |
| `/yordam`  | Help                      |

## Inline Buttons

- **Jadval** / **Davomat** — open the web app via Telegram WebApp
- **Baholar** — recent grades
- **Almashtirishlar** — today's substitutions
- **Sozlamalar** — settings (WIP)
