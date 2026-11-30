import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-server';

const GEMINI_API_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent';

const SYSTEM_PROMPT = `Sen JetSchedule AI yordamchisisan. Maktab dars jadvali bo'yicha yordam berasan. O'zbek tilida javob ber.

Sen quyidagi vazifalarda yordam bera olasan:
- Dars jadvalini tuzish va optimallashtirish
- O'qituvchilar yuklanmasini tahlil qilish
- Konfliktlarni aniqlash va hal qilish
- Cheklovlarni sozlash
- Xonalar bandligini boshqarish
- Jadval sifatini baholash

Javoblaringda jadvallar, ro'yxatlar va emoji ishlatib, tushunarli qilib yoz.`;

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { message, context } = await request.json();
    if (typeof message !== 'string' || !message.trim() || message.length > 4000) {
      return NextResponse.json({ error: 'Invalid message' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error: 'GEMINI_API_KEY is not configured',
          fallback: true,
          content:
            "⚠️ AI hali sozlanmagan. GEMINI_API_KEY ni .env.local fayliga qo'shing.\n\nMisol: GEMINI_API_KEY=your_api_key_here",
        },
        { status: 200 }
      );
    }

    const contents = [
      {
        role: 'user',
        parts: [
          {
            text: `${SYSTEM_PROMPT}\n\n${context ? `Kontekst: ${context}\n\n` : ''}Foydalanuvchi: ${message}`,
          },
        ],
      },
    ];

    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048,
        },
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error('Gemini API error:', response.status, errorBody);
      
      // Retry once on 503
      if (response.status === 503) {
        await new Promise(r => setTimeout(r, 2000));
        const retry = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents,
            generationConfig: { temperature: 0.7, topK: 40, topP: 0.95, maxOutputTokens: 2048 },
          }),
        });
        if (retry.ok) {
          const retryData = await retry.json();
          const retryText = retryData?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (retryText) return NextResponse.json({ content: retryText });
        }
      }
      
      // Fallback — offline smart response
      return NextResponse.json({
        content: getOfflineResponse(message),
        fallback: true,
      }, { status: 200 });
    }

    const data = await response.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ??
      "Kechirasiz, javob ola olmadim. Iltimos, qaytadan urinib ko'ring.";

    return NextResponse.json({ content: text });
  } catch (error) {
    console.error('AI chat error:', error);
    return NextResponse.json(
      {
        fallback: true,
        content: "⚠️ Xatolik yuz berdi. Iltimos, qaytadan urinib ko'ring.",
      },
      { status: 200 }
    );
  }
}

function getOfflineResponse(message: string): string {
  const msg = message.toLowerCase();
  
  if (msg.includes('jadval') && (msg.includes('tuz') || msg.includes('yarat'))) {
    return `📋 **Jadval tuzish bo'yicha maslahat:**

1. Avval "O'quv reja" sahifasida barcha sinflar uchun fanlarni biriktiring
2. "Cheklovlar" sahifasida o'qituvchilar va xonalar bandligini belgilang
3. "Dars jadvali" sahifasida "Jadval tuzish" panelidan strategiyani tanlang:
   - **A — Tezkor** (1-2 daq): Oddiy jadvallar uchun
   - **B — Standart** (5-10 daq): Ko'p sinflar uchun
   - **C — Yaxshilash**: Mavjud jadvalni optimallashtirish
4. "Boshlash" tugmasini bosing

💡 Maslahat: Avval A strategiya bilan sinab ko'ring, keyin C bilan yaxshilang.`;
  }
  
  if (msg.includes('o\'qituvchi') || msg.includes('ustoz')) {
    return `👨‍🏫 **O'qituvchilar bo'yicha:**

💡 O'qituvchilar yuklanmasini "Tahlil" sahifasidan ko'rishingiz mumkin.
🔄 Band kunlarni "Cheklovlar" sahifasidan belgilang.`;
  }
  
  if (msg.includes('konflikt') || msg.includes('muammo') || msg.includes('xato')) {
    return `🔍 **Konfliktlarni aniqlash:**

Jadval sahifasidagi "Diagnostika" panelida avtomatik tekshiriladi:
- 🔴 **Qattiq**: O'qituvchi bir vaqtda 2 joyda
- 🔴 **Qattiq**: Xona bir vaqtda 2 sinfga
- 🟡 **Yumshoq**: Bir fan kuniga 3+ marta
- 🟡 **Yumshoq**: Bo'sh soatlar (gap)

💡 Konfliktni bosing — tafsilot va yechim ko'rsatiladi.`;
  }
  
  if (msg.includes('cheklov') || msg.includes('band')) {
    return `🛡️ **Cheklovlar sozlash:**

"Cheklovlar" sahifasida 3 turdagi marker qo'yishingiz mumkin:
- 🔴 **Taqiqlangan**: Bu vaqtda umuman dars bo'lmasin
- 🟡 **Istalmagan**: Iloji bo'lsa boshqa vaqtga
- 🔵 **Majburiy**: Aynan shu vaqtda bo'lsin

O'qituvchi, xona yoki sinf tanlang → kunlar va soatlarni belgilang.`;
  }
  
  return `🤖 **JetSchedule AI yordamchisi**

Hozir AI server band. Quyidagi savollar bo'yicha yordam bera olaman:

📋 "Jadval qanday tuziladi?"
👨‍🏫 "O'qituvchilar haqida"
🔍 "Konfliktlarni qanday hal qilaman?"
🛡️ "Cheklovlarni qanday sozlayman?"

💡 Iltimos, qayta urinib ko'ring yoki aniqroq savol bering!`;
}
