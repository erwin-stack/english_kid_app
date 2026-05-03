/* ============================================================
   Funglish – Learn English!  |  script.js
   ============================================================ */

// ── Supabase Init ─────────────────────────────────────────────
// PENTING: Pastikan index.html pakai <script type="module" src="script.js">
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

const SUPABASE_URL = 'https://xxxxxx.supabase.co';  // ← ganti dengan URL project kamu
const SUPABASE_KEY = 'your-anon-public-key';         // ← ganti dengan anon key kamu

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ── Word Data (fallback jika Supabase gagal) ──────────────────
// Diubah dari const → let agar bisa ditimpa data dari Supabase
let WORDS = [
  { word: 'Apple',      translation: 'Apel',      emoji: '🍎' },
  { word: 'Ball',       translation: 'Bola',       emoji: '⚽' },
  { word: 'Cat',        translation: 'Kucing',     emoji: '🐱' },
  { word: 'Dog',        translation: 'Anjing',     emoji: '🐶' },
  { word: 'Elephant',   translation: 'Gajah',      emoji: '🐘' },
  { word: 'Fish',       translation: 'Ikan',       emoji: '🐟' },
  { word: 'Giraffe',    translation: 'Jerapah',    emoji: '🦒' },
  { word: 'House',      translation: 'Rumah',      emoji: '🏠' },
  { word: 'Ice Cream',  translation: 'Es Krim',    emoji: '🍦' },
  { word: 'Jump',       translation: 'Melompat',   emoji: '🏃' },
];

// ── Supabase: Load Vocabulary ─────────────────────────────────
async function loadVocabulary() {
  const { data, error } = await supabase
    .from('vocabulary')
    .select('word, translation, emoji')
    .order('id', { ascending: true })
    .limit(10);

  if (error) {
    // Gagal → pakai data lokal, app tetap jalan
    console.warn('Supabase vocabulary error, pakai data lokal:', error.message);
    return;
  }

  if (data && data.length > 0) {
    WORDS = data;  // timpa fallback dengan data Supabase
    console.log(`✅ ${WORDS.length} kata dimuat dari Supabase`);
  }
}

// ── Supabase: Save Quiz Score ─────────────────────────────────
async function saveQuizScore(score, total) {
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    console.warn('Tidak ada sesi aktif, skor tidak disimpan.');
    return;
  }

  const { error } = await supabase
    .from('user_progress')
    .insert({
      user_id:         user.id,
      score:           score,
      total_questions: total,
      played_at:       new Date().toISOString(),
    });

  if (error) {
    console.error('Gagal simpan skor:', error.message);
    showToast('❌ Skor gagal disimpan', 'wrong-toast');
    return;
  }

  showToast('✅ Skor tersimpan!', 'correct-toast');
  console.log(`✅ Skor disimpan: ${score}/${total}`);
}

// ── Supabase Auth: Login Anonymous ────────────────────────────
async function initAuth() {
  const { data: { session } } = await supabase.auth.getSession();

  if (session?.user) {
    console.log('✅ Sesi aktif ditemukan:', session.user.id);
    return;
  }

  const { data, error } = await supabase.auth.signInAnonymously();

  if (error) {
    console.error('Anonymous login gagal:', error.message);
    return;
  }

  console.log('✅ Login anonymous berhasil, user id:', data.user.id);
}

// ── App Entry Point ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await initAuth();
  await loadVocabulary();
});

// ── Screen Navigation ─────────────────────────────────────────
function goTo(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(screenId).classList.add('active');

  if (screenId === 'screen-learn') buildWordGrid();
  if (screenId === 'screen-quiz')  startQuiz();
}

window.goTo = goTo;

// ── Speak a word (Web Speech API) ─────────────────────────────
function speakWord(word, btn) {
  if (!('speechSynthesis' in window)) {
    showToast('🔇 Browser tidak mendukung suara!', 'wrong-toast');
    return;
  }

  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(word);
  utt.lang  = 'en-US';
  utt.rate  = 0.85;
  utt.pitch = 1.2;

  btn.classList.add('playing');
  btn.textContent = '🔊 Playing…';
  utt.onend = () => {
    btn.classList.remove('playing');
    btn.innerHTML = '🔊 Play';
  };
  window.speechSynthesis.speak(utt);
}

window.speakWord = speakWord;

// ── Learn Screen ──────────────────────────────────────────────
function buildWordGrid() {
  const grid = document.getElementById('word-grid');
  grid.innerHTML = '';

  WORDS.forEach((item, idx) => {
    const card = document.createElement('div');
    card.className = 'word-card';
    card.style.animationDelay = `${idx * 0.06}s`;
    card.innerHTML = `
      <div class="word-emoji">${item.emoji}</div>
      <div class="word-name">${item.word}</div>
      <div class="word-translation">${item.translation}</div>
      <button class="word-play-btn" onclick="speakWord('${item.word}', this)">🔊 Play</button>
    `;
    grid.appendChild(card);
  });
}

