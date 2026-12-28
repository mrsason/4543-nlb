/* 🎯 Cam kết số: QL mở kỳ (chọn NV, doanh thu và/hoặc môn thi đua) → NV cam kết số + hành động mỗi ngày
   → mỗi ngày có việc "Hành động cam kết" hạn 17h (ca chiều 19h), up ảnh, AI kiểm → hết kỳ: ảnh tổng kết gửi QL */
import { api } from '../api.js';
import { S, isQL, workers, roundInfo, soldIn, suggestCommit, suggestInfo, staffById, E, lk, myLK } from '../state.js';
import { esc, fmt, pct, dm, dayLabel, when, vnDate, addDays, dowOf, sheet, toast, errMsg, bar, cls, card, empty, confirmBox, avatar, fold } from '../ui.js';

/* ---- thi đua: môn đo được (theo LKNV mới nhất) + số NV làm được trong kỳ ---- */
const SLRE = /^(sim|vas|nap rut|may lanh|may nuoc nong|den nang luong|den nlmt|mo the)/;
const bo = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
export const unitOf = n => { const m = (E.mons() || []).find(o => o.n === n); return m?.u || (SLRE.test(bo(n)) ? 'SL' : 'DT'); };
export const monList = () => { const l = E.lastLK(); return l ? Object.keys(l.tg || {}) : (E.mons() || []).map(o => o.n); };
const inRound = (r, sid) => !r.nv || !r.nv.length || r.nv.map(String).includes(String(sid));
function nvKey(o, staff) { return o && Object.keys(o.nv || {}).find(n => fold(n) === fold(staff.ten) || String(o.nv[n].ma) === String(staff.id)); }
export function tdIn(staff, mon, from, to) {   // số NV làm được của 1 môn trong kỳ = (% LK cuối − % LK trước kỳ) × target siêu thị ÷ 7
  const A = E.lkList().filter(x => x.den <= to).pop(); if (!A || A.den < from) return { so: 0, co: false };
  const B = E.lkList().filter(x => x.den < from && x.den.slice(0, 7) === A.den.slice(0, 7)).pop();
  const ka = nvKey(A, staff), kb = nvKey(B, staff); const pa = ka ? +(A.nv[ka].td || {})[mon] || 0 : 0, pb = kb ? +(B.nv[kb].td || {})[mon] || 0 : 0;
  const tg = +(A.tg || {})[mon] || 0, x = Math.max(0, (pa - pb) / 100 * tg / 7);
  // 28/12 (Kha duyệt): chấm môn thi đua theo % DỰ KIẾN hoàn thành tháng lúc cuối kỳ ≥ 100% = Đạt; so với % dự kiến đầu kỳ (LKNV trước kỳ)
  const pdk = (L, st) => { if (!L) return 0; const c = E.calcLK(L), n = c && (c.nv.find(o => String(o.ma) === String(st.id)) || c.nv.find(o => fold(o.ten) === fold(st.ten))); const w = n && (n.rows || []).find(o => o.n === mon); return w && w.has ? w.pdk : 0; };
  const p1 = pdk(A, staff), p0 = B ? pdk(B, staff) : 0;
  return { so: unitOf(mon) === 'SL' ? Math.round(x) : Math.round(x * 100) / 100, co: true, den: A.den, den0: B?.den || null, p0, p1, d: p1 - p0, dat: p1 >= 100 - 1e-9 };
}
/* 3 NV thấp nhất theo bảng lũy kế (hạng DT / thi đua tổng / máy lọc nước) → id tài khoản */
export function bottom3(k) {
  const c = lk(); if (!c) return [];
  const f = { dt: 'p', td: 'somon', mln: 'mln' }[k], nv = workers().filter(s => s.role === 'nv');
  return [...c.nv].filter(n => !n.thieu).sort((a, b) => a[f] - b[f])
    .map(n => (nv.find(s => String(s.id) === String(n.ma)) || nv.find(s => fold(s.ten) === fold(n.ten)))?.id).filter(Boolean).slice(0, 3);
}
const mlnOf = () => monList().find(m => bo(m).includes('may loc nuoc'));
/* thi đua tổng: các môn NV chưa về đích + số cần bán trong kỳ để dự kiến ≥ 100% */
export function tdtList(r, staff) {
  const c = lk(), me = myLK(c, staff.id); if (!c || !me) return [];
  const den = r.to_d.slice(0, 7) === c.s.den.slice(0, 7) ? Math.min(c.N, +r.to_d.slice(8)) : c.N;
  return me.rows.filter(x => !(x.has && x.pdk >= 100 - 1e-9)).map(x => ({ mon: x.n, u: x.u, pdk: x.has ? x.pdk : 0, can: Math.max(0, x.t * den / c.N - x.th) }))
    .sort((a, b) => b.pdk - a.pdk);
}
const lam = (v, u) => u === 'SL' ? Math.max(1, Math.ceil(v - 1e-9)) : Math.max(0.5, Math.ceil(v * 2 - 1e-9) / 2);
const tdDong = d => `<small class="cm-dd">Dự kiến <b>${pct(d.p0)}</b> → <b>${pct(d.p1)}</b> <b class="${d.d >= 0 ? 'up' : 'dn'}">${d.d >= 0 ? '▲ +' : '▼ '}${fmt(d.d, 0)} điểm</b>${d.dat ? '' : ' · còn thiếu ' + fmt(100 - d.p1, 0) + ' điểm'}</small>`;
const n2 = (v, u) => Number.isInteger(+v) ? fmt(v) : u === 'SL' ? fmt(v, 1) : fmt(v, v < 10 ? 2 : 1);

