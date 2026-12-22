/* 🏁 Thi đua: Của tôi / Siêu thị (theo LKNV: target nâng 110%, dự kiến tuyến tính) */
import { S, isQL, lk, myLK } from '../state.js';
import { E } from '../engine.js';
import { esc, fmt, pct, dm, kpi, card, bar, cls, seg, empty } from '../ui.js';

let TAB = 'me';
export async function render(v, [sub]) {
  if (sub) TAB = sub; if (isQL()) TAB = 'st';
  const c = lk();
  let h = isQL() ? '' : seg('td', [['me', 'Của tôi'], ['st', 'Siêu thị']], TAB).replace('class="seg"', 'class="seg sm"');
  if (!c) { v.innerHTML = h + empty('Chưa có số lũy kế.'); return; }
  h += `<div class="upd">🕒 Lũy kế đến hết ${dm(c.s.den)} · ${c.dq}/${c.N} ngày · Môn sắp theo % dự kiến cao → thấp</div>`;
  h += TAB === 'me' ? mine(c) : store(c);
  h += `<p class="mut sm c">Target thi đua siêu thị nâng ${E.pc(E.heSo().td)} · mỗi NV = target siêu thị × ${E.pc(E.heSo().td)} ÷ ${(E.cfg().nv || []).length} · % dự kiến = lũy kế × ${c.N}/${c.dq} ÷ target</p>`;
  v.innerHTML = h;
  v.onclick = e => { const b = e.target.closest('[data-seg="td"] button'); if (b) { TAB = b.dataset.v; render(v, []); } };
}
const n1 = (x, u) => u === 'SL' ? fmt(x, x < 10 ? 1 : 0) : fmt(x, x > 0 && x < 1 ? 2 : 1);
const short = n => E.short(n);

export function mine(c, me = myLK(c)) {
  if (!me) return empty('Chưa có số thi đua của bạn trong LKNV.');
  const rows = me.rows, uu = E.cfg().uuTien || [];
  const ok = rows.filter(r => r.has && r.pdk >= 100 - 1e-9), mid = rows.filter(r => r.has && r.pdk >= 70 && r.pdk < 100 - 1e-9), low = rows.filter(r => r.has && r.pdk < 70), na = rows.filter(r => !r.has);
  const by = a => [...a].sort((x, y) => y.pdk - x.pdk);
  let h = card(`Thi đua của tôi · ${rows.length} môn`, `<div class="kps k4">${kpi('Về đích', ok.length, 'ok')}${kpi('Gần đạt', mid.length, 'mid')}${kpi('Chưa đạt', low.length, 'low')}${kpi('Chưa bán', na.length, 'na')}</div>`, 'p', 'Hạng thi đua #' + me.hTD);
  const pri = uu.map(n => rows.find(r => r.n === n)).filter(Boolean).slice(0, 4);
  if (pri.length) h += card('★ 4 môn ưu tiên', `<div class="pris">${pri.map(r => `<div class="pri ${r.has ? cls(r.pdk) : 'na'}"><div class="l">${esc(short(r.n))}</div><div class="v">${r.has ? pct(r.pdk) : '–'}</div><div class="d">${n1(r.th, r.u)} / ${n1(r.t, r.u)} ${r.u === 'SL' ? 'cái' : 'tr'} · cần ${n1(r.can, r.u)}/ngày</div></div>`).join('')}</div>`, 'p');
  const blk = (t, list, k) => list.length ? card(`${t} · ${list.length} môn`, `<div class="mons">${by(list).map(r => mon(r, k)).join('')}</div>`, 'p') : '';
  h += blk('🟢 Dự kiến về đích', ok, 'ok') + blk('🟡 Gần đạt 70–100%', mid, 'mid') + blk('🔴 Chưa đạt dưới 70%', low, 'low');
  if (na.length) h += card(`⚪ Chưa bán · ${na.length} môn`, `<div class="tags">${na.map(r => `<span>${esc(short(r.n))}</span>`).join('')}</div>`, 'p');
  return h;
}
const mon = (r, k) => `<div class="mon"><div class="mt"><b>${esc(short(r.n))}${(E.cfg().uuTien || []).slice(0, 4).includes(r.n) ? ' <span class="star">★</span>' : ''}</b> <span class="u">${r.u}</span><span class="pl ${k}">${pct(r.pdk)}</span></div>
  ${bar(r.pdk)}<div class="md">Đã bán ${n1(r.th, r.u)} / ${n1(r.t, r.u)}${r.pdk < 100 ? ` · cần <b>${n1(r.can, r.u)}</b>/ngày` : ''}</div></div>`;

export function store(c) {
  const st = c.st;
  let h = card('Thi đua siêu thị', `<div class="kps k3">${kpi('✔ Đã hoàn thành', st.done, 'ok', 'lũy kế ≥ 100%')}${kpi('◆ Sắp hoàn thành', st.sap, 'mid', 'dự kiến 80–100%')}${kpi('✖ Dưới 80%', st.duoi, 'low')}</div>
    <div class="mut sm">${st.monDK}/${c.rows.length} môn dự kiến về đích</div>`, 'p');
  h += card('Từng môn', `<div class="mons">${[...c.rows].sort((a, b) => (b.has - a.has) || ((b.dk || 0) - (a.dk || 0))).map((r, i) => `<div class="mon"><div class="mt"><span class="no">${i + 1}</span><b>${esc(short(r.n))}</b>${r.uu ? ' <span class="star">★</span>' : ''} <span class="u">${r.u}</span><span class="pl ${r.has ? cls(r.dk) : 'na'}">${r.has ? pct(r.dk) : '–'}</span></div>
    ${r.has ? bar(r.dk) : ''}<div class="md">${r.has ? `Lũy kế ${n1(r.th, r.u)} / ${n1(r.tgN, r.u)}${r.ht >= 100 ? ' · <b class="ok-t">✔ Đã hoàn thành</b>' : r.tb != null ? ` · cần <b>${n1(r.tb, r.u)}</b>/ngày` : ''}` : 'Chưa có số'}</div></div>`).join('')}</div>`, 'p');
  return h;
}
