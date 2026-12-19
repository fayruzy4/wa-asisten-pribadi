// src/utils/whatsapp.js
// Pengirim pesan teks lewat WhatsApp Cloud API.

const MAX_LEN = 4000; // batas WhatsApp 4096 karakter, sisakan sedikit ruang

// Pecah teks panjang di batas baris/spasi supaya tidak terpotong di tengah kata.
function splitText(text, max = MAX_LEN) {
  const chunks = [];
  let rest = text;

  while (rest.length > max) {
    let cut = rest.lastIndexOf('\n', max);
    if (cut < max * 0.5) cut = rest.lastIndexOf(' ', max);
    if (cut < max * 0.5) cut = max;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

async function sendTextMessage(to, text) {
  const url = `https://graph.facebook.com/v21.0/${process.env.PHONE_NUMBER_ID}/messages`;

  for (const chunk of splitText(text)) {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'text',
        text: { preview_url: false, body: chunk },
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`WhatsApp API ${res.status}: ${detail}`);
    }
  }
}

module.exports = { sendTextMessage };
