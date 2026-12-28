/* 🔔 Hộp thông báo: xem lại thông báo 30 ngày */
import { api } from '../api.js';
import { esc, when, empty, card } from '../ui.js';
import { pushCard } from '../push.js';

let XEM_CU = false;
export async function render(v) {
  const list = await api.notifs();
  const unread = list.filter(n => !n.read_at).length;
  // 28/12: đã đọc thì ẩn khỏi danh sách (bấm "Xem lại đã đọc" nếu cần)
  const docRoi = list.filter(n => n.read_at), hien = XEM_CU ? list : list.filter(n => !n.read_at);
  v.innerHTML = (await pushCard(true)) + card(`Thông báo`, (hien.length ? `<div class="nlist">${hien.map(n => `<a class="ni ${n.read_at ? '' : 'new'}" href="${esc(n.url || '#home')}"><b>${esc(n.title)}</b>${n.body ? `<span>${esc(n.body)}</span>` : ''}<small>${when(n.created_at)}</small></a>`).join('')}</div>` : empty('Không còn thông báo chưa đọc.')) + (docRoi.length ? `<button class="link-btn" id="xcu">${XEM_CU ? 'Ẩn thông báo đã đọc' : `Xem lại ${docRoi.length} thông báo đã đọc (30 ngày)`}</button>` : ''), 'g', unread ? unread + ' chưa đọc' : '');
  const x = v.querySelector('#xcu'); if (x) x.onclick = () => { XEM_CU = !XEM_CU; render(v); };
  if (unread) api.notifRead().catch(() => {});
}
