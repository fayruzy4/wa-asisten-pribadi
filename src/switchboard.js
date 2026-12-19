// src/switchboard.js
// PUSAT SAKLAR: atur fitur mana yang aktif dan ke mana pesan diarahkan.
const ai = require('./features/ai');
const reset = require('./features/reset');
const { sendTextMessage } = require('./utils/whatsapp');

// ===== SAKLAR FITUR (true = ON, false = OFF) =====
const FEATURES = {
  ai: true,
  reset: true,
};

// Daftar penangan fitur.
const HANDLERS = {
  ai: ai.run,
  reset: reset.run,
};

// Perintah berawalan "/" -> nama fitur.
const COMMANDS = {
  '/reset': 'reset',
};

// Pesan bebas (bukan perintah) diteruskan ke fitur ini.
const FALLBACK_FEATURE = 'ai';

// Cara menambah fitur baru:
// 1) buat file di src/features/namafitur.js yang meng-export { run }
// 2) daftarkan di FEATURES, HANDLERS, dan (kalau pakai perintah) COMMANDS

async function dispatch(ctx) {
  const { text } = ctx;
  let featureName = FALLBACK_FEATURE;
  let args = text;

  if (text.startsWith('/')) {
    const [cmd, ...rest] = text.split(/\s+/);
    const name = COMMANDS[cmd.toLowerCase()];

    if (!name) {
      const tersedia = Object.keys(COMMANDS)
        .filter((c) => FEATURES[COMMANDS[c]])
        .join(', ');
      return `Mohon maaf, perintah tidak dikenali. Perintah yang tersedia: ${tersedia || '-'}`;
    }
    featureName = name;
    args = rest.join(' ');
  }

  if (!FEATURES[featureName]) {
    return 'Mohon maaf, fitur ini sedang dinonaktifkan.';
  }

  return HANDLERS[featureName]({ ...ctx, args });
}

async function handleIncoming(msg) {
  const from = msg.from;
  const text = (msg.text || '').trim();

  try {
    let reply;

    if (msg.type !== 'text' || !text) {
      reply = 'Mohon maaf, saat ini saya hanya dapat memproses pesan teks.';
    } else {
      reply = await dispatch({ from, text, messageId: msg.messageId });
    }

    if (reply) await sendTextMessage(from, reply);
  } catch (err) {
    console.error('[switchboard] Error:', err);
    try {
      await sendTextMessage(
        from,
        'Mohon maaf, sedang terjadi kendala. Silakan coba kembali beberapa saat lagi.'
      );
    } catch (e) {
      console.error('[switchboard] Gagal mengirim pesan kendala:', e);
    }
  }
}

module.exports = { handleIncoming };
