import { state, escapeHtml, normalizeHandle, saveState, showToast } from '../state.js';

let isDockOpen = false;
let activeChatHandle = '';

function getThread(handle) {
  const clean = normalizeHandle(handle);
  return Array.isArray(state.friendMessages?.[clean]) ? state.friendMessages[clean] : [];
}

function sendMsg(handle, text, onRefresh) {
  const clean = normalizeHandle(handle);
  if (!clean || !text.trim()) return;
  state.friendMessages[clean] = [...getThread(clean), { id: `m-${Date.now()}`, sender: 'me', text: text.trim(), time: 'Now' }];
  saveState();
  onRefresh();
}

export function renderFriendsPage(container, onGlobalRefresh) {
  if (activeChatHandle) {
    const thread = getThread(activeChatHandle);
    container.innerHTML = `
      <section class="glass-panel rounded-2xl overflow-hidden flex flex-col">
        <div class="px-4 py-3 bg-slate-900 text-white flex items-center gap-2.5">
          <button id="backFriendsBtn" type="button" class="px-2.5 py-1 rounded-xl text-xs font-extrabold bg-white/15 cursor-pointer">← List</button>
          <div class="text-xs font-extrabold">@${escapeHtml(activeChatHandle)}</div>
        </div>
        <div class="h-80 overflow-y-auto p-3.5 space-y-2 bg-slate-50">
          ${thread.map(m => `<div class="flex ${m.sender === 'me' ? 'justify-end' : 'justify-start'}"><div class="max-w-[80%] px-3 py-2 rounded-2xl text-xs ${m.sender === 'me' ? 'bg-red-600 text-white' : 'bg-white border border-slate-200'}">${escapeHtml(m.text)}</div></div>`).join('')}
        </div>
        <form id="mobChatForm" class="p-2.5 bg-white border-t flex gap-2">
          <input id="mobChatInp" type="text" placeholder="Message @${escapeHtml(activeChatHandle)}..." class="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs" />
          <button type="submit" class="btn-primary-neon px-4 py-2 rounded-xl text-xs cursor-pointer">Send</button>
        </form>
      </section>
    `;
    container.querySelector('#backFriendsBtn')?.addEventListener('click', () => { activeChatHandle = ''; onGlobalRefresh(); });
    container.querySelector('#mobChatForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      sendMsg(activeChatHandle, container.querySelector('#mobChatInp')?.value || '', onGlobalRefresh);
    });
    return;
  }

  container.innerHTML = `
    <div class="space-y-4">
      ${state.friendRequests.map(r => `
        <div class="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 flex items-center justify-between gap-2 text-xs">
          <div><div class="font-extrabold text-red-700">@${escapeHtml(r.handle)}</div><div class="text-slate-600">${escapeHtml(r.splitName)}</div></div>
          <div class="flex gap-1.5">
            <button type="button" data-acc-req="${escapeHtml(r.id)}" class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-extrabold cursor-pointer">Accept</button>
            <button type="button" data-dec-req="${escapeHtml(r.id)}" class="px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold cursor-pointer">Ignore</button>
          </div>
        </div>
      `).join('')}

      <section class="glass-panel rounded-2xl p-4 space-y-2.5">
        <h3 class="text-sm font-extrabold text-slate-900">Club Friends (${state.friends.length})</h3>
        ${state.friends.map(f => `
          <button type="button" data-chat-open="${escapeHtml(f.handle)}" class="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-left cursor-pointer">
            <div><div class="text-xs font-extrabold text-red-600">@${escapeHtml(f.handle)}</div><div class="text-[11px] text-slate-500">${escapeHtml(f.splitName)}</div></div>
            <span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          </button>
        `).join('')}
      </section>
    </div>
  `;

  container.querySelectorAll('[data-chat-open]').forEach(btn => btn.addEventListener('click', () => {
    activeChatHandle = btn.getAttribute('data-chat-open');
    onGlobalRefresh();
  }));
  container.querySelectorAll('[data-acc-req]').forEach(btn => btn.addEventListener('click', () => {
    const id = btn.getAttribute('data-acc-req');
    const req = state.friendRequests.find(r => r.id === id);
    if (req) state.friends.unshift({ handle: req.handle, name: req.name, splitName: req.splitName, online: true });
    state.friendRequests = state.friendRequests.filter(r => r.id !== id);
    saveState();
    onGlobalRefresh();
    showToast(`Accepted @${req?.handle}!`);
  }));
  container.querySelectorAll('[data-dec-req]').forEach(btn => btn.addEventListener('click', () => {
    const id = btn.getAttribute('data-dec-req');
    state.friendRequests = state.friendRequests.filter(r => r.id !== id);
    saveState();
    onGlobalRefresh();
  }));
}