const BC = { dat: 'ok', kip: 'ok', cham: 'mid', chua: 'low' };
const label = r => `${dayLabel(r.from_d)} → ${dayLabel(r.to_d)}`;
export function statusOf(r, c, staff) {
  if (!c) return { k: 'none', t: 'Chưa cam kết', c: 'na' };
  if (!c.target) return { k: 'td', t: 'Đã cam kết', c: 'ok2', s: { sum: 0 }, p: null };
  const s = soldIn(staff, r.from_d, r.to_d), info = roundInfo(r), p = s.sum / c.target * 100;
  const passed = info.total - info.left; const need = info.total ? passed / info.total * 100 : 0;
  if (p >= 100) return { k: 'dat', t: 'Đạt', c: 'ok', s, p };
  if (info.ended) return { k: 'chua', t: 'Chưa đạt', c: 'low', s, p };
  if (p + 1e-9 >= need) return { k: 'kip', t: 'Kịp tiến độ', c: 'ok2', s, p };
  return { k: 'cham', t: 'Chậm', c: 'mid', s, p };
}

/* ---------- thẻ ở trang Ca của tôi ---------- */
export async function commitCard(r) {
  if (!inRound(r, S.me.id)) return '';
  const cs = await api.commitments([r.id]); const mine = cs.find(x => x.staff_id === S.me.id);
  const info = roundInfo(r), late = new Date() > new Date(r.deadline), dt = r.dt !== false;
  let b;
  if (!mine) {
    const sg = suggestCommit(S.me, r), gi = suggestInfo(S.me, r);
    b = `<div class="cm-empty"><b>Bạn chưa cam kết kỳ này</b><div class="cm-what">${dt ? '<span>💰 Doanh thu</span>' : ''}${r.tdt ? '<span>🏆 Thi đua tổng: tự chọn môn</span>' : ''}${(r.mon || []).map(m => `<span>🏆 ${esc(E.short(m))}</span>`).join('')}</div><div class="mut">${info.upcoming ? 'Kỳ bắt đầu ' + dayLabel(r.from_d) : 'Còn ' + info.left + ' ngày'} · Hạn nhập ${when(r.deadline)}${late ? ' <b class="low-t">(đã quá hạn, vẫn nhập được)</b>' : ''}</div>
      ${sg && dt ? `<div class="mut">Gợi ý: <b>${fmt(sg)} tr</b> – ${esc(gi.txt)}</div>` : ''}
      <button class="btn wide" data-cm="${r.id}">🎯 Cam kết ngay</button></div>`;
  } else {
    const st = statusOf(r, mine, S.me), miss = Math.max(0, mine.target - st.s.sum);
    b = !dt || !mine.target ? '' : `<div class="cm-row"><div><div class="mut">Cam kết</div><b class="big">${fmt(mine.target)} tr</b></div><div><div class="mut">Đã bán</div><b class="big">${fmt(st.s.sum, 1)} tr</b></div><span class="chip ${st.c}">${st.t}</span></div>
      ${bar(st.p, info.total ? (info.total - info.left) / info.total * 100 : 0, BC[st.k])}
      <div class="mut sm">${miss > 0 ? `Còn thiếu <b>${fmt(miss, 1)} tr</b>${info.left ? ` · cần <b>${fmt(miss / Math.max(1, info.left), 1)} tr/ngày</b> trong ${info.left} ngày còn lại` : ''}` : '🎉 Đã đạt cam kết'} · tính theo BCCN từng ngày${st.s.last ? ', đến ' + dm(st.s.last) : ''}</div>
      ${mine.plan ? `<div class="note">📝 ${esc(mine.plan)}</div>` : ''}`;
    b += tdRows(r, mine, S.me) + `
      ${!info.ended ? `<button class="link-btn" data-cm="${r.id}">✏️ Sửa cam kết</button>` : ''}`;
  }
  return card('🎯 Cam kết số', b, 'p', label(r));
}
function tdRows(r, c, staff) {
  const td = c?.td || []; if (!td.length) return '';
  return `<div class="cm-td">${td.map(t => { const d = tdIn(staff, t.mon, r.from_d, r.to_d);
    return `<div class="cm-tr"><div class="cm-tn"><b>🏆 ${esc(E.short(t.mon))}</b><span class="chip ${d.dat ? 'ok' : d.p1 >= 70 ? 'mid' : 'low'}">${d.dat ? '✅ Đạt' : 'Chưa đạt · ' + pct(d.p1)}</span></div>
      ${tdDong(d)}${bar(d.p1 / 1.5, 100 / 1.5, d.dat ? 'ok' : d.p1 >= 70 ? 'mid' : 'low')}<div class="mut sm">✅ Mỗi ngày: ${esc(t.hd)}</div></div>`; }).join('')}</div>`;
}

