export const STORAGE_KEY = 'hernandez_modular_club_v2';

export const DAYS = [
  { key: 'mon', label: 'Mon', focus: 'Chest & Triceps' },
  { key: 'tue', label: 'Tue', focus: 'Back & Biceps' },
  { key: 'wed', label: 'Wed', focus: 'Shoulders & Core' },
  { key: 'thu', label: 'Thu', focus: 'Upper Strength' },
  { key: 'fri', label: 'Fri', focus: 'Legs & Conditioning' }
];

export function getDefaultTrainingDayKey() {
  const map = { 1: 'mon', 2: 'tue', 3: 'wed', 4: 'thu', 5: 'fri' };
  return map[new Date().getDay()] || 'mon';
}

export function createDemoState() {
  return {
    activeTab: 'profile',
    selectedTrainDay: getDefaultTrainingDayKey(),
    selectedNutritionDay: getDefaultTrainingDayKey(),
    memberHandle: 'lalo',
    memberName: 'Lalo',
    memberAvatar: '',
    splitName: 'Improve Chest',
    workoutsPerDay: 4,
    sundayReminderEnabled: true,
    profile: {
      age: 32,
      sex: 'male',
      heightFt: 5,
      heightIn: 10,
      activityMult: 1.52,
      workoutDurationMin: 45,
      muscleSubGoal: 'bench_press',
      muscleCurrentMax: '135 lbs × 6',
      muscleTargetMax: '225 lbs × 3',
      muscleGoalDate: '2027-12-06'
    },
    goals: {
      startWeight: 228.0,
      latestWeight: 214.4,
      targetWeight: 199.0,
      targetDate: '2027-12-06',
      weightHistory: [
        { id: 'wh-1', date: '2026-10-04', weight: 228.0, dateConfirmed: true },
        { id: 'wh-2', date: '2026-11-01', weight: 222.5, dateConfirmed: true },
        { id: 'wh-3', date: '2026-11-29', weight: 217.8, dateConfirmed: true },
        { id: 'wh-4', date: '2026-12-20', weight: 214.4, dateConfirmed: false }
      ]
    },
    nutrition: {
      calories: 2299,
      proteinGrams: 195,
      carbsGrams: 211,
      fatGrams: 75,
      screenshot: '',
      dailyLogs: {
        wed: { kcal: 1983, carbs: 156, fat: 69, protein: 194 }
      },
      macroHistory: [
        { id: 'nut-1', dayLabel: 'WED', date: 'Dec 23', kcal: 1983, carbs: 156, fat: 69, protein: 194 }
      ]
    },
    days: {
      mon: { prescribed: [
        { id: 'm1', name: 'Flat Barbell Bench Press', sets: 3, reps: '6–8', defaultWeight: '145', done: false, feel: 3 },
        { id: 'm2', name: 'Incline Dumbbell Press', sets: 3, reps: '8–10', defaultWeight: '50', done: false, feel: 3 },
        { id: 'm3', name: 'Cable Tricep Pushdowns (Rope)', sets: 3, reps: '10–12', defaultWeight: '55', done: false, feel: 3 }
      ]},
      tue: { prescribed: [
        { id: 't1', name: 'Lat Pulldown (Wide Overhand)', sets: 3, reps: '8–12', defaultWeight: '110', done: false, feel: 3 },
        { id: 't2', name: 'Seated Cable Row (V-Bar)', sets: 3, reps: '8–12', defaultWeight: '110', done: false, feel: 3 },
        { id: 't3', name: 'Incline Dumbbell Curls', sets: 3, reps: '10–12', defaultWeight: '25', done: false, feel: 3 }
      ]},
      wed: { prescribed: [
        { id: 'w1', name: 'Seated Dumbbell Shoulder Press', sets: 3, reps: '8–10', defaultWeight: '45', done: false, feel: 3 },
        { id: 'w2', name: 'Dumbbell Lateral Raises', sets: 3, reps: '12–15', defaultWeight: '20', done: false, feel: 3 },
        { id: 'w3', name: 'Face Pulls (Rope)', sets: 3, reps: '12–15', defaultWeight: '45', done: false, feel: 3 }
      ]},
      thu: { prescribed: [
        { id: 'th1', name: 'Incline Barbell Press', sets: 3, reps: '6–8', defaultWeight: '125', done: false, feel: 3 },
        { id: 'th2', name: 'Lat Pulldown (Rope)', sets: 3, reps: '10–12', defaultWeight: '95', done: false, feel: 3 },
        { id: 'th3', name: 'EZ-Bar Bicep Curls', sets: 3, reps: '10–12', defaultWeight: '60', done: false, feel: 3 }
      ]},
      fri: { prescribed: [
        { id: 'f1', name: 'Barbell Back Squat', sets: 3, reps: '6–8', defaultWeight: '165', done: false, feel: 3 },
        { id: 'f2', name: 'Romanian Deadlift (RDL)', sets: 3, reps: '8–10', defaultWeight: '135', done: false, feel: 3 },
        { id: 'f3', name: 'Weighted Plank (Seconds)', sets: 3, reps: '45s', defaultWeight: 'BW', done: false, feel: 3 }
      ]}
    },
    history: [
      { title: 'Mon — Chest & Triceps', date: 'Dec 21', summary: 'Balanced session (3.0/5): held upcoming targets steady.' }
    ],
    friends: [
      { handle: 'coach_mike', name: 'Coach Mike', splitName: 'Upper / Lower Athletic', online: true }
    ],
    friendRequests: [
      { id: 'req-1', handle: 'sarah_fit', name: 'Sarah', splitName: 'Full Body' }
    ],
    friendMessages: {
      coach_mike: [
        { id: 'msg-1', sender: 'them', text: 'Great work on bench this week! Ready for 225?', time: '9:15 AM' }
      ]
    },
    lastDayEvaluation: null
  };
}