export function renderDesktopFriendsDock(onGlobalRefresh) {
  const badge = document.getElementById('mobileFriendsBadge');
  if (badge) {
    badge.textContent = String(state.friendRequests.length);
    badge.classList.toggle('hidden', state.friendRequests.length === 0);
  }
  const mount = document.getElementById('friendsDockMount');
  if (!mount) return;

  mount.innerHTML = `
    ${isDockOpen ? `
      <div class="rounded-t-2xl bg-white border border-b-0 border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[68vh]">
        <div class="px-3.5 py-2.5 border-b flex items-center justify-between text-xs font-extrabold">
          <span>Club Friends (${state.friends.length})</span>
          <button id="closeDockBtn" type="button" class="px-2 py-0.5 rounded-lg bg-slate-100 cursor-pointer">—</button>
        </div>
        <div class="p-3 space-y-2 overflow-y-auto custom-scroll">
          ${activeChatHandle ? `
            <button id="dockBackBtn" type="button" class="text-xs font-bold text-red-600 cursor-pointer">← Back to Friends</button>
            <div class="h-56 overflow-y-auto space-y-1.5 bg-slate-50 p-2 rounded-xl">
              ${getThread(activeChatHandle).map(m => `<div class="text-xs p-2 rounded-xl ${m.sender === 'me' ? 'bg-red-600 text-white ml-6' : 'bg-white border mr-6'}">${escapeHtml(m.text)}</div>`).join('')}
            </div>
            <form id="dockChatForm" class="flex gap-1.5">
              <input id="dockChatInp" type="text" placeholder="Message..." class="flex-1 rounded-lg border px-2 py-1 text-xs" />
              <button type="submit" class="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-extrabold cursor-pointer">Send</button>
            </form>
          ` : state.friends.map(f => `
            <button type="button" data-dock-chat="${escapeHtml(f.handle)}" class="w-full p-2 rounded-xl bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-left cursor-pointer">
              <span class="text-xs font-extrabold text-red-600">@${escapeHtml(f.handle)}</span>
              <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
            </button>
          `).join('')}
        </div>
      </div>
    ` : ''}
    <button id="toggleDockBtn" type="button" class="w-full px-3.5 py-2.5 rounded-t-2xl bg-white border border-b-0 border-slate-200 shadow-lg flex items-center justify-between text-xs font-extrabold cursor-pointer">
      <span>Friends</span>
      <span class="text-red-600">(${state.friends.length})</span>
    </button>
  `;

  mount.querySelector('#toggleDockBtn')?.addEventListener('click', () => { isDockOpen = !isDockOpen; renderDesktopFriendsDock(onGlobalRefresh); });
  mount.querySelector('#closeDockBtn')?.addEventListener('click', () => { isDockOpen = false; renderDesktopFriendsDock(onGlobalRefresh); });
  mount.querySelector('#dockBackBtn')?.addEventListener('click', () => { activeChatHandle = ''; renderDesktopFriendsDock(onGlobalRefresh); });
  mount.querySelectorAll('[data-dock-chat]').forEach(btn => btn.addEventListener('click', () => {
    activeChatHandle = btn.getAttribute('data-dock-chat');
    renderDesktopFriendsDock(onGlobalRefresh);
  }));
  mount.querySelector('#dockChatForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMsg(activeChatHandle, mount.querySelector('#dockChatInp')?.value || '', () => renderDesktopFriendsDock(onGlobalRefresh));
  });
}