export async function commitClick(e, rerender) {
  const b = e.target.closest('[data-cm]'); if (!b) return false;
  const rounds = await api.rounds(); const r = rounds.find(x => x.id == b.dataset.cm); if (!r) return true;
  const cs = await api.commitments([r.id]); const mine = cs.find(x => x.staff_id === S.me.id);
  const sg = suggestCommit(S.me, r), info = roundInfo(r), dt = r.dt !== false, mons = r.mon || [];
  const old = m => (mine?.td || []).find(t => t.mon === m) || {};
  const TL = r.tdt ? tdtList(r, S.me).filter(x => !mons.includes(x.mon)) : [], cL = lk(), meL = myLK(cL, S.me.id), tot = cL?.rows.length || 0;
  const sh = sheet(`<div class="mut">Kỳ ${label(r)} · ${info.total} ngày${r.note ? ' · ' + esc(r.note) : ''}</div>
    ${dt ? `<div class="cm-sec">💰 Doanh thu</div><label class="fl">Doanh thu QĐ cam kết trong kỳ (triệu)</label>
    <input id="ct" type="number" inputmode="decimal" min="1" step="1" value="${mine?.target || (sg || '')}" placeholder="vd 150">
    ${sg ? `<div class="chips"><button class="chip-b" data-s="${sg}">Gợi ý ${fmt(sg)} tr</button><button class="chip-b" data-s="${Math.ceil(sg * 1.2)}">Vượt 20%: ${fmt(Math.ceil(sg * 1.2))} tr</button></div><small class="mut">${esc(suggestInfo(S.me, r).txt)}</small>` : ''}
    <label class="fl">Hành động mỗi ngày để đạt doanh thu</label><div class="cm-hint">Ghi gạch đầu dòng, cụ thể rõ từng hành động; mỗi ngày có data khách hàng thu thập đầy đủ (tên, SĐT, nhu cầu, kết quả).</div>
    <textarea id="cp" rows="4" placeholder="vd:\n- Gọi lại 5 khách đã hỏi giá, ghi tên + SĐT + nhu cầu\n- Tư vấn 3 khách mua tủ lạnh xem máy lọc nước, chụp ảnh lúc tư vấn">${esc(mine?.plan || '')}</textarea>` : ''}
    ${mons.map((m, i) => { const u = unitOf(m); return `<div class="cm-sec">🏆 ${esc(E.short(m))} <small>(${u})</small></div>
      <div class="cm-2"><div><label class="fl">Cam kết trong kỳ (${u === 'SL' ? 'cái' : 'triệu'})</label><input data-mso="${i}" type="number" inputmode="decimal" min="0" step="${u === 'SL' ? 1 : 0.5}" value="${old(m).so ?? ''}" placeholder="${u === 'SL' ? 'vd 3' : 'vd 10'}"></div></div>
      <label class="fl">Hành động mỗi ngày <b class="low-t">*</b></label><div class="cm-hint">Ghi gạch đầu dòng, cụ thể rõ từng hành động; mỗi ngày có data khách hàng thu thập đầy đủ (tên, SĐT, nhu cầu, kết quả).</div><textarea data-mhd="${i}" rows="4" placeholder="vd:\n- Gọi lại 5 khách đã hỏi giá, ghi tên + SĐT + nhu cầu\n- Tư vấn 3 khách mua tủ lạnh xem máy lọc nước, chụp ảnh lúc tư vấn">${esc(old(m).hd || '')}</textarea>`; }).join('')}
    ${r.tdt ? `<div class="cm-sec">🏆 Thi đua tổng · tự chọn môn</div>
      <div class="cm-tdt"><div>Về đích dự kiến hiện tại <b>${meL?.somon ?? 0}/${tot}</b> môn</div><div>Nếu đạt cam kết <b id="tdn">${(meL?.somon ?? 0) + TL.filter(x => old(x.mon).so).length}/${tot}</b> môn</div></div>
      <p class="mut sm">Tick các môn bạn sẽ đưa <b>dự kiến lên trên 100%</b>. App gợi ý số cần bán trong kỳ; ghi hành động mỗi ngày cho từng môn.</p>
      <div class="cm-tl">${TL.map((x, i) => { const o = old(x.mon), on = !!o.so; return `<div class="cm-ti${on ? ' on' : ''}" data-ti="${i}">
        <label class="cm-th"><input type="checkbox" data-tck="${i}" ${on ? 'checked' : ''}><b>${esc(E.short(x.mon))}</b><span class="chip ${x.pdk >= 80 ? 'mid' : 'low'}">${pct(x.pdk)}</span></label>
        <div class="mut sm">Cần bán thêm ~<b>${n2(lam(x.can, x.u), x.u)} ${x.u === 'SL' ? 'cái' : 'tr'}</b> trong kỳ để dự kiến ≥ 100%</div>
        <div class="cm-tf"><label class="fl">Cam kết trong kỳ (${x.u === 'SL' ? 'cái' : 'triệu'})</label><input data-tso="${i}" type="number" inputmode="decimal" min="0" step="${x.u === 'SL' ? 1 : 0.5}" value="${o.so ?? lam(x.can, x.u)}">
        <label class="fl">Hành động mỗi ngày <b class="low-t">*</b></label><div class="cm-hint">Ghi gạch đầu dòng, cụ thể rõ từng hành động; mỗi ngày có data khách hàng thu thập đầy đủ (tên, SĐT, nhu cầu, kết quả).</div><textarea data-thd="${i}" rows="4" placeholder="vd:\n- Gọi lại 5 khách đã hỏi giá, ghi tên + SĐT + nhu cầu\n- Tư vấn 3 khách mua tủ lạnh xem máy lọc nước, chụp ảnh lúc tư vấn">${esc(o.hd || '')}</textarea></div></div>`; }).join('') || empty('Bạn đã về đích dự kiến tất cả các môn 🎉')}</div>` : ''}
    ${mons.length || dt || r.tdt ? `<p class="mut sm">📸 Mỗi ngày trong kỳ, <b>mỗi môn cam kết là 1 việc "🎯 Cam kết · tên môn"</b> hạn <b>17:00</b> (ca chiều <b>19:00</b>) (${r.tdt ? 'số việc = số môn bạn chọn' : (dt ? 1 : 0) + mons.length + ' việc/ngày'}): up ảnh đã làm, AI kiểm ảnh có đúng hành động không.</p>` : ''}
    <button class="btn wide" id="cs">Lưu cam kết</button>`, { title: '🎯 Cam kết số' });
  sh.el.addEventListener('click', ev => { const s = ev.target.closest('[data-s]'); if (s) sh.el.querySelector('#ct').value = s.dataset.s; });
  sh.el.addEventListener('change', ev => { const ck = ev.target.closest('[data-tck]'); if (!ck) return; ck.closest('.cm-ti').classList.toggle('on', ck.checked);
    const n = sh.el.querySelectorAll('[data-tck]:checked').length, t = sh.el.querySelector('#tdn'); if (t) t.textContent = `${(meL?.somon ?? 0) + n}/${tot}`; });
  sh.el.querySelector('#cs').onclick = async () => {
    const q = s2 => sh.el.querySelector(s2); let v = null, plan = null;
    if (dt) { v = parseFloat(String(q('#ct').value).replace(',', '.')); if (!(v > 0)) return toast('Nhập số triệu doanh thu', 'err'); plan = q('#cp').value.trim(); if (!plan) return toast('Nhập hành động mỗi ngày cho doanh thu', 'err'); }
    const td = []; for (let i = 0; i < mons.length; i++) { const so = parseFloat(String(q(`[data-mso="${i}"]`).value).replace(',', '.')), hd = q(`[data-mhd="${i}"]`).value.trim();
      if (!(so > 0)) return toast('Nhập số cam kết môn ' + E.short(mons[i]), 'err'); if (!hd) return toast('Nhập hành động mỗi ngày môn ' + E.short(mons[i]), 'err'); td.push({ mon: mons[i], so, hd }); }
    for (const ck of sh.el.querySelectorAll('[data-tck]:checked')) { const i = ck.dataset.tck, x = TL[i], so = parseFloat(String(q(`[data-tso="${i}"]`).value).replace(',', '.')), hd = q(`[data-thd="${i}"]`).value.trim();
      if (!(so > 0)) return toast('Nhập số cam kết môn ' + E.short(x.mon), 'err'); if (!hd) return toast('Nhập hành động mỗi ngày môn ' + E.short(x.mon), 'err'); td.push({ mon: x.mon, so, hd, tdt: true }); }
    if (r.tdt && TL.length && !td.some(t => t.tdt)) return toast('Thi đua tổng: tick ít nhất 1 môn sẽ đưa lên 100%', 'err');
    try { await api.commitSave(r.id, v, plan, td); toast(`Đã lưu cam kết ✓ · mỗi ngày ${(v ? 1 : 0) + td.length} việc báo cáo hành động`, 'ok'); sh.close(); rerender(); } catch (err) { toast(errMsg(err), 'err'); }
  };
  return true;
}

