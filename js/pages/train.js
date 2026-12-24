import { state, DAYS, escapeHtml, saveState, showToast } from '../state.js';
import { getLiftRestMeta, startRestCountdown } from '../timer.js';

export const DAY_CATALOG_GROUPS = {
  mon: ['Chest', 'Triceps'],
  tue: ['Back', 'Biceps'],
  wed: ['Shoulders', 'Core'],
  thu: ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps'],
  fri: ['Legs', 'Core', 'Cardio & Conditioning', 'Sports & Athletic']
};

export const WORKOUT_CATALOG = {
  Chest: [
    'Flat Barbell Bench Press', 'Incline Dumbbell Press', 'Incline Barbell Press', 'Decline Barbell Bench Press',
    'Flat Dumbbell Bench Press', 'Dumbbell Chest Flyes', 'Cable Chest Flyes (Mid)', 'Low-to-High Cable Flyes',
    'Pec Deck / Machine Chest Fly', 'Chest Dips (Weighted / Bodyweight)', 'Push-Ups (Weighted / Tempo)'
  ],
  Triceps: [
    'Cable Tricep Pushdowns (Rope)', 'Straight-Bar Cable Tricep Pushdowns', 'Leaning Overhead Cable Tricep Extension',
    'Close-Grip Barbell Bench Press', 'EZ-Bar Skullcrushers', 'Dumbbell Overhead Tricep Extension',
    'Single-Arm Cable Tricep Kickback', 'Bench Dips (Weighted)', 'Diamond Push-Ups'
  ],
  Back: [
    'Lat Pulldown (Wide Overhand)', 'Lat Pulldown (Underhand / Supinated)', 'Lat Pulldown (Rope)',
    'Single-Arm Cable Pull', 'Seated Cable Row (V-Bar)', 'Single-Arm Dumbbell Row', 'Barbell Bent-Over Row',
    'Chest-Supported T-Bar / Dumbbell Row', 'Straight-Arm Cable Pulldown', 'Pull-Ups / Chin-Ups (Assisted or Weighted)',
    'Back Hyperextensions'
  ],
  Biceps: [
    'EZ-Bar Bicep Curls', 'Standing Barbell Curls', 'Incline Dumbbell Curls', 'Hammer Curls (Dumbbell / Rope)',
    'Preacher Curls (EZ-Bar / Machine)', 'Cable Bicep Curls (Straight Bar)', 'Concentration Curls', 'Reverse-Grip EZ-Bar Curls'
  ],
  Shoulders: [
    'Seated Dumbbell Shoulder Press', 'Standing Barbell Overhead Press', 'Arnold Press (Dumbbell)',
    'Machine Shoulder Press', 'Upright Rows (Barbell / Dumbbell / Cable)', 'Dumbbell Lateral Raises',
    'Cable Lateral Raises', 'Face Pulls (Rope)', 'Rear Delt Cable / Machine Flyes'
  ],
  Legs: [
    'Barbell Back Squat', 'Barbell Front Squat', 'Dumbbell Goblet Squat', 'Hack Squat Machine',
    'Romanian Deadlift (RDL)', 'Conventional Barbell Deadlift', 'Trap-Bar Deadlift', 'Leg Press',
    'Bulgarian Split Squats', 'Walking Dumbbell Lunges', 'Seated / Lying Leg Curls', 'Leg Extensions & Calf Raises'
  ],
  Core: [
    'Cable Rope Crunch', 'Hanging Knee / Leg Raises', 'Ab Wheel Rollouts', 'Decline Weighted Sit-Ups',
    'Russian Twists (Medicine Ball / Plate)', 'Pallof Press (Anti-Rotation Cable)',
    'Dead Bug / Bird-Dog Core Hold', 'Weighted Plank (Seconds)'
  ],
  'Cardio & Conditioning': [
    'Incline Treadmill Walk (12-3-30)', 'Treadmill Sprint Intervals (HIIT)', 'Assault / Air Bike Sprints',
    'Rowing Machine (500m / 2000m Intervals)', 'StairMaster Climb (Steady / Tempo)', 'Jump Rope (Speed / Double-Unders)',
    'Battle Rope Alternating Waves', 'Prowler / Sled Push & Sprint', 'Kettlebell Swings (Russian / American)',
    'Burpees & Mountain Climbers'
  ],
  'Sports & Athletic': [
    'Box Jumps (Explosive Vertical)', 'Depth Jumps & Broad Jumps', 'Lateral Skater Bounds',
    'Agility Ladder Quick-Feet Drills', 'Pro Agility 5-10-5 Shuttle Sprints', 'Rotational Medicine Ball Slams / Throws',
    'Sled Lateral Shuffle & Sprint', 'Single-Leg Hop & Stick Balance', 'Farmer Carries (Heavy Grip & Core)'
  ]
};

