// script_auth.js — authentication + page-safe operations (final)
document.addEventListener('DOMContentLoaded', () => {
  const dbKeyUsers = 'collegeLF_users';
  const dbKeyItems = 'collegeLF_items';
  const sessionKey = 'collegeLF_currentUser';

  const readUsers = () => JSON.parse(localStorage.getItem(dbKeyUsers)) || [];
  const writeUsers = (u) => localStorage.setItem(dbKeyUsers, JSON.stringify(u));
  const readItems = () => JSON.parse(localStorage.getItem(dbKeyItems)) || [];
  const writeItems = (i) => localStorage.setItem(dbKeyItems, JSON.stringify(i));
  const getCurrentUser = () => JSON.parse(localStorage.getItem(sessionKey) || 'null');

  const $ = (id) => document.getElementById(id);
  const showToast = (msg, isErr=false) => { const t = $('toast'); if (!t) return; t.textContent = msg; t.style.backgroundColor = isErr? '#ef4444' : '#10b981'; t.style.bottom='28px'; setTimeout(()=>t.style.bottom='-140px',3000); };

  // require authentication for sensitive pages
  const requireAuthPages = ['report-lost.html','report-found.html','browse.html','admin.html'];
  const path = window.location.pathname.split('/').pop();
  if (requireAuthPages.includes(path)) {
    const user = getCurrentUser();
    if (!user) {
      // redirect to signin with returnTo
      const returnTo = encodeURIComponent(path);
      window.location.href = `signin.html?returnTo=${returnTo}`;
    }
  }

  // SIGNUP
  const signupForm = $('signup-form');
  if (signupForm) {
    signupForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const username = $('signup-username').value.trim();
      const password = $('signup-password').value;
      if (!username || !password) return showToast('Enter valid credentials', true);
      const users = readUsers();
      if (users.find(u=>u.username===username)) return showToast('Username exists', true);
      users.push({ username, password });


// Custom confirm modal helper (creates DOM if missing). Returns Promise<boolean>
function showCustomConfirm(title, text) {
  return new Promise((resolve) => {
    // create modal if not exists
    let modal = document.getElementById('custom-signout-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'custom-signout-modal';
      modal.className = 'modal-backdrop';
      modal.style.display = 'none';
      modal.innerHTML = `
        <div class="modal-content">
          <h3 id="csm-title" class="text-lg font-semibold text-white"></h3>
          <p id="csm-text" class="text-sm text-slate-300 mt-2"></p>
          <div class="mt-4 flex justify-end gap-3">
            <button id="csm-cancel" class="px-4 py-2 rounded-md border border-gray-700 text-slate-200">Cancel</button>
            <button id="csm-confirm" class="px-4 py-2 rounded-md bg-red-600 text-white">Sign Out</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    }
    // set texts
    document.getElementById('csm-title').textContent = title;
    document.getElementById('csm-text').textContent = text;
    modal.style.display = 'flex';
    const onConfirm = () => { cleanup(); resolve(true); };
    const onCancel = () => { cleanup(); resolve(false); };
    const cleanup = () => {
      const btnC = document.getElementById('csm-confirm');
      const btnX = document.getElementById('csm-cancel');
      if (btnC) btnC.removeEventListener('click', onConfirm);
      if (btnX) btnX.removeEventListener('click', onCancel);
      modal.style.display = 'none';
    };
    document.getElementById('csm-confirm').addEventListener('click', onConfirm);
    document.getElementById('csm-cancel').addEventListener('click', onCancel);
  });
}

// Avatar dropdown helper: closes when clicking outside


// Centralized sign-out flow using custom modal. Call this to sign out the user.
async function doSignOut() {
  const ok = await showCustomConfirm('Sign Out', 'Are you sure you want to sign out?');
  if (!ok) return false;
  localStorage.removeItem('collegeLF_currentUser');
  showToast('Signed out');
  // update nav to reflect signed out immediately (if on same page)
  try { updateNavAuth(); } catch(e) {}
  // redirect to signin after brief pause
  setTimeout(()=> { window.location.href = 'signin.html'; }, 700);
  return true;
}

function setupAvatarDropdown() {
  const btn = document.getElementById('avatar-btn');
  const dropdown = document.getElementById('avatar-dropdown');
  if (!btn || !dropdown) return;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('hidden');
  });
  // close on outside click
  document.addEventListener('click', (e) => {
    if (!dropdown.classList.contains('hidden')) {
      if (!dropdown.contains(e.target) && e.target !== btn) dropdown.classList.add('hidden');
    }
  });
}
      writeUsers(users);
      showToast('Registered — you can now sign in');
      setTimeout(()=>{ window.location.href='signin.html'; }, 900);
    });
  }

  // SIGNIN
  const signinForm = $('signin-form');
  if (signinForm) {
    // check if returnTo in URL
    const params = new URLSearchParams(window.location.search);
    const returnTo = params.get('returnTo');
    signinForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const username = $('signin-username').value.trim();
      const password = $('signin-password').value;
      const users = readUsers();
      const u = users.find(uu=>uu.username===username && uu.password===password);
      if (!u) return showToast('Invalid username or password', true);
      localStorage.setItem(sessionKey, JSON.stringify({ username }));
      showToast('Signed in');
      setTimeout(()=>{ if (returnTo) window.location.href = returnTo; else window.location.href = 'index.html'; }, 700);
    });
  }

  // sign out button (if present)
  const signoutBtn = $('signout-btn');
  if (signoutBtn) {
    signoutBtn.addEventListener('click', ()=>{ localStorage.removeItem(sessionKey); showToast('Signed out'); setTimeout(()=>{ window.location.href='signin.html'; },700); });
  }

  // helper to read an image file and return dataURL via Promise
  const readImageAsDataURL = (file) => new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  // report-lost form handling (with image)
  const lostForm = $('report-lost-form');
  if (lostForm) {
    lostForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = $('lost-item-id').value.trim();
      const name = $('lost-item-name').value.trim();
      if (!id || !name) return showToast('ID and Name required', true);
      const items = readItems();
      if (items.find(i=>i.id===id)) return showToast('Item ID exists', true);
      const imageFile = $('lost-image') ? $('lost-image').files[0] : null;
      const imageData = await readImageAsDataURL(imageFile);
      const payload = { id, name, owner: $('lost-item-owner').value.trim(), contact: $('lost-contact').value.trim(), location: $('lost-location').value.trim(), date: $('lost-date').value, description: $('lost-description').value.trim(), image: imageData || null, type:'lost', createdAt: new Date().toISOString() };
      items.push(payload); writeItems(items); showToast('Lost item saved'); lostForm.reset();
      setTimeout(()=> window.location.href = 'success-lost.html', 700);
    });
  }

  // report-found form handling (with image)
  const foundForm = $('report-found-form');
  if (foundForm) {
    foundForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = $('found-item-id').value.trim();
      const name = $('found-item-name').value.trim();
      if (!id || !name) return showToast('ID and Name required', true);
      const items = readItems();
      if (items.find(i=>i.id===id)) return showToast('Item ID exists', true);
      const imageFile = $('found-image') ? $('found-image').files[0] : null;
      const imageData = await readImageAsDataURL(imageFile);
      const payload = { id, name, finder: $('found-finder').value.trim(), finderContact: $('found-contact').value.trim(), location: $('found-location').value.trim(), date: $('found-date').value, description: $('found-description').value.trim(), image: imageData || null, type:'found', createdAt: new Date().toISOString() };
      items.push(payload); writeItems(items); showToast('Found item saved'); foundForm.reset();
      setTimeout(()=> window.location.href = 'success-found.html', 700);
    });
  }

  // render items for browse/admin
  window.renderItemsTable = (filter=null) => {
    const browseContainer = $('browse-content'); const adminContainer = $('admin-content'); const container = browseContainer || adminContainer; if (!container) return;
    const q = $('search-query')? $('search-query').value.trim().toLowerCase():''; const statusFilter = $('filter-status')? $('filter-status').value:'all';
    let items = readItems();
    if (filter && filter!=='all') items = items.filter(it=>it.type===filter);
    if (statusFilter!=='all') items = items.filter(it=>it.type===statusFilter);
    if (q) items = items.filter(it => (it.id+' '+it.name+' '+(it.location||'')+' '+(it.description||'')+' '+(it.owner||'')+' '+(it.finder||'')).toLowerCase().includes(q));
    if (items.length===0) { container.innerHTML='<p class=\"text-slate-400 p-6\">No items found.</p>'; return; }
    let html = '<div class=\"table-wrapper\"><table><thead><tr><th>ID</th><th>Name</th><th>Img</th><th>Type</th><th>Owner/Finder</th><th>Contact</th><th>Location</th><th>Date</th><th>Description</th><th>Actions</th></tr></thead><tbody>';
    items.forEach(it=>{
      const thumb = it.image ? `<img src=\"${it.image}\" class=\"item-thumb\"/>` : `<div class=\"item-thumb bg-gray-700 flex items-center justify-center text-xs text-slate-400\">No</div>`;
      html += `<tr><td>${it.id}</td><td>${it.name}</td><td>${thumb}</td><td class=\"capitalize\">${it.type}</td><td>${it.type==='lost'? (it.owner||'-'):(it.finder||'-')}</td><td>${it.type==='lost'? (it.contact||'-'):(it.finderContact||'-')}</td><td>${it.location||'-'}</td><td>${it.date||'-'}</td><td>${it.description||'-'}</td><td>`;
      if (it.type==='found') html += `<button onclick=\"claimItem('${it.id}')\" class=\"px-2 py-1 rounded-md border mr-2\">Claim</button>`;
      if (it.type==='lost') html += `<button onclick=\"markReturned('${it.id}')\" class=\"px-2 py-1 rounded-md border mr-2\">Mark Returned</button>`;
      html += `<button onclick=\"deleteItem('${it.id}')\" class=\"px-2 py-1 rounded-md border text-red-400\">Delete</button></td></tr>`;
    });
    html += '</tbody></table></div>';
    container.innerHTML = html;
  };

  // claim, markReturned, delete
  window.claimItem = (id) => { const items = readItems(); const item = items.find(i=>i.id===id); if (!item) return showToast('Not found', true); const claimer = prompt('Your name to claim:'); if (!claimer) return showToast('Cancelled',true); const contact = prompt('Your contact:'); if (!contact) return showToast('Cancelled',true); item.type='claimed'; item.claimedBy={name:claimer,contact,at:new Date().toISOString()}; writeItems(items); showToast('Item marked claimed'); if ($('browse-content')||$('admin-content')) renderItemsTable(); };
  window.markReturned = (id) => { const items = readItems(); const item = items.find(i=>i.id===id); if (!item) return showToast('Not found',true); item.type='claimed'; item.claimedBy={name:'Admin',at:new Date().toISOString()}; writeItems(items); showToast('Marked returned'); if ($('browse-content')||$('admin-content')) renderItemsTable(); };
  window.deleteItem = (id) => { const items = readItems(); const it = items.find(i=>i.id===id); if (!it) return showToast('Not found',true); if (confirm(`Delete ${id}?`)) { const remaining = items.filter(i=>i.id!==id); writeItems(remaining); showToast('Deleted'); if ($('browse-content')||$('admin-content')) renderItemsTable(); } };

  // show recent items on home if element present
  const recentEl = $('recent-items'); if (recentEl) { const latest = readItems().slice(-6).reverse(); if (latest.length===0) recentEl.textContent = 'No recent items yet.'; else { recentEl.innerHTML = latest.map(it=>`<div class=\"p-3 mb-2 rounded-lg bg-gray-800 border border-gray-700\"><div class=\"font-semibold text-white\">${it.name} <span class=\"text-sm text-slate-400\">(${it.id})</span></div><div class=\"text-sm text-slate-400\">${it.type} • ${it.location||'-'}</div></div>`).join(''); } }

  // auto-render on browse/admin
  if ($('browse-content')||$('admin-content')) renderItemsTable();

  // redirect if already signed in and on signin page
  if (window.location.pathname.endsWith('signin.html')) {
    const current = getCurrentUser();
    if (current) { window.location.href = 'index.html'; }
  }
});

// DYNAMIC NAV AUTH — updates Sign In / Sign Out in header
function updateNavAuth() {
  const nav = document.getElementById('nav-auth');
  if (!nav) return;
  const user = JSON.parse(localStorage.getItem('collegeLF_currentUser') || 'null');
  // layout: show links then auth button
  if (user) {
    nav.classList.add('nav-update');
    setTimeout(()=>nav.classList.remove('nav-update'), 800);
    const initials = (user.username || '').split(' ').map(s=>s[0]).join('').slice(0,2).toUpperCase();
    nav.innerHTML = `
      <a href="index.html" class="text-slate-200/80 hover:text-white">Home</a>
      <a href="browse.html" class="text-slate-200/80 hover:text-white">Browse</a>
      <a href="report-lost.html" class="text-slate-200/80 hover:text-white">Report Lost</a>
      <a href="report-found.html" class="text-slate-200/80 hover:text-white">Report Found</a>
      <a href="admin.html" class="text-slate-200/80 hover:text-white">Admin</a>
      <div class="ml-3 flex items-center gap-2 relative">
        <button id="avatar-btn" class="w-9 h-9 rounded-full bg-gradient-to-br from-purple-600 to-pink-500 text-white font-semibold flex items-center justify-center">${initials}</button>
        <div id="avatar-dropdown" class="hidden absolute right-0 mt-10 w-44 bg-gray-800 border border-gray-700 rounded-md p-2 shadow-lg z-50">
          <div class="px-2 py-2 text-sm text-slate-300">Signed in as <strong>${user.username}</strong></div>
          <div class="border-t border-gray-700 my-2"></div>
          <a href="index.html" class="block px-2 py-2 rounded hover:bg-gray-700 text-slate-200">Profile</a>
          <button id="dropdown-signout" class="w-full text-left px-2 py-2 mt-1 rounded hover:bg-gray-700 text-red-400">Sign Out</button>
        </div>
      </div>
    `;
    // setup handlers
    setupAvatarDropdown();
    const ddSign = document.getElementById('dropdown-signout');
    if (ddSign) {
      ddSign.addEventListener('click', async () => {
        await doSignOut();
      });
    }
    const btnSign = document.getElementById('btn-signout');
    if (btnSign) {
      btnSign.addEventListener('click', async () => {
        await doSignOut();
      });
    }
  } else {

    nav.innerHTML = `
      <a href="signin.html" class="ml-2 px-4 py-2 rounded-md border border-gray-700 text-slate-200">Sign In</a>
      <a href="signup.html" class="ml-2 px-4 py-2 rounded-md border border-gray-700 text-slate-200">Sign Up</a>
    `;
  }
}

// call on load
updateNavAuth();
// Also call after major actions that change auth state (optional)
