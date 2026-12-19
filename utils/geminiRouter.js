// src/utils/geminiRouter.js
// Router rotasi multi-API key Gemini.
// Key diambil dari process.env.GEMINI_KEYS (dipisah koma).
// Jika key ke-1 kena limit (429) atau error lain, otomatis coba key ke-2, ke-3, dst.
// Error hanya dicatat di log server, tidak pernah dikirim ke pengguna WhatsApp.

const DEFAULT_MODEL = 'gemini-3.5-flash'; // bisa diganti lewat env GEMINI_MODEL
const TIMEOUT_MS = 20000; // batas waktu per key

function getKeys() {
  return (process.env.GEMINI_KEYS || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
}

async function callGemini(key, body) {
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key, // lewat header agar key tidak muncul di URL/log
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }

    const data = await res.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    const text = parts.map((p) => p.text || '').join('').trim();

    if (!text) throw new Error('Respons kosong dari Gemini');
    return text;
  } finally {
    clearTimeout(timer);
  }
}

async function generateContent({ systemInstruction, contents }) {
  const keys = getKeys();
  if (!keys.length) throw new Error('GEMINI_KEYS belum diisi');

  const body = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents,
    generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
  };

  for (let i = 0; i < keys.length; i++) {
    try {
      return await callGemini(keys[i], body);
    } catch (err) {
      // Diam-diam: hanya log di server, lalu lanjut ke key berikutnya.
      console.warn(
        `[geminiRouter] Key #${i + 1} gagal (${err.status || err.name}: ${err.message}). Mencoba key berikutnya...`
      );
    }
  }

  throw new Error('Semua API key Gemini gagal digunakan');
}

module.exports = { generateContent };