export const state = createDemoState();

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function normalizeHandle(raw) {
  return String(raw || '').trim().toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9._-]/g, '');
}

export function getCapitalizedMemberName(member = state) {
  const clean = normalizeHandle(member?.memberHandle || member?.memberName || 'Member') || 'Member';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function calculateMacrosFromProfile(draft) {
  const age = Math.max(14, Number(draft.age || 32));
  const sex = draft.sex === 'female' ? 'female' : 'male';
  const ft = Number(draft.heightFt || 5);
  const inch = Number(draft.heightIn || 10);
  const mult = Number(draft.activityMult || 1.52);
  const curW = Math.max(80, Number(draft.currentWeight || 214.4));
  const goalW = Math.max(80, Number(draft.goalWeight || curW));

  const kg = curW * 0.453592;
  const cm = (ft * 12 + inch) * 2.54;
  const bmr = 10 * kg + 6.25 * cm - 5 * age + (sex === 'female' ? -161 : 5);
  const tdee = Math.round(bmr * mult);
  const adj = goalW < curW - 1 ? -450 : goalW > curW + 1 ? 300 : 0;
  const calories = Math.max(1350, tdee + adj);
  const proteinGrams = Math.round(Math.min(curW, Math.max(110, goalW * 0.95)));
  const fatGrams = Math.max(40, Math.round((calories * 0.28) / 9));
  const carbsGrams = Math.max(60, Math.round((calories - proteinGrams * 4 - fatGrams * 9) / 4));
  return { calories, proteinGrams, carbsGrams, fatGrams };
}

export function saveState() {
  try {
    const copy = JSON.parse(JSON.stringify(state));
    if (copy.nutrition) delete copy.nutrition.screenshot;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
  } catch {}
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const base = createDemoState();
    Object.assign(state, base, parsed);
    state.profile = { ...base.profile, ...(parsed.profile || {}) };
    state.goals = { ...base.goals, ...(parsed.goals || {}) };
    state.nutrition = { ...base.nutrition, ...(parsed.nutrition || {}) };
    state.days = { ...base.days, ...(parsed.days || {}) };
  } catch {}
}

export function showToast(msg) {
  const el = document.getElementById('toastBanner');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2400);
}
