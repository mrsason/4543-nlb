/* 📣 Bài share (QL): máy chủ lấy bài 2 trang nguồn → AI viết lại → tự đăng fanpage shop → NV share; bài khả nghi chờ duyệt; gỡ / ghim link */
import { api } from '../api.js';
import { confirmBox, esc, card, empty, toast, errMsg, when } from '../ui.js';
import { S } from '../state.js';
import { dangTuAnhCard, dangTuAnhBind } from '../dangtuanh.js';

const HIEN_MAX = 5;
export const baiImg = (b, cls = '') => b.img ? `<img class="bs-img ${cls}" src="${esc(b.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=&quot;bs-img bs-no ${cls}&quot;>📣</span>'">`
  : `<span class="bs-img bs-no ${cls}">${b.src === 'ghim' ? '📌' : '📣'}</span>`;
const gio = s => s ? String(s).slice(11, 16) + ' ' + String(s).slice(8, 10) + '/' + String(s).slice(5, 7) : '';
/* bài NV đang share: link ghim trước, rồi bài tự lấy còn trong 5 bài mới nhất */
export const dangShare = L => [...L.filter(b => b.status === 'dang' && b.src === 'ghim'), ...L.filter(b => b.status === 'dang' && b.src === 'auto' && b.hien).slice(0, HIEN_MAX)];

