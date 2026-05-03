// supabase.js
const supabaseUrl = 'https://MASUKKAN-PROJECT-URL.supabase.co';
const supabaseAnonKey = 'MASUKKAN-ANON-KEY-KAMU-DI-SINI';

const supabase = Supabase.createClient(supabaseUrl, supabaseAnonKey);

window.supabase = supabase;   // agar bisa dipakai di script.js