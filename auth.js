// auth.js

import { supabase } from './supabase.js';

// -- REGISTRASI -------------------------------------------------
async function register() {
  const email    = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const msgEl    = document.getElementById('auth-msg');

  // Validasi sederhana
  if (!email || !password) {
    showMsg(msgEl, '?? Email dan password wajib diisi.', 'error');
    return;
  }
  if (password.length < 6) {
    showMsg(msgEl, '?? Password minimal 6 karakter.', 'error');
    return;
  }

  try {
    const { data, error } = await supabase.auth.signUp({ email, password });

    if (error) throw error;

    // Supabase mengirim email konfirmasi secara otomatis
    showMsg(msgEl, '?? Cek email kamu untuk konfirmasi akun!', 'success');
    console.log('Registered:', data.user?.email);

  } catch (err) {
    showMsg(msgEl, '? Registrasi gagal: ' + err.message, 'error');
  }
}

// -- LOGIN ------------------------------------------------------
async function login() {
  const email    = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const msgEl    = document.getElementById('auth-msg');

  if (!email || !password) {
    showMsg(msgEl, '?? Email dan password wajib diisi.', 'error');
    return;
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) throw error;

    showMsg(msgEl, `?? Halo, ${data.user.email}! Login berhasil.`, 'success');
    console.log('Logged in:', data.user.email);

    // Arahkan ke halaman utama setelah login
    setTimeout(() => goTo('screen-home'), 1000);

  } catch (err) {
    showMsg(msgEl, '? Login gagal: ' + err.message, 'error');
  }
}

// -- LOGOUT -----------------------------------------------------
async function logout() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error('Logout error:', error.message);
    return;
  }

  console.log('User logged out');
  goTo('screen-auth'); // kembali ke halaman login
}

// -- CEK STATUS LOGIN -------------------------------------------
/**
 * Panggil di awal app untuk cek apakah user sudah login.
 * onAuthStateChange juga menangani refresh token otomatis.
 */
function initAuth() {
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' && session) {
      console.log('Session aktif:', session.user.email);
      updateUserUI(session.user);
      goTo('screen-home');
    } else if (event === 'SIGNED_OUT') {
      console.log('User signed out');
      goTo('screen-auth');
    }
  });
}

// -- HELPER -----------------------------------------------------
function updateUserUI(user) {
  const el = document.getElementById('user-info');
  if (el) el.textContent = `?? ${user.email}`;
}

function showMsg(el, msg, type) {
  if (!el) return;
  el.textContent   = msg;
  el.style.color   = type === 'error' ? '#e05555' : '#2a9b44';
  el.style.display = 'block';
}

// Inisialisasi saat file dimuat
initAuth();