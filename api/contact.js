import { getClientIp, readJson, sendJson } from '../lib/server/http.js';

const recipient = 'erlanggapratama.dev@gmail.com';
const ipLastSent = new Map();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function clearContactRateLimits() {
  ipLastSent.clear();
}

export default async function contact(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { status: 'error', message: 'Method not allowed.' }, { Allow: 'POST' });
  }

  let body;
  try {
    body = await readJson(req);
  } catch (error) {
    const tooLarge = error.message === 'BODY_TOO_LARGE';
    return sendJson(res, tooLarge ? 413 : 400, {
      status: 'error',
      message: tooLarge ? 'Message is too large.' : 'Invalid request format.',
    });
  }

  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (typeof body.website === 'string' && body.website.trim()) {
    return sendJson(res, 200, { status: 'ok', message: 'Message sent successfully.' });
  }
  if (!name || name.length > 100 || !emailPattern.test(email) || email.length > 254 || !message || message.length > 5000) {
    return sendJson(res, 400, {
      status: 'error',
      message: 'Please check your name, email address, and message. Messages must be 5,000 characters or fewer.',
    });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!apiKey || !from) {
    return sendJson(res, 503, {
      status: 'error',
      code: 'EMAIL_NOT_CONFIGURED',
      message: 'Message delivery is not configured yet. Please contact me by email instead.',
    });
  }

  const ip = getClientIp(req);
  if (ipLastSent.size > 1000) {
    const cutoff = Date.now() - 30_000;
    for (const [knownIp, timestamp] of ipLastSent) {
      if (timestamp < cutoff) ipLastSent.delete(knownIp);
    }
  }
  const lastSent = ipLastSent.get(ip) ?? 0;
  if (Date.now() - lastSent < 30_000) {
    return sendJson(res, 429, {
      status: 'error',
      message: 'Please wait a moment before sending another message.',
    }, { 'Retry-After': '30' });
  }

  try {
    const providerResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        reply_to: email,
        subject: `Portfolio message from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!providerResponse.ok) {
      console.error('Resend rejected contact message:', providerResponse.status);
      return sendJson(res, 502, {
        status: 'error',
        message: 'Your message could not be sent. Please try again shortly.',
      });
    }
    ipLastSent.set(ip, Date.now());
    return sendJson(res, 200, { status: 'ok', message: 'Message sent successfully.' });
  } catch (error) {
    console.error('Contact message request failed:', error);
    return sendJson(res, 502, {
      status: 'error',
      message: 'Your message could not be sent. Please try again shortly.',
    });
  }
}
