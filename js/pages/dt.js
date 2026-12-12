/* 💰 Doanh thu: Của tôi / Siêu thị */
import { S, isPG, isQL, lk, myLK, today as todayDT, staffById } from '../state.js';
import { E } from '../engine.js';
import { reportImgs, bindReportImgs } from './anh.js';
import { esc, fmt, pct, dm, kpi, card, bar, cls, seg, empty, addDays, vnDate, dayLabel } from '../ui.js';

let TAB = 'me';
const SUB = { td: () => import('./td.js'), hang: () => import('./rank.js') };   // Thi đua + Hạng là mục nhỏ trong tab Doanh thu
export async function render(v, [sub, ...rest]) {
  if (['me', 'st', 'td', 'hang'].includes(sub)) TAB = sub; if (isPG() || isQL()) TAB = 'st';
  const c = lk();
  let h = (isPG() || isQL()) ? '' : seg('dt', [['me', 'Của tôi'], ['st', 'Siêu thị'], ['td', 'Thi đua'], ['hang', 'Hạng']], TAB);
  v.onclick = e => { const b = e.target.closest('[data-seg="dt"] button'); if (b) { TAB = b.dataset.v; render(v, []); } };
  if (SUB[TAB]) { v.innerHTML = h + '<div id="dsub"></div>'; const m = await SUB[TAB](); return m.render(v.querySelector('#dsub'), rest); }
  if (TAB === 'st') h += reportImgs();
  if (!v.__ri) { v.__ri = 1; bindReportImgs(v, () => render(v, [])); }
  if (!c) { v.innerHTML = h + empty('Chưa có số lũy kế. Số sẽ hiện sau khi quản lý cập nhật LKNV.'); return; }
  h += TAB === 'me' ? mine(c) : store(c);
  v.innerHTML = h;
}
const upd = c => `<div class="upd">🕒 Lũy kế đến hết ${dm(c.s.den)} · ${c.dq}/${c.N} ngày${c.s.luc ? ' · Cập nhật ' + esc(c.s.luc) : ''}</div>`;

function mine(c) {
  const me = myLK(c); if (!me) return empty('Chưa có số của bạn trong LKNV.');
  const t = todayDT(), nt = t ? t.x.nv.find(n => n.ten === me.ten) : null;
  let h = upd(c);
  h += card('Doanh thu tháng của tôi', `<div class="kps k2">${kpi('DT lũy kế', fmt(me.dt, 1) + '<small> tr</small>')}${kpi('Dự kiến cuối tháng', fmt(me.dk, 0) + `<small> / ${fmt(c.nvT, 0)} tr</small>`)}${kpi('% dự kiến hoàn thành', pct(me.p), cls(me.p))}${kpi('Cần mỗi ngày còn lại', fmt(me.tday, 1) + '<small> tr</small>')}</div>
    ${bar(me.p, c.dq / c.N * 100)}<div class="mut sm">Target tháng = ${fmt(E.cfg().mtNV, 1)} tr × 120% = ${fmt(c.nvT, 0)} tr · vạch đứng = tiến độ chuẩn hôm nay (${pct(c.dq / c.N * 100)})</div>`, 'b', '#' + me.hDT + ' doanh thu');
  if (nt) h += card(t.kind === 'rt' ? `Hôm nay · realtime ${t.r.gio}` : 'Hôm nay · chốt cuối ngày', `<div class="kps k3">${kpi('Đã bán', fmt(nt.dt, 1) + '<small> tr</small>')}${kpi('Target ngày', fmt(nt.tg, 1) + '<small> tr</small>')}${kpi(t.kind === 'rt' ? '% dự kiến ngày' : '% hoàn thành', pct(nt.pDay), cls(nt.pDay))}</div>
    ${nt.ng && nt.ng.length ? `<table class="tb"><thead><tr><th class="l">Ngành hàng</th><th>SL</th><th>DT (tr)</th></tr></thead><tbody>${nt.ng.map(g => `<tr><td class="l">${esc(g[0])}</td><td>${g[1] ?? ''}</td><td>${fmt(g[2], 1)}</td></tr>`).join('')}</tbody></table>` : ''}`, 'b');
  // 7 ngày gần nhất theo BCCN
  const days = []; for (let i = 7; i >= 1; i--) { const d = addDays(vnDate(), -i); const r = S.kv['bccn|' + d]; const x = r && r.nv && Object.entries(r.nv).find(([k]) => k === me.ten); days.push([d, x ? +x[1].dt : null]); }
  const mx = Math.max(1, ...days.map(d => d[1] || 0));
  h += card('7 ngày gần nhất', `<div class="cols">${days.map(([d, x]) => `<div class="col"><b>${x == null ? '–' : fmt(x, 0)}</b><i style="height:${x ? Math.max(4, x / mx * 90) : 2}px"></i><span>${dayLabel(d).replace(' ', '<br>')}</span></div>`).join('')}</div><div class="mut sm c">Doanh thu QĐ (triệu) theo báo cáo cuối ngày</div>`, 'b');
  return h;
}

