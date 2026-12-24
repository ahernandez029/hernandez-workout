import { state, createDemoState, loadState, saveState, showToast } from './state.js';
import { bindTimerControls } from './timer.js';
import { renderHeaderChrome, renderProfilePage, openProfileModal } from './pages/profile.js';
import { renderTrainPage } from './pages/train.js';
import { renderNutritionPage } from './pages/nutrition.js';
import { renderProgressPage } from './pages/progress.js';
import { renderFriendsPage, renderDesktopFriendsDock } from './pages/friends.js';

function renderAll() {
  renderHeaderChrome();
  renderDesktopFriendsDock(renderAll);

  const isTrain = state.activeTab === 'train';
  document.getElementById('restTimerPanel')?.classList.toggle('hidden', !isTrain);
  document.getElementById('restTimerPanel')?.classList.toggle('md:flex', isTrain);
  document.getElementById('mobileFloatingTimerBar')?.classList.toggle('hidden', !isTrain);

  const ws = document.getElementById('pageWorkspace');
  if (ws) {
    if (state.activeTab === 'profile') renderProfilePage(ws, renderAll);
    else if (state.activeTab === 'train') renderTrainPage(ws, renderAll);
    else if (state.activeTab === 'nutrition') renderNutritionPage(ws, renderAll);
    else if (state.activeTab === 'progress') renderProgressPage(ws, renderAll);
    else if (state.activeTab === 'friends') renderFriendsPage(ws, renderAll);
  }

  document.querySelectorAll('[data-tab]').forEach(btn => {
    const active = btn.getAttribute('data-tab') === state.activeTab;
    if (btn.closest('nav')) {
      btn.className = `relative min-h-[48px] flex flex-col items-center justify-center rounded-xl text-[10px] cursor-pointer ${active ? 'text-red-600 font-bold bg-red-600/10' : 'text-slate-500 font-medium'}`;
    } else {
      btn.className = `${active ? 'tab-pill-active' : 'tab-pill-idle'} px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer`;
    }
  });
}

document.querySelectorAll('[data-tab]').forEach(btn => {
  btn.addEventListener('click', () => {
    state.activeTab = btn.getAttribute('data-tab') || 'profile';
    saveState();
    renderAll();
  });
});

document.getElementById('desktopProfileModalBtn')?.addEventListener('click', () => openProfileModal(renderAll));
document.getElementById('mobileProfileModalBtn')?.addEventListener('click', () => openProfileModal(renderAll));

const resetDemo = () => {
  Object.assign(state, createDemoState());
  saveState();
  renderAll();
  showToast('Reset demo data!');
};
document.getElementById('desktopDemoBtn')?.addEventListener('click', resetDemo);
document.getElementById('mobileDemoBtn')?.addEventListener('click', resetDemo);

loadState();
bindTimerControls();
renderAll();