export function renderTrainPage(container, onGlobalRefresh) {
  const dayKey = state.selectedTrainDay || 'mon';
  const dayMeta = DAYS.find(d => d.key === dayKey) || DAYS[0];
  const lifts = state.days?.[dayKey]?.prescribed || [];
  const totalCatalogCount = Object.values(WORKOUT_CATALOG).reduce((a, b) => a + b.length, 0);

  container.innerHTML = `
    <div class="space-y-4">
      <div class="glass-panel rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          ${DAYS.map(d => `
            <button type="button" data-train-day="${d.key}" class="px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${d.key === dayKey ? 'tab-pill-active' : 'tab-pill-idle'}">
              ${d.label}
            </button>
          `).join('')}
        </div>
        <span class="text-xs font-bold text-slate-600">${lifts.filter(l => l.done).length}/${lifts.length} Done · ${escapeHtml(dayMeta.focus)}</span>
      </div>

      ${state.lastDayEvaluation ? `
        <div class="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-950 flex items-center justify-between gap-2">
          <div><strong>Coach Evaluation (${escapeHtml(state.lastDayEvaluation.dayLabel)}):</strong> ${escapeHtml(state.lastDayEvaluation.note)}</div>
          <button id="dismissEvalBtn" type="button" class="underline font-bold text-emerald-700 cursor-pointer">Dismiss</button>
        </div>
      ` : ''}

      <div class="space-y-3.5">
        ${lifts.map((lift, idx) => {
          const numSets = Math.max(1, Number(lift.sets || 3));
          const completedSets = Array.isArray(lift.completedSets) ? lift.completedSets : Array(numSets).fill(false);
          const setWeights = Array.isArray(lift.setWeights) ? lift.setWeights : Array(numSets).fill('');
          const setReps = Array.isArray(lift.setReps) ? lift.setReps : Array(numSets).fill('');
          const restMeta = getLiftRestMeta(lift);
          return `
            <article class="glass-panel rounded-2xl p-4 sm:p-5 space-y-3 border ${lift.done ? 'border-emerald-300 bg-emerald-50/20' : 'border-slate-200'}">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 class="text-sm sm:text-base font-extrabold text-slate-900">${idx + 1}. ${escapeHtml(lift.name)}</h4>
                  <p class="text-xs text-slate-500">Target: <strong>${numSets} × ${escapeHtml(lift.reps || '8–12')}</strong> · Load: <strong>${escapeHtml(lift.weight || lift.defaultWeight || 'BW')}</strong></p>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <button type="button" data-move-up="${idx}" ${idx === 0 ? 'disabled' : ''} class="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-extrabold cursor-pointer">↑</button>
                  <button type="button" data-move-down="${idx}" ${idx === lifts.length - 1 ? 'disabled' : ''} class="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-extrabold cursor-pointer">↓</button>
                  <button type="button" data-rest-lift="${escapeHtml(lift.id)}" class="px-2.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-extrabold cursor-pointer">⏱ ${restMeta.label}</button>
                  <button type="button" data-remove-lift="${escapeHtml(lift.id)}" class="px-2.5 py-1.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-extrabold cursor-pointer">Remove</button>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                ${Array.from({ length: numSets }).map((_, sIdx) => `
                  <div class="rounded-xl border ${completedSets[sIdx] ? 'bg-emerald-50 border-emerald-300' : 'bg-slate-50 border-slate-200'} p-2.5 space-y-2">
                    <div class="flex items-center justify-between">
                      <span class="text-[11px] font-extrabold text-slate-600">Set ${sIdx + 1}</span>
                      <button type="button" data-toggle-set="${escapeHtml(lift.id)}:${sIdx}" class="px-2 py-0.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${completedSets[sIdx] ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-700'}">
                        ${completedSets[sIdx] ? '✓ Done' : 'Complete'}
                      </button>
                    </div>
                    <div class="grid grid-cols-2 gap-1.5">
                      <input type="text" data-set-w="${escapeHtml(lift.id)}:${sIdx}" value="${escapeHtml(setWeights[sIdx] ?? '')}" placeholder="${escapeHtml(lift.defaultWeight || 'BW')}" class="w-full rounded-lg bg-white border border-slate-300 px-2 py-1 text-xs font-semibold" />
                      <input type="text" data-set-r="${escapeHtml(lift.id)}:${sIdx}" value="${escapeHtml(setReps[sIdx] ?? '')}" placeholder="${escapeHtml(lift.reps || 'Reps')}" class="w-full rounded-lg bg-white border border-slate-300 px-2 py-1 text-xs font-semibold" />
                    </div>
                  </div>
                `).join('')}
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-xs">
                <span class="font-bold text-slate-500">Session Feel (1 = Easy, 5 = Hard):</span>
                <div class="flex items-center gap-1">
                  ${[1, 2, 3, 4, 5].map(score => `
                    <button type="button" data-feel="${escapeHtml(lift.id)}:${score}" class="w-7 h-7 rounded-lg text-xs font-extrabold cursor-pointer ${Number(lift.feel || 3) === score ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-700'}">${score}</button>
                  `).join('')}
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>

      <div class="glass-panel rounded-2xl p-4 space-y-2.5">
        <div class="flex items-center justify-between text-xs">
          <span class="font-extrabold uppercase tracking-wider text-red-600">Add Exercise (${totalCatalogCount} Catalog)</span>
          <span class="text-slate-500">Auto-filtered to ${escapeHtml(dayMeta.focus)}</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <select id="trainCatFilter" class="sm:col-span-3 rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs font-extrabold">
            <option value="day" selected>${escapeHtml(dayMeta.label)} Focus</option>
            <option value="all">All Categories (${totalCatalogCount})</option>
            ${Object.keys(WORKOUT_CATALOG).map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('')}
          </select>
          <select id="trainCatalogSelect" class="sm:col-span-4 rounded-xl bg-white border border-slate-300 px-3 py-2 text-xs font-semibold"></select>
          <input id="trainCustomInput" type="text" placeholder="Or custom lift / drill..." class="sm:col-span-3 rounded-xl bg-white border border-slate-300 px-3 py-2 text-xs" />
          <button id="trainAddBtn" type="button" class="btn-primary-neon sm:col-span-2 px-3 py-2 rounded-xl text-xs cursor-pointer">+ Add</button>
        </div>
      </div>

      <div class="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <span class="text-xs text-slate-600">Log today's session in Progress and auto-tune upcoming targets.</span>
        <button id="completeDayBtn" type="button" class="btn-primary-neon px-4 py-2 rounded-xl text-xs cursor-pointer">Complete &amp; Evaluate ${dayMeta.label}</button>
      </div>
    </div>
  `;

  const populateCatalog = (mode = 'day') => {
    const sel = container.querySelector('#trainCatalogSelect');
    if (!sel) return;
    const groups = mode === 'all' ? Object.keys(WORKOUT_CATALOG) : mode === 'day' ? (DAY_CATALOG_GROUPS[dayKey] || Object.keys(WORKOUT_CATALOG)) : [mode];
    const entries = Object.entries(WORKOUT_CATALOG).filter(([g]) => groups.includes(g));
    sel.innerHTML = `<option value="">Choose exercise...</option>` + entries.map(([g, items]) =>
      `<optgroup label="${escapeHtml(g)}">${items.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('')}</optgroup>`
    ).join('');
  };
  populateCatalog('day');

  container.querySelector('#trainCatFilter')?.addEventListener('change', (e) => populateCatalog(e.target.value));
  container.querySelector('#trainCatalogSelect')?.addEventListener('change', (e) => {
    const inp = container.querySelector('#trainCustomInput');
    if (inp && e.target.value) inp.value = e.target.value;
  });
  container.querySelector('#trainAddBtn')?.addEventListener('click', () => {
    const name = (container.querySelector('#trainCustomInput')?.value || container.querySelector('#trainCatalogSelect')?.value || '').trim();
    if (!name) return showToast('Select or type an exercise first.');
    const isCardio = /treadmill|bike|rowing|stairmaster|jump rope|battle rope|sled|burpee|box jump|sprint/i.test(name);
    state.days[dayKey].prescribed.push({
      id: `${dayKey}-${Date.now()}`,
      name,
      sets: 3,
      reps: isCardio ? '30–45s' : '8–12',
      defaultWeight: isCardio ? 'BW' : '65',
      done: false,
      feel: 3
    });
    saveState();
    onGlobalRefresh();
    showToast(`Added ${name}!`);
  });

  container.querySelectorAll('[data-train-day]').forEach(btn => btn.addEventListener('click', () => {
    state.selectedTrainDay = btn.getAttribute('data-train-day');
    saveState();
    onGlobalRefresh();
  }));
  container.querySelectorAll('[data-move-up]').forEach(btn => btn.addEventListener('click', () => {
    const i = Number(btn.getAttribute('data-move-up'));
    if (i > 0) [lifts[i - 1], lifts[i]] = [lifts[i], lifts[i - 1]];
    saveState();
    onGlobalRefresh();
  }));
  container.querySelectorAll('[data-move-down]').forEach(btn => btn.addEventListener('click', () => {
    const i = Number(btn.getAttribute('data-move-down'));
    if (i < lifts.length - 1) [lifts[i], lifts[i + 1]] = [lifts[i + 1], lifts[i]];
    saveState();
    onGlobalRefresh();
  }));
  container.querySelectorAll('[data-remove-lift]').forEach(btn => btn.addEventListener('click', () => {
    const id = btn.getAttribute('data-remove-lift');
    state.days[dayKey].prescribed = lifts.filter(l => l.id !== id);
    saveState();
    onGlobalRefresh();
  }));
  container.querySelectorAll('[data-rest-lift]').forEach(btn => btn.addEventListener('click', () => {
    const lift = lifts.find(l => l.id === btn.getAttribute('data-rest-lift'));
    const info = getLiftRestMeta(lift);
    startRestCountdown(info.sec, `${lift?.name || 'Rest'} (${info.label})`);
  }));
  container.querySelectorAll('[data-toggle-set]').forEach(btn => btn.addEventListener('click', () => {
    const [id, sIdxStr] = btn.getAttribute('data-toggle-set').split(':');
    const lift = lifts.find(l => l.id === id);
    const sIdx = Number(sIdxStr);
    if (!lift) return;
    const n = Math.max(1, Number(lift.sets || 3));
    if (!Array.isArray(lift.completedSets)) lift.completedSets = Array(n).fill(false);
    lift.completedSets[sIdx] = !lift.completedSets[sIdx];
    lift.done = lift.completedSets.every(Boolean);
    if (lift.completedSets[sIdx]) {
      const info = getLiftRestMeta(lift);
      startRestCountdown(info.sec, `${lift.name} Rest (${info.label})`);
    }
    saveState();
    onGlobalRefresh();
  }));
  container.querySelectorAll('[data-set-w]').forEach(inp => inp.addEventListener('change', () => {
    const [id, sIdx] = inp.getAttribute('data-set-w').split(':');
    const lift = lifts.find(l => l.id === id);
    if (!lift) return;
    if (!Array.isArray(lift.setWeights)) lift.setWeights = Array(Number(lift.sets || 3)).fill('');
    lift.setWeights[Number(sIdx)] = inp.value.trim();
    saveState();
  }));
  container.querySelectorAll('[data-set-r]').forEach(inp => inp.addEventListener('change', () => {
    const [id, sIdx] = inp.getAttribute('data-set-r').split(':');
    const lift = lifts.find(l => l.id === id);
    if (!lift) return;
    if (!Array.isArray(lift.setReps)) lift.setReps = Array(Number(lift.sets || 3)).fill('');
    lift.setReps[Number(sIdx)] = inp.value.trim();
    saveState();
  }));
  container.querySelectorAll('[data-feel]').forEach(btn => btn.addEventListener('click', () => {
    const [id, score] = btn.getAttribute('data-feel').split(':');
    const lift = lifts.find(l => l.id === id);
    if (lift) lift.feel = Number(score);
    saveState();
    onGlobalRefresh();
  }));
  container.querySelector('#dismissEvalBtn')?.addEventListener('click', () => {
    state.lastDayEvaluation = null;
    onGlobalRefresh();
  });
  container.querySelector('#completeDayBtn')?.addEventListener('click', () => {
    const avg = lifts.length ? lifts.reduce((a, b) => a + Number(b.feel || 3), 0) / lifts.length : 3;
    const note = avg <= 2.0 ? `Easy session (${avg.toFixed(1)}/5): ready to bump weight.` : avg >= 4.2 ? `Hard session (${avg.toFixed(1)}/5): trimmed 1 set.` : `Balanced session (${avg.toFixed(1)}/5): targets held steady.`;
    state.lastDayEvaluation = { dayLabel: dayMeta.label, note };
    state.history.unshift({ title: `${dayMeta.label} — ${dayMeta.focus}`, date: 'Just Now', summary: note });
    saveState();
    onGlobalRefresh();
    showToast(`${dayMeta.label} logged in Progress!`);
  });
}
