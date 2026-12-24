import { state, createEmptyState, normalizeHandle, saveLocalCache, loadLocalCache, clearLocalCache, showToast } from './state.js';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAfnKoogJX8HlixEBT6Fmha6ulD4jeACOE',
  authDomain: 'hernandez-workout.firebaseapp.com',
  projectId: 'hernandez-workout',
  storageBucket: 'hernandez-workout.firebasestorage.app',
  messagingSenderId: '579093808651',
  appId: '1:579093808651:web:2521e933a9a7f57329e90e',
  measurementId: 'G-PCC12B04GR'
};
const APP_ID = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

let fb = null;
let auth = null;
let db = null;
let currentUser = null;
let directoryUnsub = null;
let requestsUnsub = null;
const chatSubs = new Map();

export const directoryMap = {};
export let incomingRequests = [];

let onSyncCallback = () => {};

export function getChatPairId(a, b) {
  const ha = normalizeHandle(a);
  const hb = normalizeHandle(b);
  return ha && hb ? [ha, hb].sort().join('__') : '';
}

export function getCurrentUser() {
  return currentUser;
}

export async function initFirebase(onSync) {
  onSyncCallback = onSync;
  try {
    const [appMod, authMod, fsMod] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js')
    ]);
    fb = { ...authMod, ...fsMod };
    const app = appMod.initializeApp(FIREBASE_CONFIG);
    auth = authMod.getAuth(app);
    db = fsMod.getFirestore(app);

    if (directoryUnsub) { try { directoryUnsub(); } catch {} directoryUnsub = null; }
    const pubCol = fsMod.collection(db, 'artifacts', APP_ID, 'public', 'data', 'club_members');
    directoryUnsub = fsMod.onSnapshot(pubCol, (snap) => {
      Object.keys(directoryMap).forEach(k => delete directoryMap[k]);
      snap.forEach(d => {
        const data = d.data() || {};
        const h = normalizeHandle(data.memberHandle || d.id);
        if (h) directoryMap[h] = data;
      });
      onSyncCallback();
    }, () => {});

    authMod.onAuthStateChanged(auth, async (user) => {
      currentUser = user || null;
      if (user) {
        await loadUserProfile(user);
      } else {
        clearListeners();
        Object.assign(state, createEmptyState());
        onSyncCallback();
      }
    });
  } catch {
    const cached = loadLocalCache();
    if (cached && cached.memberHandle) {
      Object.assign(state, createEmptyState(), cached, { isSignedIn: false });
      onSyncCallback();
    }
  }
}

function clearListeners() {
  if (requestsUnsub) { try { requestsUnsub(); } catch {} requestsUnsub = null; }
  chatSubs.forEach(entry => { try { entry?.unsub?.(); } catch {} });
  chatSubs.clear();
}

export async function loadUserProfile(user) {
  if (!db || !fb || !user) return;
  const ref = fb.doc(db, 'artifacts', APP_ID, 'users', user.uid, 'profile', 'main');
  const snap = await fb.getDoc(ref);
  if (snap.exists()) {
    const saved = snap.data() || {};
    Object.assign(state, createEmptyState(), saved, { isSignedIn: true, memberEmail: user.email || '' });
    saveLocalCache();
  } else {
    Object.assign(state, createEmptyState(), { isSignedIn: true, memberEmail: user.email || '' });
  }
  subscribeRequests();
  syncChatListeners();
  onSyncCallback();
}

export async function saveProfileCloud(showConfirm = false) {
  saveLocalCache();
  if (!db || !fb || !currentUser) return false;
  try {
    const payload = JSON.parse(JSON.stringify({
      memberHandle: state.memberHandle || '',
      memberName: state.memberName || '',
      memberEmail: currentUser.email || state.memberEmail || '',
      memberAvatar: state.memberAvatar || '',
      splitName: state.splitName,
      workoutsPerDay: state.workoutsPerDay,
      sundayReminderEnabled: state.sundayReminderEnabled,
      profile: state.profile,
      goals: state.goals,
      nutrition: { ...state.nutrition, screenshot: '' },
      days: state.days,
      history: state.history,
      friends: state.friends,
      friendMessages: state.friendMessages,
      updatedAt: new Date().toISOString()
    }));
    await fb.setDoc(fb.doc(db, 'artifacts', APP_ID, 'users', currentUser.uid, 'profile', 'main'), payload, { merge: true });
    const h = normalizeHandle(state.memberHandle);
    if (h) {
      await fb.setDoc(fb.doc(db, 'artifacts', APP_ID, 'public', 'data', 'club_members', h), {
        memberHandle: h,
        name: state.memberName || h,
        splitName: state.splitName,
        uid: currentUser.uid,
        isOnline: true,
        lastActiveAt: new Date().toISOString()
      }, { merge: true });
    }
    if (showConfirm) showToast('Synced to cloud ✓');
    return true;
  } catch {
    return false;
  }
}

