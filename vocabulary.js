// vocabulary.js

import { supabase } from './supabase.js';

/**
 * Ambil semua kosakata dari tabel "vocabulary"
 * Struktur tabel:
 *   id, word (text), translation (text), emoji (text), category (text)
 */
async function fetchVocabulary() {
  const loadingEl = document.getElementById('loading');
  const errorEl   = document.getElementById('error-msg');

  try {
    loadingEl.style.display = 'block';

    const { data, error } = await supabase
      .from('vocabulary')
      .select('*')
      .order('id', { ascending: true });

    if (error) throw error;

    console.log('Vocabulary loaded:', data);
    renderWordCards(data); // tampilkan ke UI

  } catch (err) {
    errorEl.textContent = '? Gagal memuat kosakata: ' + err.message;
    errorEl.style.display = 'block';
  } finally {
    loadingEl.style.display = 'none';
  }
}

/** Ambil kosakata berdasarkan kategori tertentu */
async function fetchVocabularyByCategory(category) {
  const { data, error } = await supabase
    .from('vocabulary')
    .select('id, word, translation, emoji')
    .eq('category', category)
    .limit(10);

  if (error) {
    console.error('Error fetching by category:', error.message);
    return [];
  }

  return data;
}

/** Render kartu kata ke DOM */
function renderWordCards(words) {
  const grid = document.getElementById('word-grid');
  grid.innerHTML = '';

  if (!words || words.length === 0) {
    grid.innerHTML = '<p>Tidak ada kata ditemukan.</p>';
    return;
  }

  words.forEach(item => {
    const card = document.createElement('div');
    card.className = 'word-card';
    card.innerHTML = `
      <div class="word-emoji">${item.emoji}</div>
      <div class="word-name">${item.word}</div>
      <div class="word-translation">${item.translation}</div>
      <button class="word-play-btn" onclick="speakWord('${item.word}', this)">?? Play</button>
    `;
    grid.appendChild(card);
  });
}

// Panggil saat halaman Learn dibuka
fetchVocabulary();