/* ---------- bảng cam kết (tab Hạng → Cam kết; QL mở / xoá kỳ) ---------- */
export async function board(v) {
  const ql = isQL(); if (ql) api.cmDon().then(n => n && toast(`Đã huỷ ${n} việc báo cáo cam kết của kỳ đã xoá`, 'ok')).catch(() => {});
  const rounds = await api.rounds(); const cs = await api.commitments(rounds.map(r => r.id)); const all = workers().filter(s => s.role === 'nv');
  let h = ql ? `<button class="btn wide" id="newr">➕ Mở kỳ cam kết mới</button>` : '';
  if (!rounds.length) h += empty(ql ? 'Chưa có kỳ cam kết. Bấm "Mở kỳ cam kết mới".' : 'Quản lý chưa mở kỳ cam kết.');
  for (const r of rounds) {
    const info = roundInfo(r), nv = all.filter(s => inRound(r, s.id)), dt = r.dt !== false;
    const rows = nv.map(s => { const c = cs.find(x => x.round_id === r.id && x.staff_id === s.id); return { s, c, st: statusOf(r, c, s) }; })
      .sort((a, b) => (b.st.p ?? -1) - (a.st.p ?? -1));
    const sum = rows.reduce((a, x) => a + (x.c ? +x.c.target : 0), 0), sold = rows.reduce((a, x) => a + (x.c ? x.st.s.sum : 0), 0);
    const lkA = E.lkList().filter(x => x.den <= r.to_d).pop(), denTxt = lkA && lkA.den >= r.from_d ? lkA.den.slice(8) + '/' + lkA.den.slice(5, 7) : '–';
    const soMon = rows.reduce((a, x) => a + ((x.c && x.c.td) || []).length, 0);
    const tbl = `<div class="kps k3">${kpi2('Đã cam kết', rows.filter(x => x.c).length + '/' + rows.length)}${dt && sum ? kpi2('Tổng cam kết', fmt(sum) + ' tr') + kpi2('Đã bán', fmt(sold, 1) + ' tr', cls(sold / sum * 100)) : kpi2('Môn đạt', rows.reduce((a, x) => a + ((x.c && x.c.td) || []).filter(t => tdIn(x.s, t.mon, r.from_d, r.to_d).dat).length, 0) + '/' + soMon, 'ok') + kpi2('Số thi đua đến', denTxt)}</div>${soMon ? `<small class="mut">🏆 <b>Đạt</b> = % dự kiến hoàn thành tháng của môn lúc cuối kỳ ≥ 100%. Mũi tên: tăng / giảm so với đầu kỳ (LKNV trước ngày ${dm(r.from_d)}).</small>` : ''}${lkA && lkA.den < r.to_d && !info.upcoming ? `<small class="mut">🏆 Số thi đua tính theo LKNV hết ${denTxt}${info.ended ? ' – đổ LKNV hết ' + r.to_d.slice(8) + '/' + r.to_d.slice(5, 7) + ' để ra số chốt kỳ' : ''}.</small>` : ''}
      <div class="cm-list">${rows.map(({ s, c, st }) => `<div class="cm-i">${avatar(s.ngan, s.id)}<div class="cm-n"><b>${esc(s.ngan)}</b>
        <small>${c ? (dt && c.target ? `DT ${fmt(st.s.sum, 1)} / ${fmt(c.target)} tr` : '') + ((c.td || []).length ? ` · ${(c.td || []).length} môn thi đua` : '') + (c.late ? ' · nhập trễ' : '') : 'chưa nhập'}</small>${c && dt && c.target ? bar(st.p, null, BC[st.k]) : ''}${c?.plan ? `<small class="pl-t">📝 ${esc(c.plan)}</small>` : ''}
        ${(c?.td || []).map(t => { const d = tdIn(s, t.mon, r.from_d, r.to_d); return `<div class="cm-m ${d.dat ? 'ok' : d.p1 >= 70 ? 'mid' : 'low'}"><b>${esc(E.short(t.mon))}</b><span>${d.dat ? '✅ Đạt' : 'Chưa đạt · ' + pct(d.p1)}</span>${tdDong(d)}</div>`; }).join('')}</div>
        <span class="chip ${st.c}">${c && dt && c.target ? st.t + ' ' + pct(st.p) : c && (c.td || []).length ? (n => `Đạt ${n}/${c.td.length} môn`)(c.td.filter(t => tdIn(s, t.mon, r.from_d, r.to_d).dat).length) : c ? 'Đã cam kết' : st.t}</span></div>`).join('')}</div>
      <div class="cm-what mt">${dt ? '<span>💰 Doanh thu</span>' : ''}${(r.mon || []).map(m => `<span>🏆 ${esc(E.short(m))}</span>`).join('')}${r.tdt ? '<span>🏆 Thi đua tổng</span>' : ''}<span>👥 ${r.nv?.length ? r.nv.length + ' NV' : 'Tất cả NV'}</span></div>
      ${ql ? `<button class="btn wide ${info.ended ? '' : 'ghost'}" data-sum="${r.id}">🖼️ Ảnh tổng kết kỳ${info.ended ? '' : ' (tạm tính)'}</button>` : ''}
      ${ql ? `<button class="btn wide ghost" data-bb="${r.id}">📄 Biên bản đánh giá từng nhân viên (Word / PDF in)${info.ended ? '' : ' · tạm tính'}</button>` : ''}
      ${ql ? `<div class="row2"><button class="btn ghost" data-er="${r.id}">✏️ Sửa kỳ</button><button class="btn ghost danger" data-dr="${r.id}">🗑️ Xoá kỳ</button></div>` : ''}`;
    const bt = ql ? btBox(batThuong(r, rows)) : '';
    const nut = !ql && !info.ended && inRound(r, S.me.id) ? `<button class="btn wide" data-cm="${r.id}">${cs.some(x => x.round_id === r.id && x.staff_id === S.me.id) ? '✏️ Sửa cam kết của tôi' : '🎯 Cam kết ngay'}</button>` : '';
    const the = card(`${info.running ? '🟢' : info.upcoming ? '⏳' : '🏁'} ${label(r)}`, bt + nut + tbl, 'p', info.running ? `còn ${info.left} ngày` : info.upcoming ? 'sắp bắt đầu' : 'đã kết thúc');
    h += info.ended ? `<details class="kyxong"><summary>🏁 ${label(r)} <small>đã kết thúc · bấm xem</small></summary>${the}</details>` : the;
  }
  h += `<p class="mut c sm">Đã bán = lũy kế LKNV mới nhất − LKNV trước kỳ; ngày chưa có LKNV cộng BCCN, hôm nay lấy realtime mới nhất.</p>`;
  v.innerHTML = h;
  v.onclick = async e => {
    if (!ql && await commitClick(e, () => board(v))) return;
    if (e.target.closest('#newr')) return roundForm(null, () => board(v));
    const sm = e.target.closest('[data-sum]'); if (sm) { const r = rounds.find(x => x.id == sm.dataset.sum); return tongKet(r, cs.filter(c => c.round_id === r.id), all.filter(s => inRound(r, s.id))); }
    const bb = e.target.closest('[data-bb]'); if (bb) { const r = rounds.find(x => x.id == bb.dataset.bb); return import('../bienban.js').then(m => m.bienBan(r, rounds, cs)); }
    const er = e.target.closest('[data-er]'); if (er) return roundForm(rounds.find(r => r.id == er.dataset.er), () => board(v));
    const dr = e.target.closest('[data-dr]'); if (dr) { if (!await confirmBox('Xoá kỳ cam kết này và mọi cam kết trong kỳ?', 'Xoá')) return;
      try { await api.roundDelete(+dr.dataset.dr); toast('Đã xoá', 'ok'); board(v); } catch (err) { toast(errMsg(err), 'err'); } }
  };
}
/* ⚠️ Bất thường của 1 kỳ cam kết (chỉ QL thấy): thiếu số, lệch nguồn, số âm, chưa cam kết… */
export function batThuong(r, rows, jobs) {
  const W = [], t = vnDate(), info = roundInfo(r); if (info.upcoming) return W;
  const den = (E.lastLK() || {}).den, dt = r.dt !== false, hq = addDays(t, -1);
  if (den && den < (r.to_d < hq ? r.to_d : hq)) W.push(`LKNV mới nhất chỉ tới hết ${dm(den)} – chưa đổ lũy kế ${dm(addDays(den, 1))}${addDays(den, 1) < hq ? '→' + dm(r.to_d < hq ? r.to_d : hq) : ''}, số cam kết có thể thấp hơn thực tế.`);
  const truoc = addDays(r.from_d, -1);
  if (r.from_d.slice(8) !== '01' && !S.kv['lk|' + truoc]) W.push(`Thiếu LKNV hết ${dm(truoc)} (ngày trước kỳ) – doanh thu đang cộng BCCN từng ngày, thi đua có thể tính sai mốc.`);
  const th = new Set(); rows.forEach(x => (x.st?.s?.thieu || []).forEach(d => th.add(d)));
  if (dt && th.size) W.push(`Ngày không có số (không LKNV, không BCCN): ${[...th].sort().map(dm).join(', ')} – doanh thu các ngày này chưa được tính.`);
  rows.forEach(x => {
    if (!x.c) { if (new Date() > new Date(r.deadline)) W.push(`${x.s.ngan} chưa nhập cam kết (đã quá hạn ${when(r.deadline)}).`); return; }
    const s = x.st?.s; if (!dt || !x.c.target || !s) return;
    if (s.sum < 0) W.push(`${x.s.ngan}: doanh thu trong kỳ âm (${fmt(s.sum, 1)} tr) – nghi LKNV đầu kỳ sai hoặc trả hàng lớn.`);
    else if (s.sum === 0 && info.total - info.left >= 2) W.push(`${x.s.ngan}: doanh thu trong kỳ = 0 sau ${info.total - info.left} ngày – kiểm lại số / lịch nghỉ.`);
    if (s.lk && s.endD) {   // đối chiếu LKNV với cộng BCCN cùng khoảng
      let bc = 0, du = true; for (let d = r.from_d; d <= s.endD; d = addDays(d, 1)) { const b = S.kv['bccn|' + d]; if (!b?.nv) { du = false; break; } const k = Object.keys(b.nv).find(n => fold(n) === fold(x.s.ten)); bc += k ? +b.nv[k].dt || 0 : 0; }
      const lkS = s.sum - (s.days > 0 ? 0 : 0);
      if (du && Math.abs(lkS - bc) > Math.max(5, Math.abs(bc) * 0.15)) W.push(`${x.s.ngan}: LKNV tăng ${fmt(lkS, 1)} tr nhưng cộng BCCN chỉ ${fmt(bc, 1)} tr (${dm(r.from_d)}→${dm(s.endD)}) – lệch lớn, kiểm lại ảnh đổ số.`);
    }
    if (x.st.p > 300) W.push(`${x.s.ngan}: đạt ${pct(x.st.p)} cam kết – số cam kết quá thấp hoặc số bán bị đọc sai.`);
  });
  if (jobs) rows.filter(x => x.c).forEach(x => { const qua = Math.min(info.total, info.total - info.left), jj = jobs.filter(j => j.staff_id === x.s.id && j.day < t).length;
    if (jj < qua - 1) W.push(`${x.s.ngan}: chỉ có ${jj}/${qua} việc hành động cam kết – có ngày không được giao việc (nghỉ / lỗi tạo việc).`); });
  return [...new Set(W)];
}
const btBox = W => W.length ? `<div class="cm-bt"><b>⚠️ ${W.length} điểm bất thường – anh kiểm tra</b><ul>${W.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>` : '';
const kpi2 = (l, v, c = '') => `<div class="kp ${c}"><div class="l">${l}</div><div class="v">${v}</div></div>`;

