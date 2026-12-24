import { state, showToast } from '../state.js';
import { signInEmail, signUpEmail, signInGoogle, signOutAccount } from '../firebase.js';

let mode = 'signin';
let submitting = false;

export function openAuthModal(initialMode = 'signin', onRefresh) {
  mode = initialMode;
  const mount = document.getElementById('authModalMount');
  if (!mount) return;
  const isSignUp = mode === 'signup';

  mount.innerHTML = `
    <div id="authBackdrop" class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-lg font-extrabold text-slate-900">${isSignUp ? 'Create Club Account' : 'Member Sign In'}</h3>
            <p class="text-xs text-slate-500">Sync workouts, macros, and live friends chat.</p>
          </div>
          <button id="closeAuthModalBtn" type="button" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 cursor-pointer">Close</button>
        </div>

        <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border">
          <button id="tabSignIn" type="button" class="py-2 rounded-lg text-xs font-extrabold cursor-pointer ${!isSignUp ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}">Sign In</button>
          <button id="tabSignUp" type="button" class="py-2 rounded-lg text-xs font-extrabold cursor-pointer ${isSignUp ? 'bg-red-600 text-white' : 'text-slate-600'}">Create Account</button>
        </div>

        <form id="authForm" class="space-y-3">
          <input id="authEmail" type="email" required placeholder="you@example.com" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
          <input id="authPass" type="password" required minlength="6" placeholder="••••••••" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
          <p id="authErr" class="hidden text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2"></p>
          <button type="submit" class="btn-primary-neon w-full py-2.5 rounded-xl text-sm cursor-pointer">${isSignUp ? 'Create Account' : 'Sign In'}</button>
        </form>

        <button id="googleSignInBtn" type="button" class="w-full py-2.5 px-4 rounded-xl text-xs font-extrabold bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 cursor-pointer">
          Continue with Google
        </button>

        ${state.isSignedIn ? `<button id="modalSignOutBtn" type="button" class="w-full py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 cursor-pointer">Sign Out</button>` : ''}
      </div>
    </div>
  `;

  const close = () => { mount.innerHTML = ''; };
  mount.querySelector('#closeAuthModalBtn')?.addEventListener('click', close);
  mount.querySelector('#authBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'authBackdrop') close(); });
  mount.querySelector('#tabSignIn')?.addEventListener('click', () => openAuthModal('signin', onRefresh));
  mount.querySelector('#tabSignUp')?.addEventListener('click', () => openAuthModal('signup', onRefresh));

  const showErr = (msg) => {
    const el = mount.querySelector('#authErr');
    if (el) { el.textContent = msg; el.classList.remove('hidden'); }
  };

  mount.querySelector('#authForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;
    submitting = true;
    try {
      const email = mount.querySelector('#authEmail')?.value?.trim() || '';
      const pass = mount.querySelector('#authPass')?.value || '';
      if (mode === 'signup') await signUpEmail(email, pass);
      else await signInEmail(email, pass);
      close();
      onRefresh();
      showToast(`Signed in as ${email}!`);
    } catch (err) {
      showErr(err?.message || 'Sign-in failed.');
    } finally {
      submitting = false;
    }
  });

  mount.querySelector('#googleSignInBtn')?.addEventListener('click', async () => {
    if (submitting) return;
    submitting = true;
    try {
      await signInGoogle();
      close();
      onRefresh();
      showToast('Signed in with Google!');
    } catch (err) {
      showErr(err?.message || 'Google Sign-In failed.');
    } finally {
      submitting = false;
    }
  });

  mount.querySelector('#modalSignOutBtn')?.addEventListener('click', async () => {
    await signOutAccount();
    close();
    onRefresh();
    showToast('Signed out.');
  });
}
