import { showToast } from './state.js';

let timerSeconds = 180;
let timerInterval = null;
let timerLabelText = 'Rest Timer (3:00)';
let isTimerMuted = false;
let sharedAudioCtx = null;

function getAudioCtx() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
  if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume().catch(() => {});
  return sharedAudioCtx;
}

export function playRestWhistle() {
  if (isTimerMuted) return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2850, now);
    osc.frequency.exponentialRampToValueAtTime(3080, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(2680, now + 0.65);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.68);
  } catch {}
}

export function getLiftRestMeta(lift) {
  const name = String(lift?.name || '').toLowerCase();
  const feel = Number(lift?.feel || 3);
  let sec = 120;
  if (/bench|squat|deadlift|press/i.test(name)) sec = 180;
  else if (/row|pulldown|rdl|curl|pushdown|fly|upright/i.test(name)) sec = 90;
  if (feel >= 4) sec += 30;
  else if (feel <= 1) sec = Math.max(45, sec - 15);
  return { sec, label: `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` };
}

export function updateScrollTimerVisibility() {
  const pill = document.getElementById('floatingScrollTimer');
  if (!pill) return;
  pill.classList.toggle('hidden', !(Boolean(timerInterval) && window.scrollY > 180));
}

export function renderTimer() {
  const m = Math.floor(timerSeconds / 60);
  const s = timerSeconds % 60;
  const formatted = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  ['restTimerDisplay', 'mobileTimerDisplay', 'floatingScrollTimerDisplay'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = formatted;
  });
  ['restTimerLabel', 'mobileTimerLabel', 'floatingScrollTimerLabel'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = timerLabelText;
  });
  const running = Boolean(timerInterval);
  const desk = document.getElementById('timerToggleBtn');
  const mob = document.getElementById('mobileTimerToggleBtn');
  const flt = document.getElementById('floatingScrollTimerToggleBtn');
  if (desk) desk.textContent = running ? 'Pause' : 'Start Timer';
  if (mob) mob.textContent = running ? 'Pause' : 'Start';
  if (flt) flt.textContent = running ? 'Pause' : 'Start';
  updateScrollTimerVisibility();
}

export function startRestCountdown(seconds, label) {
  getAudioCtx();
  if (typeof seconds === 'number' && seconds > 0) timerSeconds = seconds;
  if (label) timerLabelText = label;
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (timerSeconds > 0) {
      timerSeconds -= 1;
      renderTimer();
    } else {
      clearInterval(timerInterval);
      timerInterval = null;
      renderTimer();
      playRestWhistle();
      showToast('Rest complete — ready for next set!');
    }
  }, 1000);
  renderTimer();
}

export function bindTimerControls() {
  const toggle = () => {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      renderTimer();
    } else {
      startRestCountdown(timerSeconds > 0 ? timerSeconds : 180, timerLabelText);
    }
  };
  const reset = () => {
    clearInterval(timerInterval);
    timerInterval = null;
    timerSeconds = 180;
    timerLabelText = 'Rest Timer (3:00)';
    renderTimer();
  };
  ['timerToggleBtn', 'mobileTimerToggleBtn', 'floatingScrollTimerToggleBtn'].forEach(id =>
    document.getElementById(id)?.addEventListener('click', toggle)
  );
  ['timerResetBtn', 'mobileTimerResetBtn', 'floatingScrollTimerResetBtn'].forEach(id =>
    document.getElementById(id)?.addEventListener('click', reset)
  );
  document.getElementById('timerTestBtn')?.addEventListener('click', () => {
    playRestWhistle();
    showToast('Playing referee whistle!');
  });
  document.getElementById('timerMuteBtn')?.addEventListener('click', () => {
    isTimerMuted = !isTimerMuted;
    const btn = document.getElementById('timerMuteBtn');
    if (btn) btn.textContent = isTimerMuted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
  });
  window.addEventListener('scroll', updateScrollTimerVisibility, { passive: true });
  renderTimer();
}