export async function render(v) {
  let L = [], R = [];
  try { [L, R] = await Promise.all([api.baiList(), api.repostList().catch(() => [])]); } catch (e) { v.innerHTML = empty('Chưa tải được bài share: ' + esc(errMsg(e))); return; }
  const giu = L.filter(b => b.status === 'giu'), cho = L.filter(b => b.status === 'cho'), dang = dangShare(L);
  const ai = L.filter(b => b.src === 'auto' && b.xet_by === 'ai' && b.status !== 'giu').slice(0, 8);
  let h = '';
  /* 🗞️ bài trang nguồn bị giữ: ảnh có tên / địa chỉ shop khác → anh sửa chữ nếu cần rồi bấm Đăng fanpage */
  const rg = R.filter(r => r.status === 'giu');
  if (rg.length) h += card(`🗞️ Bài trang nguồn chờ anh duyệt (${rg.length})`, rg.map(r => `<div class="rp" data-id="${esc(r.id)}">
      <div class="rp-anh">${(r.imgs || []).map(x => `<span class="rp-i${x.bo ? ' bo' : ''}"><img src="${esc(x.u || x.g)}" alt="" loading="lazy" referrerpolicy="no-referrer">${x.bo ? '<b>✖ không đăng</b>' : ''}</span>`).join('') || '<span class="mut sm">Không có ảnh</span>'}</div>
      <div class="bs-warn">🤖 ${esc(r.ly_do || 'AI thấy bất thường')}</div>
      <textarea class="rp-t" rows="7">${esc(r.bai || '')}</textarea>
      <div class="bs-m">Từ ${esc(r.page || 'trang nguồn')} · lấy ${esc(when(r.lay_at))}</div>
      <div class="bs-a"><button class="btn sm" data-rp="dang">✅ Đăng fanpage</button><button class="btn sm ghost red" data-rp="bo">✖ Bỏ</button>${r.src_url ? `<a class="btn sm ghost" href="${esc(r.src_url)}" target="_blank" rel="noopener">↗</a>` : '<span></span>'}</div></div>`).join(''), 'p');
  if (giu.length) h += card(`⚠️ Bài khả nghi – chờ anh duyệt (${giu.length})`, giu.map(b => `<div class="bs-p">${baiImg(b)}<div class="bs-x">
      <b>${esc(b.t)}</b>${b.tt ? `<div class="bs-tt">${esc(b.tt)}</div>` : ''}<div class="bs-warn">🤖 ${esc(b.ly_do || 'AI thấy bất thường')}</div><div class="bs-m">Lấy ${esc(gio(b.luc))}</div></div>
      <div class="bs-a"><button class="btn sm" data-x="dang" data-k="${esc(b.k)}">✅ Duyệt đăng</button><button class="btn sm ghost red" data-x="bo" data-k="${esc(b.k)}">✖ Bỏ</button><a class="btn sm ghost" href="${esc(b.u)}" target="_blank" rel="noopener">↗</a></div></div>`).join(''), 'p');
  h += dangTuAnhCard();
  if (cho.length) h += `<div class="note">🤖 AI đang soát ${cho.length} bài vừa lấy…</div>`;
  h += card(`📣 Đang cho NV share (${dang.length})`, (dang.length ? dang.map(b => `<div class="bs-p sm">${baiImg(b, 'sm')}<div class="bs-x">
      <b>${b.src === 'ghim' ? '<span class="bs-pin">GHIM</span>' : ''}${esc(b.t)}</b>${b.tt ? `<div class="bs-tt">${esc(b.tt)}</div>` : ''}
      <div class="bs-m">${b.src === 'ghim' ? 'Link anh ghim' : (b.xet_by === 'ai' ? '🤖 AI duyệt' : b.xet_by === 'fb' ? '📘 Anh tự đăng' : '✅ Anh duyệt') + ' · lấy ' + esc(gio(b.luc))}</div></div>
      <div class="bs-a col"><a class="btn sm ghost" href="${esc(b.u)}" target="_blank" rel="noopener">↗</a><button class="btn sm ghost red" data-x="go" data-k="${esc(b.k)}">Gỡ</button></div></div>`).join('') : empty('Chưa có bài nào.'))
    + `<div class="bs-pinrow"><input id="bsu" inputmode="url" placeholder="Dán link bài Facebook để ghim…"><button class="btn sm" id="bsg">📌 Ghim</button></div>
      <button class="btn wide ghost" id="bsl">🔄 Lấy bài trang nguồn ngay</button>
      <p class="mut sm">Máy chủ tự chạy (không cần mở máy tính): <b>9:00 và 15:00</b> lấy 5 bài mới nhất mỗi trang nguồn → AI bỏ bài video / không bán hàng, viết lại đúng quy tắc fanpage, soát chữ trên ảnh → bài sạch <b>tự đăng fanpage shop</b> và giao NV share; ảnh có tên / địa chỉ / SĐT shop khác thì giữ lại chờ anh duyệt.${S.settings.REPOST_LAST ? ` Lần lấy gần nhất ${esc(when(S.settings.REPOST_LAST.at))}: ${S.settings.REPOST_LAST.n} bài, ${S.settings.REPOST_LAST.moi} bài mới.` : ''}</p>`, 'g', HIEN_MAX + ' bài mới + link ghim');
  const rx = R.filter(r => r.status !== 'giu').slice(0, 10);
  const RT = { dang: 'Đã đăng', bo: 'Bỏ', xoa: 'Anh bỏ', loi: 'Lỗi', ai_ok: 'Đang đăng' };
  if (rx.length) h += card('🗞️ Bài trang nguồn gần đây', rx.map(r => `<div class="bs-r"><span class="bs-st ${r.status === 'dang' ? 'dang' : r.status === 'loi' ? 'go' : 'bo'}">${RT[r.status] || esc(r.status)}</span>
      <span>${r.fb_url ? `<a href="${esc(r.fb_url)}" target="_blank" rel="noopener">${esc((r.bai || '').split('\n')[0] || r.id)}</a>` : esc((r.bai || '').split('\n')[0] || r.ly_do || r.id)}${r.status !== 'dang' && r.ly_do ? `<small class="mut"> · ${esc(r.ly_do)}</small>` : ''}</span><small>${esc(when(r.lay_at))}</small></div>`).join(''), '');
  if (ai.length) h += card('🗂️ Bài đã lấy gần đây', ai.map(b => `<div class="bs-r"><span class="bs-st ${b.status}">${{ dang: 'Đăng', bo: 'Bỏ', go: 'Gỡ', cho: 'Chờ' }[b.status] || b.status}</span><span>${esc(b.t)}</span><small>${esc(gio(b.luc))}</small></div>`).join(''), '');
  v.innerHTML = h; dangTuAnhBind(v, () => render(v));
  v.onclick = async e => {
    const rp = e.target.closest('[data-rp]');
    if (rp) { const box = rp.closest('.rp'), id = box.dataset.id, dang = rp.dataset.rp === 'dang';
      if (!await confirmBox(dang ? 'Đăng bài này lên fanpage shop ngay?' : 'Bỏ bài này?', dang ? 'Đăng' : 'Bỏ')) return;
      const nut = box.querySelectorAll('[data-rp]'); nut.forEach(b => b.disabled = true); rp.textContent = dang ? '⏳ Đang đăng…' : '⏳';
      try { if (dang) await api.repostDang(id, box.querySelector('.rp-t').value); else await api.repostBo(id);
        toast(dang ? 'Đã đăng fanpage + giao NV share' : 'Đã bỏ bài', 'ok'); render(v); }
      catch (er) { nut.forEach(b => b.disabled = false); rp.textContent = dang ? '✅ Đăng fanpage' : '✖ Bỏ'; toast(errMsg(er), 'err'); } return; }
    const x = e.target.closest('[data-x]');
    if (x) { x.disabled = true; try { await api.baiXet(x.dataset.k, x.dataset.x); toast({ dang: 'Đã đăng cho NV share', bo: 'Đã bỏ bài', go: 'Đã gỡ bài' }[x.dataset.x], 'ok'); render(v); } catch (er) { x.disabled = false; toast(errMsg(er), 'err'); } return; }
    if (e.target.closest('#bsg')) { const u = v.querySelector('#bsu').value.trim(); if (!u) return toast('Dán link bài Facebook trước', 'err');
      // lọc trùng: link / số bài đã có trong danh sách đang hiện → không ghim thêm
      const pid = s => (String(s || '').match(/(\d{10,})(?!.*\d{10,})/) || [])[1] || '', p0 = pid(u), nu = s => String(s || '').replace(/[?#].*$/, '').replace(/\/$/, '');
      const co = L.find(b => b.hien !== false && b.status !== 'go' && b.status !== 'bo' && (nu(b.u) === nu(u) || (p0 && (pid(b.k) === p0 || pid(b.u) === p0))));
      if (co) return toast('Bài này đã có trong danh sách share: ' + String(co.t || '').slice(0, 60), 'err');
      const g = e.target.closest('#bsg'); g.disabled = true;
      try { await api.baiGhim(u); toast('Đã ghim · đang lấy tiêu đề, ảnh bài…', 'ok');
        const k = (await api.baiList().catch(() => [])).find(b => b.src === 'ghim' && b.u === u)?.k;
        const r = await api.fn('ghim_meta', k ? { k } : {}).catch(() => null);
        if (r?.trung) toast('Link ghim trùng bài đang có (' + String(r.trung).slice(0, 50) + ') – đã ẩn bản ghim', 'warn');
        render(v); } catch (er) { g.disabled = false; toast(errMsg(er), 'err'); } return; }
    const l = e.target.closest('#bsl');
    if (l) { l.disabled = true; l.textContent = '⏳ Đang gửi lệnh lấy bài…';
      try { const r = await api.baiLay(); const ap = String(r?.apify || '');
        toast(/^lỗi/.test(ap) ? ap : ap ? 'Đã gửi lệnh lấy bài trang nguồn – AI viết lại + đăng trong 5–15 phút, xong sẽ báo anh' : (r?.n ? `Đã soát ${r.n} bài mới` : 'Fanpage chưa có bài mới'), /^lỗi/.test(ap) ? 'err' : 'ok'); } catch (er) { toast(errMsg(er), 'err'); }
      render(v); }
  };
}
