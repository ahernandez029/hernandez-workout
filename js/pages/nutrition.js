import { state, DAYS, saveState, showToast } from '../state.js';

function normalizeOcrText(rawText) {
  return String(rawText || '')
    .replace(/(\d)[,.](\d{3})/g, '$1$2')
    .replace(/[|]/g, '/')
    .replace(/\b(\d{2,3})[Oo]\b/g, '$10')
    .replace(/\b(\d)[Oo](\d{1,2})\b/g, '$10$2');
}

function parseOcrMacros(rawText, words = []) {
  const normWords = (words || []).map(w => {
    const b = w.bbox || {};
    const clean = normalizeOcrText(w.text).toLowerCase().replace(/[^a-z0-9%()./]/g, '');
    return { clean, cx: ((b.x0 || 0) + (b.x1 || 0)) / 2, cy: ((b.y0 || 0) + (b.y1 || 0)) / 2, h: Math.max(1, (b.y1 || 0) - (b.y0 || 0)) };
  }).filter(w => w.clean.length > 0);

  const parseLeadingGrams = (tok) => {
    if (!tok || tok.includes('%')) return 0;
    const m = tok.match(/^(\d{1,3})\s*g?(?:\/\d+)?$/i);
    const val = m ? Number(m[1]) : 0;
    return val >= 1 && val <= 650 ? val : 0;
  };

  const findNear = (regex) => {
    const lbl = normWords.find(w => regex.test(w.clean));
    if (!lbl) return 0;
    const hits = normWords
      .map(c => ({ val: parseLeadingGrams(c.clean), c }))
      .filter(({ val, c }) => val && c !== lbl && Math.abs(c.cy - lbl.cy) < lbl.h * 5.5 && Math.abs(c.cx - lbl.cx) < 160)
      .sort((a, b) => (Math.abs(a.c.cy - lbl.cy) + Math.abs(a.c.cx - lbl.cx) * 1.4) - (Math.abs(b.c.cy - lbl.cy) + Math.abs(b.c.cx - lbl.cx) * 1.4));
    return hits.length ? hits[0].val : 0;
  };

  const cleaned = normalizeOcrText(rawText);
  const calMatch = cleaned.match(/\b(\d{3,4})\s*(?:k?cal|ca[l1i]|calories)\b/i);
  const kcal = calMatch ? Number(calMatch[1]) : 0;
  return {
    kcal,
    carbs: findNear(/^(carbs?|carbohydrates?)$/),
    fat: findNear(/^fat$/),
    protein: findNear(/^protein$/)
  };
}

export function renderNutritionPage(container, onGlobalRefresh) {
  const dayKey = state.selectedNutritionDay || 'mon';
  const target = state.nutrition;
  const log = target.dailyLogs?.[dayKey] || { kcal: 0, carbs: 0, fat: 0, protein: 0 };
  const pct = (v, m) => m > 0 ? Math.min(100, Math.round((Number(v || 0) / m) * 100)) : 0;

  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <section class="lg:col-span-5 glass-panel rounded-2xl p-5 space-y-4">
        <div class="flex flex-wrap items-center gap-1.5">
          ${DAYS.map(d => `<button type="button" data-nut-day="${d.key}" class="px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${d.key === dayKey ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-700'}">${d.label}</button>`).join('')}
        </div>
        <h3 class="text-base font-extrabold text-slate-900">Daily Progress (${dayKey.toUpperCase()})</h3>
        ${[
          ['Calories', log.kcal, target.calories, 'kcal', 'bg-red-600'],
          ['Carbs', log.carbs, target.carbsGrams, 'g', 'bg-emerald-500'],
          ['Fat', log.fat, target.fatGrams, 'g', 'bg-slate-700'],
          ['Protein', log.protein, target.proteinGrams, 'g', 'bg-amber-500']
        ].map(([label, val, max, unit, color]) => `
          <div class="text-xs">
            <div class="flex justify-between font-bold mb-1"><span>${label}</span><span>${Number(val || 0)} / ${max} ${unit}</span></div>
            <div class="h-2.5 rounded-full bg-slate-200 overflow-hidden"><div class="h-full ${color}" style="width:${pct(val, max)}%"></div></div>
          </div>
        `).join('')}
      </section>

      <section class="lg:col-span-7 glass-panel rounded-2xl p-5 space-y-4">
        <h3 class="text-base font-extrabold text-slate-900">Log Daily Macros &amp; Screenshot OCR</h3>
        <form id="nutForm" class="space-y-4">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div><label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Calories</label><input id="nutKcal" type="number" value="${log.kcal || ''}" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Carbs (g)</label><input id="nutCarbs" type="number" value="${log.carbs || ''}" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Fat (g)</label><input id="nutFat" type="number" value="${log.fat || ''}" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Protein (g)</label><input id="nutProtein" type="number" value="${log.protein || ''}" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" /></div>
          </div>

          <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold uppercase text-red-600">MyFitnessPal Screenshot</span>
              <label class="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-600 text-white cursor-pointer">
                Upload Screenshot
                <input id="nutScreenshotInput" type="file" accept="image/*" class="hidden" />
              </label>
            </div>
            <div id="nutOcrStatus" class="hidden text-[11px] font-semibold text-red-600"></div>
          </div>

          <button type="submit" class="btn-primary-neon px-5 py-2.5 rounded-xl text-xs cursor-pointer">Save Daily Macros</button>
        </form>
      </section>
    </div>
  `;

  container.querySelectorAll('[data-nut-day]').forEach(btn => btn.addEventListener('click', () => {
    state.selectedNutritionDay = btn.getAttribute('data-nut-day');
    saveState();
    onGlobalRefresh();
  }));

  container.querySelector('#nutScreenshotInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const statusEl = container.querySelector('#nutOcrStatus');
    if (statusEl) { statusEl.textContent = 'Scanning screenshot...'; statusEl.classList.remove('hidden'); }
    const reader = new FileReader();
    reader.onload = async () => {
      if (!window.Tesseract) {
        if (statusEl) statusEl.textContent = 'OCR unavailable — enter macros manually.';
        return;
      }
      const res = await window.Tesseract.recognize(String(reader.result || ''), 'eng');
      const parsed = parseOcrMacros(res?.data?.text || '', res?.data?.words || []);
      if (parsed.kcal) container.querySelector('#nutKcal').value = parsed.kcal;
      if (parsed.carbs) container.querySelector('#nutCarbs').value = parsed.carbs;
      if (parsed.fat) container.querySelector('#nutFat').value = parsed.fat;
      if (parsed.protein) container.querySelector('#nutProtein').value = parsed.protein;
      if (statusEl) statusEl.textContent = `Detected ${parsed.kcal} kcal · ${parsed.carbs}g C · ${parsed.fat}g F · ${parsed.protein}g P`;
    };
    reader.readAsDataURL(file);
  });

  container.querySelector('#nutForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const entry = {
      kcal: Number(container.querySelector('#nutKcal')?.value || 0),
      carbs: Number(container.querySelector('#nutCarbs')?.value || 0),
      fat: Number(container.querySelector('#nutFat')?.value || 0),
      protein: Number(container.querySelector('#nutProtein')?.value || 0)
    };
    state.nutrition.dailyLogs[dayKey] = entry;
    state.nutrition.macroHistory.unshift({ id: `nut-${Date.now()}`, dayLabel: dayKey.toUpperCase(), date: 'Today', ...entry });
    saveState();
    onGlobalRefresh();
    showToast('Saved daily macros!');
  });
}
