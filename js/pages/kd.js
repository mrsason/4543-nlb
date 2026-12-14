/* 📈 Kinh doanh: khách hàng theo khu · cơ hội trong tháng · doanh thu quy đổi
   Nội dung để trong kho số (kv 'kd') — quản lý cập nhật, không cần sửa app */
import { S } from '../state.js';
import { esc, seg, empty, vnDate, dm, fmt } from '../ui.js';

let TAB = 'kh';
const LOAI = { luong: ['💰', 'Ngày lương', 'lg'], km: ['🏷️', 'Khuyến mãi', 'km'], mua: ['🌊', 'Mùa vụ', 'mv'] };
const d2 = s => dm(s);   // 2026-12-05 → 05/12
const span = c => c.tu === c.den ? d2(c.tu) : `${d2(c.tu)} – ${d2(c.den)}`;

export async function render(v, [sub]) {
  if (['kh', 'ch', 'qd'].includes(sub)) TAB = sub;
  const D = S.kv.kd;
  let h = seg('kd', [['kh', 'Khách hàng'], ['ch', 'Cơ hội tháng'], ['qd', 'DT quy đổi']], TAB);
  if (!D) { v.innerHTML = h + empty('Chưa có nội dung kinh doanh. Quản lý sẽ cập nhật sớm.'); bind(v); return; }
  h += TAB === 'kh' ? kh(D) : TAB === 'ch' ? ch(D) : qd(D.qd || {});
  v.innerHTML = h; bind(v);
}
function bind(v) {
  v.onclick = e => { const b = e.target.closest('[data-seg="kd"] button'); if (b) { TAB = b.dataset.v; render(v, []); }
    const k = e.target.closest('[data-kv]'); if (k) k.closest('.kd-z').classList.toggle('open'); };
  v.oninput = e => { if (e.target.closest('.qd-calc')) calc(v); };
  if (TAB === 'qd') calc(v);
}

/* 1 · Khách hàng: 7 khu + lịch tiền về */
function kh(D) {
  const me = S.me?.ten || '';
  const mine = (D.kv || []).find(z => me && z.pt === me);
  const z = (D.kv || []).map(x => `<section class="kd-z${x === mine ? ' me open' : ''}">
    <div class="kd-zh" data-kv><b>${esc(x.id)}</b><div><div class="t">${esc(x.ten)}</div><small>${esc(x.pt)}${x.ht ? ' · hỗ trợ ' + esc(x.ht) : ''} · ${esc(x.km)}</small></div><i>›</i></div>
    <dl><dt>👥 Khách là ai</dt><dd>${esc(x.ai)}</dd><dt>💰 Có tiền khi nào</dt><dd>${esc(x.tien)}</dd><dt>🛒 Nên bán</dt><dd>${esc(x.ban)}</dd><dt>📣 Tiếp cận</dt><dd>${esc(x.cach)}</dd><dt>📄 Tờ rơi</dt><dd>${esc(x.tuyen)}</dd></dl></section>`).join('');
  return `<p class="mut sm kd-lead">7 khu quanh siêu thị, mỗi khu có 1 bạn phụ trách. ${mine ? '<b>Khu của bạn tô vàng, đã mở sẵn.</b> ' : ''}Bấm tên khu để xem.</p>${z}
    <section class="card"><div class="band g"><span>💰 Lịch tiền về trong tháng</span></div><div class="kd-tl">${(D.tien || []).map(r => `<div><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div>`).join('')}</div>
    <p class="mut sm cb">Đẩy tờ rơi, nhắn Zalo 2 ngày trước ngày tiền về.</p></section>`;
}

/* 2 · Cơ hội trong tháng: đang diễn ra / sắp tới / đã qua */
function ch(D) {
  const t = vnDate(), L = [...(D.ch || [])].sort((a, b) => a.tu.localeCompare(b.tu));
  const now = L.filter(c => c.tu <= t && c.den >= t), next = L.filter(c => c.tu > t), past = L.filter(c => c.den < t);
  const item = c => { const [ic, lb, cl] = LOAI[c.loai] || LOAI.km;
    return `<div class="kd-c ${cl}"><div class="kd-ct"><span class="kd-tag">${ic} ${lb}</span><span class="kd-d">${span(c)}</span></div><b>${esc(c.ten)}</b>
      ${c.ban ? `<div class="kd-r"><i>🛒</i>${esc(c.ban)}</div>` : ''}${c.lam ? `<div class="kd-r"><i>✅</i>${esc(c.lam)}</div>` : ''}${c.ai ? `<div class="kd-r mut"><i>👤</i>${esc(c.ai)}</div>` : ''}</div>`; };
  const blk = (ti, cl, a) => a.length ? `<div class="kd-bh ${cl}">${ti} · ${a.length}</div>${a.map(item).join('')}` : '';
  const th = +(D.thang || t).slice(5, 7);
  return `<section class="card"><div class="band p"><span>📅 Cơ hội tháng ${th}</span><small>Cập nhật ${esc(D.capNhat || '')}</small></div><div class="cb">
    ${blk('🔥 Đang diễn ra', 'on', now)}${blk('⏭️ Sắp tới', 'nx', next)}${past.length ? `<details class="kd-past"><summary>Đã qua · ${past.length}</summary>${past.map(item).join('')}</details>` : ''}</div></section>
    <section class="card"><div class="band b"><span>📌 Việc mỗi bạn cần làm</span></div><div class="kd-tl">${(D.viec || []).map(r => `<div><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div>`).join('')}</div></section>`;
}

/* 3 · Doanh thu quy đổi */
function qd(Q) {
  const N = Q.nganh || [], X = Q.xuat || [];
  return `<section class="card"><div class="band b"><span>🧮 Tính nhanh doanh thu quy đổi</span></div><div class="cb qd-calc">
      <select id="qn">${N.map(([n, k], i) => `<option value="${k}"${i === 1 ? ' selected' : ''}>${esc(n)} · ${k}%</option>`).join('')}<option value="15">Cho vay tiền mặt · 15%</option></select>
      <input id="qg" type="number" inputmode="decimal" min="0" step="0.1" value="1" aria-label="Giá bán (triệu)"><div class="qd-out" id="qo"></div></div></section>
    <section class="card"><div class="band b"><span>Hệ số quy đổi theo ngành hàng</span><small>Cao → thấp</small></div><div class="qd-ls">
      ${N.map(([n, k]) => `<div><span>${esc(n)}</span><i style="width:${Math.min(100, k / 6)}%"></i><b>${k}%</b></div>`).join('')}</div></section>
    <section class="card"><div class="band p"><span>Hệ số theo hình thức xuất</span></div><div class="qd-ls x">
      ${X.map(([n, k]) => `<div><span>${esc(n)}</span><b>${k}%</b></div>`).join('')}</div>
      <div class="cb">${(Q.ghi || []).map(g => `<p class="kd-note">⚠️ ${esc(g)}</p>`).join('')}
      <p class="mut sm">Mẹo: bán kèm sim, bảo hiểm, phụ kiện, dịch vụ bảo hành có hệ số cao nhất — mỗi 1 triệu bán được tính 3–6 triệu doanh thu quy đổi.</p></div></section>`;
}
function calc(v) {
  const k = +(v.querySelector('#qn')?.value || 0), g = +(v.querySelector('#qg')?.value || 0), o = v.querySelector('#qo'); if (!o) return;
  o.innerHTML = `${fmt(g, g % 1 ? 1 : 0)} tr × ${k}% = <b>${fmt(g * k / 100, 2)} tr</b> doanh thu quy đổi`;
}
