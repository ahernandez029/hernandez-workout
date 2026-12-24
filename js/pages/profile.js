import {
  state,
  createDemoState,
  escapeHtml,
  normalizeHandle,
  getCapitalizedMemberName,
  calculateMacrosFromProfile,
  saveState,
  showToast
} from '../state.js';

const MUSCLE_SUB_GOALS = {
  'Improve Chest': [
    { value: 'bench_press', label: 'Flat Bench Press Strength & Power' },
    { value: 'incline_press', label: 'Upper Chest & Incline Press' },
    { value: 'cable_flyes', label: 'Chest Isolation & Cable Flyes' }
  ],
  'Improve Legs': [
    { value: 'squat_strength', label: 'Squat Strength & Quad Drive' },
    { value: 'deadlift_power', label: 'Deadlift & Posterior Chain Power' }
  ],
  'Improve Shoulders': [
    { value: 'overhead_press', label: 'Overhead Press Strength' },
    { value: 'lateral_delts', label: 'Shoulder Width & Lateral Raises' }
  ]
};

export function renderHeaderChrome() {
  const name = getCapitalizedMemberName(state);
  const handle = normalizeHandle(state.memberHandle);
  const initials = handle.slice(0, 2).toUpperCase() || 'HC';

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setText('mobileHeaderTitle', `Hello, ${name}`);
  setText('mobileHeaderSubtitle', handle ? `@${handle} · Member Club` : 'Member Club');
  setText('mobileOverviewGreeting', `Welcome back, ${name}`);
  setText('mobileOverviewSubtext', `Active Split: ${state.splitName} · ${state.workoutsPerDay} exercises/day`);
  setText('dashboardGreeting', `Welcome back, ${name}`);
  setText('dashboardSubtext', `Active Split: ${state.splitName} · ${state.workoutsPerDay} exercises/day`);

  const avatarMarkup = state.memberAvatar
    ? `<img src="${escapeHtml(state.memberAvatar)}" alt="Avatar" class="w-full h-full object-cover" />`
    : escapeHtml(initials);
  const mobAv = document.getElementById('mobileHeaderAvatarWrap');
  const deskAv = document.getElementById('desktopHeaderAvatarWrap');
  if (mobAv) mobAv.innerHTML = avatarMarkup;
  if (deskAv) deskAv.innerHTML = avatarMarkup;

  const cardsHtml = `
    <div class="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
      <div class="text-[10px] font-bold uppercase text-slate-500">Member ID</div>
      <div class="text-xs sm:text-sm font-extrabold text-red-600 truncate">${escapeHtml(name)}</div>
    </div>
    <div class="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
      <div class="text-[10px] font-bold uppercase text-slate-500">Daily Target</div>
      <div class="text-xs sm:text-sm font-extrabold text-slate-900 truncate">${Number(state.nutrition.calories || 0).toLocaleString()} kcal</div>
    </div>
    <div class="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
      <div class="text-[10px] font-bold uppercase text-slate-500">Weight</div>
      <div class="text-xs sm:text-sm font-extrabold text-slate-900 truncate">${Number(state.goals.latestWeight || 0).toFixed(1)} lbs</div>
    </div>
  `;
  const mobCards = document.getElementById('mobileOverviewCards');
  const deskCards = document.getElementById('dashboardSummaryCards');
  if (mobCards) mobCards.innerHTML = cardsHtml;
  if (deskCards) deskCards.innerHTML = cardsHtml;
}

export function renderProfilePage(container, onGlobalRefresh) {
  const name = getCapitalizedMemberName(state);
  const subGoals = MUSCLE_SUB_GOALS[state.splitName] || [];
  const subGoalLabel = subGoals.find(o => o.value === state.profile.muscleSubGoal)?.label || 'General Athletic Focus';

  container.innerHTML = `
    <section class="glass-panel rounded-2xl p-4 sm:p-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <span class="text-[10px] font-extrabold uppercase tracking-widest text-red-600">Profile Module</span>
          <h3 class="text-lg sm:text-xl font-extrabold text-slate-900">${escapeHtml(name)} — Goals &amp; Targets</h3>
        </div>
        <button id="openProfileModalInlineBtn" type="button" class="btn-primary-neon px-4 py-2 rounded-xl text-xs sm:text-sm cursor-pointer">
          Edit Profile &amp; Goals
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
          <div class="font-bold uppercase text-slate-500 text-[10px]">Start Weight</div>
          <div class="text-base font-extrabold text-slate-900 mt-1">${Number(state.goals.startWeight).toFixed(1)} lbs</div>
        </div>
        <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
          <div class="font-bold uppercase text-slate-500 text-[10px]">Goal Weight</div>
          <div class="text-base font-extrabold text-red-600 mt-1">${Number(state.goals.targetWeight).toFixed(1)} lbs</div>
        </div>
        <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
          <div class="font-bold uppercase text-slate-500 text-[10px]">Muscle Focus</div>
          <div class="text-sm font-extrabold text-slate-900 mt-1">${escapeHtml(subGoalLabel)}</div>
        </div>
        <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
          <div class="font-bold uppercase text-slate-500 text-[10px]">Target Max</div>
          <div class="text-sm font-extrabold text-slate-900 mt-1">${escapeHtml(state.profile.muscleTargetMax || '—')}</div>
        </div>
      </div>

      <div class="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span class="font-semibold text-amber-950">Sunday Weigh-In Reminders: <strong>${state.sundayReminderEnabled ? 'ON' : 'OFF'}</strong></span>
        <button id="toggleSundayReminderInlineBtn" type="button" class="px-3 py-1.5 rounded-lg font-extrabold bg-slate-900 text-white cursor-pointer">
          Toggle Reminder
        </button>
      </div>
    </section>
  `;

  container.querySelector('#openProfileModalInlineBtn')?.addEventListener('click', () => openProfileModal(onGlobalRefresh));
  container.querySelector('#toggleSundayReminderInlineBtn')?.addEventListener('click', () => {
    state.sundayReminderEnabled = !state.sundayReminderEnabled;
    saveState();
    onGlobalRefresh();
    showToast(`Sunday reminders ${state.sundayReminderEnabled ? 'enabled' : 'paused'}.`);
  });
}