// ── Quiz Logic ────────────────────────────────────────────────
let quizQueue = [];
let currentQ  = 0;
let score     = 0;
let answered  = false;

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

function startQuiz() {
  quizQueue = shuffle(WORDS);
  currentQ  = 0;
  score     = 0;
  answered  = false;

  document.getElementById('score-display').textContent    = 0;
  document.getElementById('quiz-result').style.display   = 'none';
  document.getElementById('quiz-card').style.display     = 'flex';
  document.querySelector('.quiz-wrap').style.display     = 'flex';

  showQuestion();
}

window.startQuiz = startQuiz;

function showQuestion() {
  if (currentQ >= quizQueue.length) {
    showResult();
    return;
  }

  answered = false;
  const item = quizQueue[currentQ];

  const pct = (currentQ / quizQueue.length) * 100;
  document.getElementById('progress-fill').style.width = `${pct}%`;
  document.getElementById('progress-text').textContent = `${currentQ + 1} / ${quizQueue.length}`;

  document.getElementById('quiz-emoji').textContent    = item.emoji;
  document.getElementById('quiz-question').textContent = 'What is this called in English?';

  const wrongPool = WORDS.filter(w => w.word !== item.word);
  const wrongs    = shuffle(wrongPool).slice(0, 3);
  const options   = shuffle([item, ...wrongs]);

  const container = document.getElementById('quiz-options');
  container.innerHTML = '';
  options.forEach(opt => {
    const btn       = document.createElement('button');
    btn.className   = 'opt-btn';
    btn.textContent = opt.word;
    btn.onclick     = () => checkAnswer(btn, opt.word, item.word);
    container.appendChild(btn);
  });

  const card = document.getElementById('quiz-card');
  card.style.animation = 'none';
  void card.offsetWidth;
  card.style.animation = 'fadeIn 0.35s ease';
}

function checkAnswer(btn, chosen, correct) {
  if (answered) return;
  answered = true;

  const allBtns = document.querySelectorAll('.opt-btn');
  allBtns.forEach(b => b.disabled = true);

  if (chosen === correct) {
    btn.classList.add('correct');
    score++;
    document.getElementById('score-display').textContent = score;
    showToast('🎉 Correct! Great job!', 'correct-toast');
    speakWithFeedback(correct);
  } else {
    btn.classList.add('wrong');
    allBtns.forEach(b => { if (b.textContent === correct) b.classList.add('correct'); });
    showToast(`❌ Oops! It's "${correct}"`, 'wrong-toast');
  }

  setTimeout(() => {
    currentQ++;
    showQuestion();
  }, 1600);
}

function speakWithFeedback(word) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(word);
  utt.lang  = 'en-US';
  utt.rate  = 0.85;
  utt.pitch = 1.2;
  window.speechSynthesis.speak(utt);
}

// ── Result ────────────────────────────────────────────────────
async function showResult() {
  document.getElementById('quiz-card').style.display   = 'none';
  document.querySelector('.quiz-wrap').style.display   = 'none';
  document.getElementById('quiz-result').style.display = 'flex';

  const total = quizQueue.length;
  const pct   = score / total;
  let emoji, title, starCount;

  if (pct === 1)       { emoji = '🏆'; title = 'PERFECT!';     starCount = 5; }
  else if (pct >= 0.8) { emoji = '🎉'; title = 'Excellent!';   starCount = 4; }
  else if (pct >= 0.6) { emoji = '😊'; title = 'Good Job!';    starCount = 3; }
  else if (pct >= 0.4) { emoji = '💪'; title = 'Keep Trying!'; starCount = 2; }
  else                 { emoji = '📚'; title = 'Study More!';  starCount = 1; }

  document.getElementById('result-emoji').textContent = emoji;
  document.getElementById('result-title').textContent = title;
  document.getElementById('result-score').textContent = `You got ${score} out of ${total}!`;
  document.getElementById('result-stars').textContent = '⭐'.repeat(starCount) + '☆'.repeat(5 - starCount);

  document.getElementById('progress-fill').style.width = '100%';
  document.getElementById('progress-text').textContent = `${total} / ${total}`;

  if ('speechSynthesis' in window) {
    const msg  = new SpeechSynthesisUtterance(`${title} You got ${score} out of ${total}!`);
    msg.lang   = 'en-US';
    msg.rate   = 0.9;
    setTimeout(() => window.speechSynthesis.speak(msg), 500);
  }

  // Simpan skor ke Supabase (di luar blok if speechSynthesis — selalu jalan)
  await saveQuizScore(score, total);
}

// ── Toast Notification ────────────────────────────────────────
let toastTimer = null;

function showToast(msg, cls) {
  let t = document.querySelector('.toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.className   = `toast ${cls || ''}`;
  void t.offsetWidth;
  t.classList.add('show');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1400);
}