function store(c) {
  const st = c.st, cf = E.cfg(); let h = upd(c);
  h += card('Doanh thu lũy kế siêu thị', `<div class="kps k2">${kpi('DT lũy kế', fmt(st.dt, 0) + '<small> tr</small>')}${kpi('Target tháng', fmt(st.tg, 0) + '<small> tr</small>')}${kpi('% dự kiến hoàn thành', pct(st.p), cls(st.p))}${kpi('Cần mỗi ngày còn lại', fmt(st.can, 0) + '<small> tr</small>')}</div>
    ${bar(st.p, c.dq / c.N * 100)}<div class="mut sm">Target = ${fmt(cf.mtNV, 1)} tr × ${(cf.nv || []).length} NV × 120%</div>`, 'b');
  const t = todayDT();
  if (t) h += card(t.kind === 'rt' ? `Hôm nay · realtime ${t.r.gio}` : `Hôm nay · chốt ${t.r.gio}`, `<div class="kps k3">${kpi('Doanh thu', fmt(t.r.stDT, 0) + '<small> tr</small>')}${kpi('Target ngày', fmt(t.x.stT, 0) + '<small> tr</small>')}${kpi('Môn đạt ngày', t.x.dat.length + '<small>/' + t.x.rows.length + '</small>', 'ok')}</div>
    <table class="tb"><thead><tr><th class="l">Nhân viên</th><th>DT (tr)</th><th>Target ngày</th><th>%</th></tr></thead><tbody>${t.x.nv.map(n => `<tr><td class="l"><b>${esc(short(n.ten))}</b></td><td>${fmt(n.dt, 1)}</td><td>${fmt(n.tg, 1)}</td><td>${pl(n.pDay)}</td></tr>`).join('')}</tbody></table>`, 'b');
  h += card('Doanh thu tháng từng nhân viên', `<table class="tb"><thead><tr><th class="l">Nhân viên</th><th>Lũy kế</th><th>% DK</th><th>Hạng</th></tr></thead><tbody>${c.nv.map(n => `<tr${S.me && n.ten === staffById(S.me.id)?.ten ? ' class="me"' : ''}><td class="l"><b>${esc(short(n.ten))}</b></td><td>${fmt(n.dt, 1)}</td><td>${pl(n.p)}</td><td><span class="rk ${n.hDT >= 5 ? 'bad' : ''}">${n.hDT}</span></td></tr>`).join('')}</tbody></table>
    <div class="mut sm">Target mỗi NV ${fmt(c.nvT, 0)} tr · % dự kiến = lũy kế × ${c.N}/${c.dq} ÷ target</div>`, 'b');
  return h;
}
const short = t => t.split(' ').slice(-2).join(' ');
const pl = p => `<span class="pl ${cls(p)}">${pct(p)}</span>`;

