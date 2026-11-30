import { getClientIp, readJson, sendJson } from '../lib/server/http.js';

const recipient = 'erlanggapratama.dev@gmail.com';
const ipLastSent = new Map();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function clearContactRateLimits() {
  ipLastSent.clear();
}

export default async function contact(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { status: 'error', message: 'Metode tidak didukung.' }, { Allow: 'POST' });
  }

  let body;
  try {
    body = await readJson(req);
  } catch (error) {
    const tooLarge = error.message === 'BODY_TOO_LARGE';
    return sendJson(res, tooLarge ? 413 : 400, {
      status: 'error',
      message: tooLarge ? 'Pesan terlalu besar.' : 'Format permintaan tidak valid.',
    });
  }

  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (typeof body.website === 'string' && body.website.trim()) {
    return sendJson(res, 200, { status: 'ok', message: 'Pesan berhasil dikirim.' });
  }
  if (!name || name.length > 100 || !emailPattern.test(email) || email.length > 254 || !message || message.length > 5000) {
    return sendJson(res, 400, {
      status: 'error',
      message: 'Periksa kembali nama, alamat email, dan pesan. Pesan maksimal 5.000 karakter.',
    });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!apiKey || !from) {
    return sendJson(res, 503, {
      status: 'error',
      code: 'EMAIL_NOT_CONFIGURED',
      message: 'Pengiriman pesan belum dikonfigurasi. Silakan hubungi saya lewat email.',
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
      message: 'Tunggu sebentar sebelum mengirim pesan lagi.',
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
        subject: `Pesan portofolio dari ${name}`,
        text: `Nama: ${name}\nEmail: ${email}\n\n${message}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!providerResponse.ok) {
      console.error('Resend rejected contact message:', providerResponse.status);
      return sendJson(res, 502, {
        status: 'error',
        message: 'Pesan belum berhasil dikirim. Coba lagi beberapa saat lagi.',
      });
    }
    ipLastSent.set(ip, Date.now());
    return sendJson(res, 200, { status: 'ok', message: 'Pesan berhasil dikirim.' });
  } catch (error) {
    console.error('Contact message request failed:', error);
    return sendJson(res, 502, {
      status: 'error',
      message: 'Pesan belum berhasil dikirim. Coba lagi beberapa saat lagi.',
    });
  }
}
