"""JetSchedule V2 Telegram Bot (aiogram 3.x)."""

import os
import asyncio
from datetime import datetime

from aiogram import Bot, Dispatcher, Router, F
from aiogram.types import (
    Message,
    CallbackQuery,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    WebAppInfo,
)
from aiogram.filters import Command
from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN = os.getenv("BOT_TOKEN", "")
WEB_APP_URL = os.getenv("WEB_APP_URL", "https://jetschedule.uz")

router = Router()


def main_keyboard() -> InlineKeyboardMarkup:
    """Build the main menu inline keyboard."""
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text="📅 Jadval",
                    web_app=WebAppInfo(url=f"{WEB_APP_URL}/uz/dashboard/timetable"),
                ),
                InlineKeyboardButton(
                    text="📋 Davomat",
                    web_app=WebAppInfo(url=f"{WEB_APP_URL}/uz/dashboard/attendance"),
                ),
            ],
            [
                InlineKeyboardButton(text="📊 Baholar", callback_data="grades"),
                InlineKeyboardButton(text="🔄 Almashtirishlar", callback_data="substitutions"),
            ],
            [
                InlineKeyboardButton(text="⚙️ Sozlamalar", callback_data="settings"),
            ],
        ]
    )


@router.message(Command("start"))
async def cmd_start(message: Message) -> None:
    await message.answer(
        "👋 <b>JetSchedule V2</b> ga xush kelibsiz!\n\n"
        "Quyidagi tugmalardan birini tanlang:",
        reply_markup=main_keyboard(),
        parse_mode="HTML",
    )


@router.message(Command("jadval"))
async def cmd_jadval(message: Message) -> None:
    today = datetime.now().strftime("%d.%m.%Y")
    text = (
        f"📅 <b>Bugungi jadval</b> — {today}\n\n"
        "1️⃣ 08:00 – 08:45  Matematika (Kabinetov A.)\n"
        "2️⃣ 09:00 – 09:45  Fizika (Rahimov B.)\n"
        "3️⃣ 10:00 – 10:45  Ingliz tili (Karimova S.)\n"
        "4️⃣ 11:00 – 11:45  Tarix (Aliyev D.)\n"
        "5️⃣ 12:00 – 12:45  Informatika (Toshmatov E.)\n"
        "6️⃣ 13:00 – 13:45  Jismoniy tarbiya (Hasanov F.)"
    )
    await message.answer(text, parse_mode="HTML")


@router.message(Command("davomat"))
async def cmd_davomat(message: Message) -> None:
    text = (
        "📋 <b>Davomat statistikasi</b>\n\n"
        "✅ Kelgan kunlar: 45\n"
        "❌ Kelmagan kunlar: 3\n"
        "⚠️ Kechikkan kunlar: 2\n"
        "📊 Davomat foizi: 90%"
    )
    await message.answer(text, parse_mode="HTML")


@router.message(Command("yordam"))
async def cmd_yordam(message: Message) -> None:
    text = (
        "ℹ️ <b>Yordam</b>\n\n"
        "/start — Asosiy menyu\n"
        "/jadval — Bugungi dars jadvali\n"
        "/davomat — Davomat statistikasi\n"
        "/yordam — Ushbu yordam xabari"
    )
    await message.answer(text, parse_mode="HTML")


@router.callback_query(F.data == "substitutions")
async def cb_substitutions(callback: CallbackQuery) -> None:
    today = datetime.now().strftime("%d.%m.%Y")
    text = (
        f"🔄 <b>Bugungi almashtirishlar</b> — {today}\n\n"
        "3-dars: Ingliz tili → O'zbek tili (Nazarova G.)\n"
        "5-dars: Informatika → Matematika (Kabinetov A.)"
    )
    await callback.message.answer(text, parse_mode="HTML")  # type: ignore[union-attr]
    await callback.answer()


@router.callback_query(F.data == "grades")
async def cb_grades(callback: CallbackQuery) -> None:
    text = (
        "📊 <b>Oxirgi baholar</b>\n\n"
        "Matematika: 5, 4, 5\n"
        "Fizika: 4, 4, 3\n"
        "Ingliz tili: 5, 5, 5\n"
        "Tarix: 4, 5, 4"
    )
    await callback.message.answer(text, parse_mode="HTML")  # type: ignore[union-attr]
    await callback.answer()


@router.callback_query(F.data == "settings")
async def cb_settings(callback: CallbackQuery) -> None:
    await callback.message.answer(  # type: ignore[union-attr]
        "⚙️ Sozlamalar hozircha ishlab chiqilmoqda.",
        parse_mode="HTML",
    )
    await callback.answer()


async def main() -> None:
    if not BOT_TOKEN:
        raise SystemExit("BOT_TOKEN environment variable is required")

    bot = Bot(token=BOT_TOKEN)
    dp = Dispatcher()
    dp.include_router(router)

    print("🚀 JetSchedule Bot ishga tushdi!")
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
