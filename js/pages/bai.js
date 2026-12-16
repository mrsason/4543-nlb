/* 📣 Bài share (QL): bài fanpage tự lấy → AI soát địa chỉ shop khác → tự đăng; bài khả nghi chờ duyệt; gỡ / ghim link */
import { api } from '../api.js';
import { esc, card, empty, toast, errMsg } from '../ui.js';

const HIEN_MAX = 5;
export const baiImg = (b, cls = '') => b.img ? `<img class="bs-img ${cls}" src="${esc(b.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=&quot;bs-img bs-no ${cls}&quot;>📣</span>'">`
  : `<span class="bs-img bs-no ${cls}">${b.src === 'ghim' ? '📌' : '📣'}</span>`;
const gio = s => s ? String(s).slice(11, 16) + ' ' + String(s).slice(8, 10) + '/' + String(s).slice(5, 7) : '';
/* bài NV đang share: link ghim trước, rồi bài tự lấy còn trong 5 bài mới nhất */
export const dangShare = L => [...L.filter(b => b.status === 'dang' && b.src === 'ghim'), ...L.filter(b => b.status === 'dang' && b.src === 'auto' && b.hien).slice(0, HIEN_MAX)];

export async function render(v) {
  let L = [];
  try { L = await api.baiList(); } catch (e) { v.innerHTML = empty('Chưa tải được bài share: ' + esc(errMsg(e))); return; }
  const giu = L.filter(b => b.status === 'giu'), cho = L.filter(b => b.status === 'cho'), dang = dangShare(L);
  const ai = L.filter(b => b.src === 'auto' && b.xet_by === 'ai' && b.status !== 'giu').slice(0, 8);
  let h = '';
  if (giu.length) h += card(`⚠️ Bài khả nghi – chờ anh duyệt (${giu.length})`, giu.map(b => `<div class="bs-p">${baiImg(b)}<div class="bs-x">
      <b>${esc(b.t)}</b>${b.tt ? `<div class="bs-tt">${esc(b.tt)}</div>` : ''}<div class="bs-warn">🤖 ${esc(b.ly_do || 'AI thấy bất thường')}</div><div class="bs-m">Lấy ${esc(gio(b.luc))}</div></div>
      <div class="bs-a"><button class="btn sm" data-x="dang" data-k="${esc(b.k)}">✅ Duyệt đăng</button><button class="btn sm ghost red" data-x="bo" data-k="${esc(b.k)}">✖ Bỏ</button><a class="btn sm ghost" href="${esc(b.u)}" target="_blank" rel="noopener">↗</a></div></div>`).join(''), 'p');
  if (cho.length) h += `<div class="note">🤖 AI đang soát ${cho.length} bài vừa lấy…</div>`;
  h += card(`📣 Đang cho NV share (${dang.length})`, (dang.length ? dang.map(b => `<div class="bs-p sm">${baiImg(b, 'sm')}<div class="bs-x">
      <b>${b.src === 'ghim' ? '<span class="bs-pin">GHIM</span>' : ''}${esc(b.t)}</b>${b.tt ? `<div class="bs-tt">${esc(b.tt)}</div>` : ''}
      <div class="bs-m">${b.src === 'ghim' ? 'Link anh ghim' : (b.xet_by === 'ai' ? '🤖 AI duyệt' : '✅ Anh duyệt') + ' · lấy ' + esc(gio(b.luc))}</div></div>
      <div class="bs-a col"><a class="btn sm ghost" href="${esc(b.u)}" target="_blank" rel="noopener">↗</a><button class="btn sm ghost red" data-x="go" data-k="${esc(b.k)}">Gỡ</button></div></div>`).join('') : empty('Chưa có bài nào.'))
    + `<div class="bs-pinrow"><input id="bsu" inputmode="url" placeholder="Dán link bài Facebook để ghim…"><button class="btn sm" id="bsg">📌 Ghim</button></div>
      <button class="btn wide ghost" id="bsl">🔄 Lấy bài fanpage ngay</button>
      <p class="mut sm">9h và 13h tự lấy 5 bài mới nhất. AI soát chữ + hình: bài có tên/địa chỉ shop khác bị giữ lại chờ anh duyệt, còn lại tự đăng và báo anh.</p>`, 'g', HIEN_MAX + ' bài mới + link ghim');
  if (ai.length) h += card('🗂️ Bài đã lấy gần đây', ai.map(b => `<div class="bs-r"><span class="bs-st ${b.status}">${{ dang: 'Đăng', bo: 'Bỏ', go: 'Gỡ', cho: 'Chờ' }[b.status] || b.status}</span><span>${esc(b.t)}</span><small>${esc(gio(b.luc))}</small></div>`).join(''), '');
  v.innerHTML = h;
  v.onclick = async e => {
    const x = e.target.closest('[data-x]');
    if (x) { x.disabled = true; try { await api.baiXet(x.dataset.k, x.dataset.x); toast({ dang: 'Đã đăng cho NV share', bo: 'Đã bỏ bài', go: 'Đã gỡ bài' }[x.dataset.x], 'ok'); render(v); } catch (er) { x.disabled = false; toast(errMsg(er), 'err'); } return; }
    if (e.target.closest('#bsg')) { const u = v.querySelector('#bsu').value.trim(); if (!u) return toast('Dán link bài Facebook trước', 'err');
      try { await api.baiGhim(u); toast('Đã ghim, NV thấy ngay', 'ok'); render(v); } catch (er) { toast(errMsg(er), 'err'); } return; }
    const l = e.target.closest('#bsl');
    if (l) { l.disabled = true; l.textContent = '⏳ Đang lấy bài + AI soát… (≤ 1 phút)';
      try { const r = await api.baiLay(); toast(r?.n ? `Đã soát ${r.n} bài mới` : 'Fanpage chưa có bài mới', 'ok'); } catch (er) { toast(errMsg(er), 'err'); }
      render(v); }
  };
}
