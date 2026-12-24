import { state, escapeHtml, saveState, showToast } from '../state.js';

export function renderProgressPage(container, onGlobalRefresh) {
  const hist = Array.isArray(state.goals.weightHistory) ? state.goals.weightHistory : [];
  const startW = Number(state.goals.startWeight || 0);
  const latestW = Number(state.goals.latestWeight || startW);
  const targetW = Number(state.goals.targetWeight || 0);

  const pts = hist.length >= 2 ? hist : [{ date: 'Start', weight: startW }, { date: 'Current', weight: latestW }];
  const vals = pts.map(p => Number(p.weight || latestW));
  const minPlot = Math.min(...vals, targetW || Infinity) - 2;
  const maxPlot = Math.max(...vals, startW || -Infinity) + 2;
  const span = Math.max(1, maxPlot - minPlot);
  const coords = pts.map((p, i) => ({
    x: 40 + (i / Math.max(1, pts.length - 1)) * 560,
    y: 24 + ((maxPlot - Number(p.weight)) / span) * 135,
    weight: Number(p.weight).toFixed(1),
    date: String(p.date || '').slice(5)
  }));

  container.innerHTML = `
    <div class="space-y-5">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section class="lg:col-span-8 glass-panel rounded-2xl p-5 space-y-4">
          <h3 class="text-lg font-extrabold text-slate-900">Bodyweight Trend</h3>
          <div class="rounded-xl bg-slate-50 border border-slate-200 p-3 overflow-x-auto">
            <svg viewBox="0 0 640 185" class="w-full h-44 min-w-[320px]">
              <polyline fill="none" stroke="#dc2626" stroke-width="3" points="${coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')}" />
              ${coords.map(c => `
                <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="#dc2626" stroke="#fff" stroke-width="2" />
                <text x="${c.x.toFixed(1)}" y="${Math.max(12, c.y - 9).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700">${c.weight}</text>
                <text x="${c.x.toFixed(1)}" y="178" text-anchor="middle" fill="#64748b" font-size="10">${escapeHtml(c.date)}</text>
              `).join('')}
            </svg>
          </div>
          <div class="space-y-1.5 max-h-48 overflow-y-auto custom-scroll">
            ${[...hist].reverse().map(entry => `
              <div class="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs">
                <span class="font-bold text-slate-700">${escapeHtml(entry.date)}</span>
                <div class="flex items-center gap-2">
                  <span class="font-extrabold text-slate-900">${Number(entry.weight).toFixed(1)} lbs</span>
                  <button type="button" data-del-wh="${escapeHtml(entry.id)}" class="px-2 py-0.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[10px] font-extrabold cursor-pointer">Remove</button>
                </div>
              </div>
            `).join('')}
          </div>
        </section>

        <section class="lg:col-span-4 glass-panel rounded-2xl p-5 space-y-3">
          <h3 class="text-base font-extrabold text-slate-900">Log Weigh-In</h3>
          <form id="weightForm" class="space-y-3">
            <input id="weightVal" type="number" step="0.1" required placeholder="${latestW.toFixed(1)}" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <input id="weightDate" type="date" value="${new Date().toISOString().slice(0, 10)}" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <button type="submit" class="btn-primary-neon w-full py-2.5 rounded-xl text-xs cursor-pointer">Save Weigh-In</button>
          </form>
        </section>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section class="glass-panel rounded-2xl p-5 space-y-2.5">
          <h3 class="text-base font-extrabold text-slate-900">Workout History (${state.history.length})</h3>
          ${state.history.map((h, i) => `
            <div class="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs flex items-center justify-between gap-2">
              <div><div class="font-extrabold">${escapeHtml(h.title)}</div><div class="text-slate-600">${escapeHtml(h.summary)}</div></div>
              <button type="button" data-del-wo="${i}" class="px-2 py-1 rounded-lg bg-red-50 text-red-700 text-[10px] font-extrabold cursor-pointer">Remove</button>
            </div>
          `).join('')}
        </section>
        <section class="glass-panel rounded-2xl p-5 space-y-2.5">
          <h3 class="text-base font-extrabold text-slate-900">Macro History (${state.nutrition.macroHistory.length})</h3>
          ${state.nutrition.macroHistory.map((m, i) => `
            <div class="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs flex items-center justify-between gap-2">
              <div><div class="font-extrabold">${escapeHtml(m.dayLabel)} · ${escapeHtml(m.date)}</div><div class="text-slate-600">${m.kcal} kcal · ${m.protein}g P · ${m.carbs}g C · ${m.fat}g F</div></div>
              <button type="button" data-del-mac="${i}" class="px-2 py-1 rounded-lg bg-red-50 text-red-700 text-[10px] font-extrabold cursor-pointer">Remove</button>
            </div>
          `).join('')}
        </section>
      </div>
    </div>
  `;

  container.querySelector('#weightForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const w = parseFloat(container.querySelector('#weightVal')?.value || '0');
    const d = container.querySelector('#weightDate')?.value || new Date().toISOString().slice(0, 10);
    if (!w) return;
    state.goals.weightHistory.push({ id: `wh-${Date.now()}`, date: d, weight: w });
    state.goals.latestWeight = w;
    saveState();
    onGlobalRefresh();
    showToast(`Logged ${w.toFixed(1)} lbs!`);
  });

  container.querySelectorAll('[data-del-wh]').forEach(btn => btn.addEventListener('click', () => {
    const id = btn.getAttribute('data-del-wh');
    state.goals.weightHistory = state.goals.weightHistory.filter(x => x.id !== id);
    if (state.goals.weightHistory.length) state.goals.latestWeight = state.goals.weightHistory.at(-1).weight;
    saveState();
    onGlobalRefresh();
  }));
  container.querySelectorAll('[data-del-wo]').forEach(btn => btn.addEventListener('click', () => {
    state.history.splice(Number(btn.getAttribute('data-del-wo')), 1);
    saveState();
    onGlobalRefresh();
  }));
  container.querySelectorAll('[data-del-mac]').forEach(btn => btn.addEventListener('click', () => {
    state.nutrition.macroHistory.splice(Number(btn.getAttribute('data-del-mac')), 1);
    saveState();
    onGlobalRefresh();
  }));
}
