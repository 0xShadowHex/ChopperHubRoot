const $ = (selector) => document.querySelector(selector);
const isDirectFile = window.location.protocol === 'file:';
if (!isDirectFile) document.querySelector('.brand img').src = '/chopperhublogo.png';

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
}

async function loadLeaderboard() {
  if (isDirectFile) {
    const rows = [{ username: 'Shadow', hit_count: 1280 }, { username: 'Chopper', hit_count: 846 }, { username: 'Servant', hit_count: 391 }];
    $('#leaderboard').innerHTML = rows.map((row, index) => `<tr><td>${index + 1}</td><td>${escapeHtml(row.username)}</td><td class="right">${row.hit_count.toLocaleString()}</td></tr>`).join('');
    $('#status').textContent = 'Local preview data · deploy to Vercel for live data';
    return;
  }
  const status = $('#status');
  try {
    const response = await fetch('/api/leaderboard', { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('Unable to load leaderboard');
    const rows = await response.json();
    $('#leaderboard').innerHTML = rows.length ? rows.map((row, index) => `<tr><td>${index + 1}</td><td>${escapeHtml(row.username)}</td><td class="right">${Number(row.hit_count).toLocaleString()}</td></tr>`).join('') : '<tr><td colspan="3">No hits recorded yet.</td></tr>';
    status.textContent = `${rows.length} ranked user${rows.length === 1 ? '' : 's'}`;
  } catch (error) {
    status.textContent = 'Leaderboard is temporarily unavailable.';
  }
}

async function loadSession() {
  if (isDirectFile) {
    const button = document.querySelector('#auth-area a');
    button.href = '#';
    button.innerHTML = '<svg class="discord-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.54 5.36A16.4 16.4 0 0 0 15.5 4.1l-.5 1.02a15.2 15.2 0 0 0-6 0L8.5 4.1a16.4 16.4 0 0 0-4.04 1.26C1.9 9.2 1.2 12.95 1.55 16.65a16.6 16.6 0 0 0 4.98 2.51l1.2-1.63c-.66-.24-1.3-.54-1.9-.9l.47-.36c3.66 1.72 7.63 1.72 11.25 0l.48.36c-.6.36-1.24.66-1.9.9l1.2 1.63a16.6 16.6 0 0 0 4.98-2.51c.4-4.32-.68-8.03-2.77-11.29ZM8.48 15.32c-1.1 0-2-.99-2-2.2s.88-2.2 2-2.2 2 .99 2 2.2-.88 2.2-2 2.2Zm7.04 0c-1.1 0-2-.99-2-2.2s.88-2.2 2-2.2 2 .99 2 2.2-.88 2.2-2 2.2Z"/><\/svg><span class="login-label">Discord Login<\/span><span>↗<\/span>';
    button.addEventListener('click', (event) => { event.preventDefault(); alert('Deploy this folder to Vercel and configure the environment variables before using Discord login.'); });
    return;
  }
  try {
    const response = await fetch('/api/me', { headers: { Accept: 'application/json' } });
    if (!response.ok) return;
    const user = await response.json();
    if (!user.authenticated) return;
    $('#auth-area').innerHTML = `<div class="user-pill"><span>${escapeHtml(user.username)}</span><a class="logout" href="/api/auth/logout">Log out</a></div>`;
    $('#account').classList.remove('hidden');
    $('#login-note').classList.add('hidden');
    $('#welcome').textContent = `${user.username}'s private hits`;
    $('#my-hits').textContent = Number(user.hit_count).toLocaleString();
  } catch (_) {}
}

$('#refresh').addEventListener('click', loadLeaderboard);
loadLeaderboard();
loadSession();