export function subscribeRequests() {
  if (requestsUnsub) { try { requestsUnsub(); } catch {} requestsUnsub = null; }
  if (!db || !fb || !currentUser) return;
  const col = fb.collection(db, 'artifacts', APP_ID, 'public', 'data', 'friend_requests');
  requestsUnsub = fb.onSnapshot(col, (snap) => {
    const myH = normalizeHandle(state.memberHandle);
    if (!myH) return;
    const list = [];
    snap.forEach(docSnap => {
      const d = docSnap.data() || {};
      if (normalizeHandle(d.toHandle) === myH && d.status === 'pending') {
        list.push({
          id: docSnap.id,
          handle: normalizeHandle(d.fromHandle),
          name: d.fromName || d.fromHandle,
          splitName: d.fromSplitName || 'Club Member'
        });
      }
    });
    incomingRequests = list;
    syncChatListeners();
    onSyncCallback();
  }, () => {});
}

export function attachChatListener(friendHandle) {
  const fh = normalizeHandle(friendHandle);
  const myH = normalizeHandle(state.memberHandle);
  const pairId = getChatPairId(myH, fh);
  if (!pairId || !db || !fb || !currentUser || chatSubs.has(pairId)) return;
  const col = fb.collection(db, 'artifacts', APP_ID, 'public', 'data', 'chats', pairId, 'messages');
  const unsub = fb.onSnapshot(col, (snap) => {
    const msgs = [];
    snap.forEach(d => {
      const data = d.data() || {};
      msgs.push({
        id: d.id,
        sender: normalizeHandle(data.fromHandle) === myH ? 'me' : 'them',
        text: data.text || '',
        time: data.time || '',
        createdAt: data.createdAt || ''
      });
    });
    msgs.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    state.friendMessages[fh] = msgs;
    onSyncCallback();
  }, () => {});
  chatSubs.set(pairId, { unsub, friendHandle: fh });
}

export function syncChatListeners() {
  (state.friends || []).forEach(f => attachChatListener(f.handle));
}

export async function sendFriendRequestCloud(toHandle) {
  const myH = normalizeHandle(state.memberHandle);
  const clean = normalizeHandle(toHandle);
  if (!myH || !clean || !db || !fb || !currentUser) return false;
  await fb.setDoc(fb.doc(db, 'artifacts', APP_ID, 'public', 'data', 'friend_requests', `${myH}__to__${clean}`), {
    fromHandle: myH,
    fromName: state.memberName || myH,
    fromSplitName: state.splitName,
    toHandle: clean,
    status: 'pending',
    createdAt: new Date().toISOString()
  });
  return true;
}

export async function respondFriendRequestCloud(reqId, accept, handle) {
  if (!db || !fb || !currentUser) return;
  if (accept) {
    await fb.updateDoc(fb.doc(db, 'artifacts', APP_ID, 'public', 'data', 'friend_requests', reqId), {
      status: 'accepted',
      acceptedAt: new Date().toISOString()
    });
    if (!state.friends.some(f => normalizeHandle(f.handle) === handle)) {
      state.friends.unshift({ handle, name: handle, splitName: 'Club Member', online: true });
    }
    await saveProfileCloud();
    syncChatListeners();
  } else {
    await fb.deleteDoc(fb.doc(db, 'artifacts', APP_ID, 'public', 'data', 'friend_requests', reqId));
  }
}

export async function sendChatMessageCloud(toHandle, text) {
  const myH = normalizeHandle(state.memberHandle);
  const fh = normalizeHandle(toHandle);
  const pairId = getChatPairId(myH, fh);
  const time = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  state.friendMessages[fh] = [...(state.friendMessages[fh] || []), { id: `m-${Date.now()}`, sender: 'me', text, time }];
  if (db && fb && currentUser && pairId) {
    await fb.addDoc(fb.collection(db, 'artifacts', APP_ID, 'public', 'data', 'chats', pairId, 'messages'), {
      fromHandle: myH,
      toHandle: fh,
      text,
      time,
      createdAt: new Date().toISOString()
    });
  }
}

export async function signInEmail(email, password) {
  if (!auth || !fb) throw new Error('Firebase Auth unavailable.');
  await fb.signInWithEmailAndPassword(auth, email, password);
}

export async function signUpEmail(email, password) {
  if (!auth || !fb) throw new Error('Firebase Auth unavailable.');
  await fb.createUserWithEmailAndPassword(auth, email, password);
}

export async function signInGoogle() {
  if (!auth || !fb) throw new Error('Google Sign-In unavailable.');
  await fb.signInWithPopup(auth, new fb.GoogleAuthProvider());
}

export async function signOutAccount() {
  clearLocalCache();
  clearListeners();
  if (auth && fb) await fb.signOut(auth).catch(() => {});
  Object.assign(state, createEmptyState());
  onSyncCallback();
}
