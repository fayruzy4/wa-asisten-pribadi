// src/utils/supabase.js
// Penyimpanan riwayat chat per nomor HP di Supabase.
const { createClient } = require('@supabase/supabase-js');

let client = null;

function getClient() {
  if (!client) {
    client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

// Simpan satu pesan. role: 'user' atau 'model'.
async function saveMessage(phone, role, content) {
  const { error } = await getClient()
    .from('chat_history')
    .insert({ phone_number: phone, role, content });

  if (error) throw new Error(`Supabase saveMessage: ${error.message}`);
}

// Ambil N pesan terakhir, dikembalikan dari yang terlama ke terbaru.
async function getHistory(phone, limit = 20) {
  const { data, error } = await getClient()
    .from('chat_history')
    .select('role, content')
    .eq('phone_number', phone)
    .order('id', { ascending: false })
    .limit(limit);

  if (error) {
    // Kalau memori gagal dibaca, AI tetap bisa menjawab tanpa konteks.
    console.error('[supabase] getHistory error:', error.message);
    return [];
  }
  return (data || []).reverse();
}

// Hapus seluruh riwayat milik satu nomor HP.
async function clearHistory(phone) {
  const { error, count } = await getClient()
    .from('chat_history')
    .delete({ count: 'exact' })
    .eq('phone_number', phone);

  if (error) throw new Error(`Supabase clearHistory: ${error.message}`);
  return count || 0;
}

module.exports = { saveMessage, getHistory, clearHistory };
