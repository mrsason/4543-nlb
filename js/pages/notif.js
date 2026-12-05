/* 🔔 Hộp thông báo: xem lại thông báo 30 ngày */
import { api } from '../api.js';
import { esc, when, empty, card } from '../ui.js';
import { pushCard } from '../push.js';

export async function render(v) {
  const list = await api.notifs();
  const unread = list.filter(n => !n.read_at).length;
  v.innerHTML = (await pushCard(true)) + card(`Thông báo 30 ngày`, list.length ? `<div class="nlist">${list.map(n => `<a class="ni ${n.read_at ? '' : 'new'}" href="${esc(n.url || '#home')}"><b>${esc(n.title)}</b>${n.body ? `<span>${esc(n.body)}</span>` : ''}<small>${when(n.created_at)}</small></a>`).join('')}</div>` : empty('Chưa có thông báo.'), 'g', unread ? unread + ' chưa đọc' : '');
  if (unread) api.notifRead().catch(() => {});
}