function roundForm(r, after) {
  const t = vnDate(), d = dowOf(t);
  // mặc định như tool anh Hùng: T2 → T5, T5 → T2 (CN)
  const from = r?.from_d || t, to = r?.to_d || (d <= 4 ? addDays(t, 4 - d) : addDays(t, 7 - d));
  const dl = r ? new Date(r.deadline).toLocaleTimeString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }) : '10:00';
  const sh = sheet(`<div class="row2"><div><label class="fl">Từ ngày</label><input id="rf" type="date" value="${from}"></div><div><label class="fl">Đến ngày</label><input id="rt" type="date" value="${to}"></div></div>
    <label class="fl">Hạn NV nhập cam kết (giờ, ngày bắt đầu)</label><input id="rd" type="time" value="${dl}">
    <div class="cm-sec">👥 Nhân viên cam kết</div>
    <div class="cm-bt"><span>⬇️ Chọn nhanh 3 bạn thấp nhất (bảng lũy kế):</span><div><button data-bt="dt">Doanh thu</button><button data-bt="td">Thi đua tổng</button><button data-bt="mln">Máy lọc nước</button></div><small id="rbt" class="mut"></small></div>
    <label class="cm-ck all"><input type="checkbox" id="rall" ${!r?.nv?.length ? 'checked' : ''}> <b>Tất cả nhân viên</b></label>
    <div class="cm-grid" id="rnv">${workers().filter(s => s.role === 'nv').map(s => `<label class="cm-ck"><input type="checkbox" value="${esc(s.id)}" ${!r?.nv?.length || r.nv.includes(s.id) ? 'checked' : ''}> ${avatar(s.ngan, s.id)} ${esc(s.ngan)}</label>`).join('')}</div>
    <div class="cm-sec">🎯 Cam kết gì</div>
    <label class="cm-ck all"><input type="checkbox" id="rdt" ${r?.dt !== false ? 'checked' : ''}> <b>1 · Doanh thu</b> <small class="mut">(triệu, tính theo BCCN)</small></label>
    <label class="cm-ck all"><input type="checkbox" id="rtt" ${r?.tdt ? 'checked' : ''}> <b>2 · Thi đua tổng</b> <small class="mut">(NV tự tick môn đưa dự kiến lên trên 100%)</small></label>
    <label class="cm-ck all"><input type="checkbox" id="rtd" ${r?.mon?.length ? 'checked' : ''}> <b>3 · Môn thi đua chỉ định</b> <small class="mut">(quản lý tick môn bắt buộc)</small></label>
    <div class="cm-mon" id="rmon" ${r?.mon?.length ? '' : 'hidden'}>${monList().map(m => `<label class="cm-ck"><input type="checkbox" value="${esc(m)}" ${(r?.mon || []).includes(m) ? 'checked' : ''}> ${esc(E.short(m))} <small class="mut">${unitOf(m)}</small></label>`).join('')}</div>
    <label class="fl">Ghi chú cho NV (không bắt buộc)</label><input id="rn" value="${esc(r?.note || '')}" placeholder="vd: dồn sức máy lọc nước cuối tuần">
    <p class="mut sm">Mở kỳ xong, NV được chọn nhận thông báo để cam kết số + ghi hành động mỗi ngày. Mỗi ngày trong kỳ, mỗi môn NV cam kết là 1 việc "🎯 Cam kết · tên môn" hạn 17:00 (ca chiều 19:00), NV up ảnh, AI kiểm. Hết kỳ app gửi quản lý ảnh tổng kết.</p>
    <button class="btn wide" id="rs">${r ? 'Lưu' : 'Mở kỳ cam kết'}</button>`, { title: r ? 'Sửa kỳ cam kết' : 'Mở kỳ cam kết' });
  const $q = s2 => sh.el.querySelector(s2);
  sh.el.addEventListener('change', e => {
    if (e.target.id === 'rall') sh.el.querySelectorAll('#rnv input').forEach(x => { x.checked = e.target.checked; });
    else if (e.target.closest('#rnv')) $q('#rall').checked = [...sh.el.querySelectorAll('#rnv input')].every(x => x.checked);
    if (e.target.id === 'rtd') $q('#rmon').hidden = !e.target.checked;
  });
  sh.el.addEventListener('click', e => { const b = e.target.closest('[data-bt]'); if (!b) return; e.preventDefault();
    const ids = bottom3(b.dataset.bt); if (!ids.length) return toast('Chưa có số lũy kế để xếp hạng', 'err');
    sh.el.querySelectorAll('#rnv input').forEach(x => { x.checked = ids.includes(x.value); }); $q('#rall').checked = false;
    sh.el.querySelectorAll('[data-bt]').forEach(x => x.classList.toggle('on', x === b));
    if (b.dataset.bt === 'dt') $q('#rdt').checked = true;
    if (b.dataset.bt === 'td') $q('#rtt').checked = true;
    if (b.dataset.bt === 'mln') { const m = mlnOf(); $q('#rtd').checked = true; $q('#rmon').hidden = false; sh.el.querySelectorAll('#rmon input').forEach(x => { if (x.value === m) x.checked = true; }); }
    $q('#rbt').textContent = '3 thấp nhất ' + b.textContent + ': ' + ids.map(i => staffById(i)?.ngan || i).join(', ');
  });
  sh.el.querySelector('#rs').onclick = async () => {
    const ids = [...sh.el.querySelectorAll('#rnv input:checked')].map(x => x.value), tot = sh.el.querySelectorAll('#rnv input').length;
    const mon = $q('#rtd').checked ? [...sh.el.querySelectorAll('#rmon input:checked')].map(x => x.value) : [], dtOn = $q('#rdt').checked, tdt = $q('#rtt').checked;
    if (!ids.length) return toast('Chọn ít nhất 1 nhân viên', 'err');
    if (!dtOn && !tdt && !mon.length) return toast('Chọn doanh thu, thi đua tổng hoặc ít nhất 1 môn', 'err');
    const f = sh.el.querySelector('#rf').value, to2 = sh.el.querySelector('#rt').value, hm = sh.el.querySelector('#rd').value || '10:00';
    if (!f || !to2 || to2 < f) return toast('Ngày chưa hợp lệ', 'err');
    try { await api.roundSave({ ...(r ? { id: r.id } : {}), from_d: f, to_d: to2, deadline: new Date(f + 'T' + hm + ':00+07:00').toISOString(), note: sh.el.querySelector('#rn').value.trim() || null, nv: ids.length === tot ? null : ids, dt: dtOn, tdt, mon, ...(r ? {} : { pushed_at: null }) });
      toast(r ? 'Đã lưu' : 'Đã mở kỳ, NV sẽ nhận thông báo', 'ok'); sh.close(); after(); } catch (err) { toast(errMsg(err), 'err'); }
  };
}

