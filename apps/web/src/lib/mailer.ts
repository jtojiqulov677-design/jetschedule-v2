// Sends transactional e-mail through Resend's HTTP API (https://resend.com).
// Configure RESEND_API_KEY and MAIL_FROM. Without them, e-mail is not sent:
// in development the message is printed to the server console instead.

export async function sendMail(to: string, subject: string, html: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;

  if (!apiKey || !from) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n[mail:dev] To: ${to}\nSubject: ${subject}\n${html.replace(/<[^>]+>/g, ' ')}\n`);
    } else {
      console.error('[mail] RESEND_API_KEY / MAIL_FROM are not configured; e-mail not sent');
    }
    return false;
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, html }),
  });
  if (!res.ok) console.error('[mail] send failed:', res.status, await res.text());
  return res.ok;
}