export function openProfileModal(onGlobalRefresh) {
  const mount = document.getElementById('modalMount');
  if (!mount) return;
  const subGoals = MUSCLE_SUB_GOALS[state.splitName] || [];

  mount.innerHTML = `
    <div id="profileModalBackdrop" class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div class="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        <div class="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <div class="text-[10px] font-extrabold uppercase tracking-wider text-red-400">Profile Module</div>
            <h3 class="text-base font-extrabold">Profile &amp; Goals</h3>
          </div>
          <button id="closeProfileModalBtn" type="button" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 cursor-pointer">Close</button>
        </div>

        <form id="profileModalForm" class="p-5 space-y-4 overflow-y-auto text-xs sm:text-sm">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[11px] font-bold uppercase text-slate-600 mb-1">Member Handle</label>
              <input id="pmHandle" type="text" value="${escapeHtml(state.memberHandle)}" class="w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-red-600" />
            </div>
            <div>
              <label class="block text-[11px] font-bold uppercase text-slate-600 mb-1">Split Focus</label>
              <select id="pmSplit" class="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white">
                ${['Improve Chest', 'Improve Legs', 'Improve Shoulders', 'Upper / Lower Athletic'].map(s =>
                  `<option value="${s}" ${state.splitName === s ? 'selected' : ''}>${s}</option>`
                ).join('')}
              </select>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[11px] font-bold uppercase text-slate-600 mb-1">Current Weight (lbs)</label>
              <input id="pmCurrentWeight" type="number" step="0.1" value="${state.goals.latestWeight}" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label class="block text-[11px] font-bold uppercase text-slate-600 mb-1">Goal Weight (lbs)</label>
              <input id="pmGoalWeight" type="number" step="0.1" value="${state.goals.targetWeight}" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[11px] font-bold uppercase text-slate-600 mb-1">Muscle Sub-Goal</label>
              <select id="pmSubGoal" class="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white">
                ${subGoals.length
                  ? subGoals.map(o => `<option value="${o.value}" ${state.profile.muscleSubGoal === o.value ? 'selected' : ''}>${o.label}</option>`).join('')
                  : '<option value="general">General Athletic Focus</option>'}
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-bold uppercase text-slate-600 mb-1">Target Max</label>
              <input id="pmTargetMax" type="text" value="${escapeHtml(state.profile.muscleTargetMax)}" class="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
          </div>

          <div id="pmMacroPreview" class="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-extrabold text-red-700"></div>

          <div class="flex items-center justify-end gap-2 pt-2">
            <button id="resetProfileModalBtn" type="button" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 cursor-pointer">Reset Defaults</button>
            <button type="submit" class="btn-primary-neon px-4 py-2 rounded-xl text-xs cursor-pointer">Save Profile</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const updatePreview = () => {
    const m = calculateMacrosFromProfile({
      ...state.profile,
      currentWeight: Number(document.getElementById('pmCurrentWeight')?.value || state.goals.latestWeight),
      goalWeight: Number(document.getElementById('pmGoalWeight')?.value || state.goals.targetWeight)
    });
    const prev = document.getElementById('pmMacroPreview');
    if (prev) prev.textContent = `Auto-Calculated: ${m.calories.toLocaleString()} kcal · ${m.proteinGrams}g P · ${m.carbsGrams}g C · ${m.fatGrams}g F`;
  };
  updatePreview();

  const close = () => { mount.innerHTML = ''; };
  mount.querySelector('#closeProfileModalBtn')?.addEventListener('click', close);
  mount.querySelector('#profileModalBackdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'profileModalBackdrop') close();
  });
  mount.querySelector('#pmCurrentWeight')?.addEventListener('input', updatePreview);
  mount.querySelector('#pmGoalWeight')?.addEventListener('input', updatePreview);
  mount.querySelector('#resetProfileModalBtn')?.addEventListener('click', () => {
    Object.assign(state, createDemoState());
    saveState();
    close();
    onGlobalRefresh();
    showToast('Profile reset to defaults.');
  });

  mount.querySelector('#profileModalForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const clean = normalizeHandle(document.getElementById('pmHandle')?.value || '');
    if (clean.length < 2) {
      showToast('Enter a valid member handle.');
      return;
    }
    const curW = Number(document.getElementById('pmCurrentWeight')?.value || state.goals.latestWeight);
    const goalW = Number(document.getElementById('pmGoalWeight')?.value || state.goals.targetWeight);
    state.memberHandle = clean;
    state.memberName = getCapitalizedMemberName({ memberHandle: clean });
    state.splitName = document.getElementById('pmSplit')?.value || state.splitName;
    state.goals.latestWeight = curW;
    if ((state.goals.weightHistory || []).length <= 1) state.goals.startWeight = curW;
    state.goals.targetWeight = goalW;
    state.profile.muscleSubGoal = document.getElementById('pmSubGoal')?.value || '';
    state.profile.muscleTargetMax = document.getElementById('pmTargetMax')?.value?.trim() || '';
    state.nutrition = { ...state.nutrition, ...calculateMacrosFromProfile({ ...state.profile, currentWeight: curW, goalWeight: goalW }) };
    saveState();
    close();
    onGlobalRefresh();
    showToast('Profile saved!');
  });
}
