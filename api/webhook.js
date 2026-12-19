// api/webhook.js
// Pintu masuk utama dari Meta (WhatsApp Cloud API).
const { handleIncoming } = require('../src/switchboard');

module.exports = async (req, res) => {
  // ---- 1) Verifikasi webhook (GET) ----
  if (req.method === 'GET') {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && token === process.env.VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.status(403).send('Forbidden');
  }

  // ---- 2) Terima pesan (POST) ----
  if (req.method === 'POST') {
    try {
      const body = req.body || {};

      for (const entry of body.entry || []) {
        for (const change of entry.changes || []) {
          const value = change.value || {};

          // Hanya proses value.messages.
          // Notifikasi status (sent/delivered/read) ada di value.statuses
          // dan sengaja diabaikan agar tidak terjadi looping.
          for (const m of value.messages || []) {
            if (m.type === 'reaction') continue; // abaikan reaksi emoji

            // Di serverless, proses HARUS selesai sebelum res dikirim,
            // kalau tidak fungsi bisa dihentikan Vercel di tengah jalan.
            await handleIncoming({
              from: m.from,
              type: m.type,
              text: m.text ? m.text.body : '',
              messageId: m.id,
            });
          }
        }
      }
    } catch (err) {
      console.error('[webhook] Error:', err);
    }

    // Selalu balas 200 supaya Meta tidak mengirim ulang event yang sama.
    return res.status(200).send('EVENT_RECEIVED');
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).send('Method Not Allowed');
};
