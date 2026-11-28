import { NextRequest, NextResponse } from 'next/server';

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
  try {
    const { message, context } = await request.json();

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
      return NextResponse.json(
        {
          error: 'Gemini API error',
          fallback: true,
          content: `⚠️ AI xatolik: ${response.status}. Iltimos, keyinroq urinib ko'ring.`,
        },
        { status: 200 }
      );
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
        error: 'Internal server error',
        fallback: true,
        content: "⚠️ Xatolik yuz berdi. Iltimos, qaytadan urinib ko'ring.",
      },
      { status: 200 }
    );
  }
}
