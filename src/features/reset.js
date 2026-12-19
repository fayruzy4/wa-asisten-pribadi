// src/features/reset.js
// Perintah /reset: hapus riwayat percakapan pengguna di Supabase.
const { clearHistory } = require('../utils/supabase');

async function run({ from }) {
  await clearHistory(from);
  return 'Baik, riwayat percakapan telah saya hapus dan ingatan saya kembali bersih. Ada yang dapat saya bantu?';
}

module.exports = { run };