/* ---------- ảnh tổng kết kỳ (mẫu 3) ---------- */
let H2C = null;
const h2c = () => window.html2canvas ? Promise.resolve(window.html2canvas) : H2C || (H2C = new Promise((ok, no) => { const sc = document.createElement('script');
  sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'; sc.onload = () => ok(window.html2canvas); sc.onerror = () => { H2C = null; sc.remove(); no(new Error('Không tải được bộ dựng ảnh')); }; document.head.appendChild(sc); }));
export function tongKetHTML(r, cs, nv, jobs) {
  const info = roundInfo(r), dt = r.dt !== false, ngay = Math.min(info.total, info.total - info.left + (info.running ? 0 : 0));
  const rows = nv.map(s => { const c = cs.find(x => x.staff_id === s.id), st = statusOf(r, c, s);
    const td = (c?.td || []).map(t => { const u = unitOf(t.mon), d = tdIn(s, t.mon, r.from_d, r.to_d); return { ...t, u, d, p: d.p1 }; });
    const jj = jobs.filter(j => j.staff_id === s.id), xong = jj.filter(j => j.status === 'done' && j.ai_status !== 'bad').length, sai = jj.filter(j => j.ai_status === 'bad').length;
    return { s, c, st, td, jj: jj.length, xong, sai, tre: jj.filter(j => j.status === 'done' && j.late).length };
  });
  const cdt = rows.filter(x => x.c && x.c.target), sumC = cdt.reduce((a, x) => a + +x.c.target, 0), sumD = cdt.reduce((a, x) => a + x.st.s.sum, 0);
  const tdAll = rows.flatMap(x => x.td), tdOk = tdAll.filter(t => t.p >= 100).length, jT = rows.reduce((a, x) => a + x.jj, 0), jX = rows.reduce((a, x) => a + x.xong, 0);
  const cl = p => p >= 100 ? 'g' : p >= 80 ? 'y' : 'r';
  const kq = p => `<span class="tk-p ${cl(p)}">${pct(p)}</span>`;
  return `<div class="tk"><div class="tk-h"><b>KẾT QUẢ CAM KẾT SỐ</b><span>Kỳ ${dm(r.from_d)} → ${dm(r.to_d)} · ${info.total} ngày · Siêu thị 23989${info.ended ? '' : ' · <i>tạm tính, còn ' + info.left + ' ngày</i>'}</span></div>
  <div class="tk-k"><div><small>Nhân viên cam kết</small><b>${rows.filter(x => x.c).length}/${rows.length}</b></div>
    ${dt ? `<div class="${cl(sumC ? sumD / sumC * 100 : 0)}"><small>Doanh thu đạt / cam kết</small><b>${fmt(sumD, 0)}<em>/${fmt(sumC)} tr</em></b></div>` : ''}
    ${tdAll.length ? `<div class="${cl(tdOk / tdAll.length * 100)}"><small>Môn thi đua đạt (dự kiến ≥ 100%)</small><b>${tdOk}<em>/${tdAll.length} môn</em></b></div>` : ''}
    <div class="${cl(jT ? jX / jT * 100 : 0)}"><small>Hành động hằng ngày đạt</small><b>${jX}<em>/${jT} lượt</em></b></div></div>
  ${dt ? `<div class="tk-c"><div class="tk-b b">💰 DOANH THU CAM KẾT</div><table><thead><tr><th class="l">Nhân viên</th><th>Cam kết</th><th>Đạt</th><th>% đạt</th><th>Kết quả</th></tr></thead><tbody>
    ${rows.slice().sort((a, b) => (b.st.p ?? -1) - (a.st.p ?? -1)).map(x => `<tr><td class="l"><b>${esc(x.s.ten || x.s.ngan)}</b></td><td>${x.c?.target ? fmt(x.c.target) + ' tr' : '–'}</td><td>${x.c?.target ? fmt(x.st.s.sum, 1) + ' tr' : '–'}</td><td>${x.c?.target ? kq(x.st.p) : '–'}</td><td>${!x.c ? '<span class="tk-t r">Không cam kết</span>' : x.st.p >= 100 ? '<span class="tk-t g">✔ Đạt</span>' : `<span class="tk-t r">✖ Thiếu ${fmt(x.c.target - x.st.s.sum, 1)} tr</span>`}</td></tr>`).join('')}</tbody></table></div>` : ''}
  ${tdAll.length ? `<div class="tk-c"><div class="tk-b p">🏆 THI ĐUA CAM KẾT</div><table><thead><tr><th class="l">Nhân viên · Môn</th><th>Dự kiến đầu kỳ</th><th>Dự kiến cuối kỳ</th><th>Tăng / giảm</th></tr></thead><tbody>
    ${rows.filter(x => x.td.length).map(x => `<tr class="tk-nv"><td class="l" colspan="4"><b>${esc(x.s.ten || x.s.ngan)}</b> · đạt ${x.td.filter(t => t.p >= 100).length}/${x.td.length} môn</td></tr>` + x.td.sort((a, b) => b.p - a.p).map(t => `<tr><td class="l">${esc(E.short(t.mon))} <small>(${t.u})</small></td><td>${pct(t.d.p0)}</td><td>${kq(t.p)}${t.p >= 100 - 1e-9 ? ' ✔' : ''}</td><td><b style="color:${t.d.d >= 0 ? '#178a46' : '#b52b2b'}">${t.d.d >= 0 ? '▲ +' : '▼ '}${fmt(t.d.d, 0)} điểm</b></td></tr>`).join('')).join('')}</tbody></table></div>` : ''}
  <div class="tk-c"><div class="tk-b g">📸 HÀNH ĐỘNG MỖI NGÀY · hạn 17h / ca chiều 19h</div><table><thead><tr><th class="l">Nhân viên</th><th>Hoàn tất</th><th>AI báo sai</th><th>Nộp trễ</th><th>Tỉ lệ</th></tr></thead><tbody>
    ${rows.filter(x => x.c).sort((a, b) => (b.jj ? b.xong / b.jj : 0) - (a.jj ? a.xong / a.jj : 0)).map(x => `<tr><td class="l"><b>${esc(x.s.ten || x.s.ngan)}</b></td><td>${x.xong}/${x.jj}</td><td>${x.sai || '–'}</td><td>${x.tre || '–'}</td><td>${x.jj ? kq(x.xong / x.jj * 100) : '–'}</td></tr>`).join('')}</tbody></table></div>
  <div class="tk-f">Doanh thu = LKNV mới nhất − LKNV trước kỳ (ngày chưa có LKNV cộng BCCN, hôm nay lấy realtime) · Thi đua = % LKNV cuối kỳ − trước kỳ × target siêu thị ÷ 7 · Hành động: hoàn tất = đã up ảnh và AI không báo sai</div></div>`;
}
async function tongKet(r, cs, nv) {
  const sh = sheet('<div class="loading"><i></i><i></i><i></i></div>', { title: '🖼️ Tổng kết cam kết' });
  try {
    const jobs = (await api.jobsBy({ from: r.from_d, cat: 'camket' })).filter(j => j.day <= r.to_d && (j.cm_round == null || j.cm_round == r.id));
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-9999px;top:0;width:1000px'; box.innerHTML = tongKetHTML(r, cs, nv, jobs); document.body.append(box);
    try { await document.fonts.ready; } catch (e) { /* */ }
    const H = await h2c(), cv = await H(box.firstElementChild, { scale: 2, backgroundColor: '#e8eef4', logging: false }); box.remove();
    const url = cv.toDataURL('image/png'), fn = `Cam ket ${dm(r.from_d).replace('/', '-')} den ${dm(r.to_d).replace('/', '-')}.png`;
    const W = batThuong(r, nv.map(s => { const c = cs.find(x => x.staff_id === s.id); return { s, c, st: statusOf(r, c, s) }; }), jobs);
    sh.el.innerHTML = btBox(W) + `<img src="${url}" style="width:100%;border-radius:10px" alt="Tổng kết cam kết"><div class="row2"><a class="btn" href="${url}" download="${fn}">⬇️ Tải ảnh</a><button class="btn ghost" id="tks">📤 Gửi ảnh</button></div>`;
    sh.el.querySelector('#tks').onclick = async () => { try { const b = await (await fetch(url)).blob(); await navigator.share({ files: [new File([b], fn, { type: 'image/png' })] }); } catch (e) { toast('Máy này không gửi trực tiếp được, bấm Tải ảnh', 'err'); } };
  } catch (e) { sh.el.innerHTML = empty('Lỗi dựng ảnh: ' + esc(errMsg(e))); }
}
export { staffById };
