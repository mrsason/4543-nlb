/* 💰 Doanh thu: Của tôi / Siêu thị */
import { S, isPG, isQL, lk, myLK, today as todayDT, staffById } from '../state.js';
import { E } from '../engine.js';
import { reportImgs, bindReportImgs } from './anh.js';
import { esc, fmt, pct, dm, kpi, card, bar, cls, seg, empty, addDays, vnDate, dayLabel, sheet, zoom } from '../ui.js';

let TAB = 'me';
const SUB = { hang: () => import('./rank.js'), cm: () => import('./commit.js').then(m => ({ render: x => m.board(x) })) };
export async function render(v, [sub, ...rest]) {
  let td = false;
  if (sub === 'td') { td = true; TAB = rest[0] === 'st' ? 'st' : 'me'; rest = []; } else if (sub === 'hang' && rest[0] === 'cm') TAB = 'cm'; else if (['me', 'st', 'hang', 'cm'].includes(sub)) TAB = sub;
  if (isPG()) TAB = 'st'; else if (isQL() && TAB !== 'hang') TAB = 'st';
  const c = lk();
  let h = isPG() ? '' : seg('dt', isQL() ? [['st', 'Siêu thị'], ['hang', 'Xếp hạng']] : [['me', 'Của tôi'], ['st', 'Siêu thị'], ['hang', 'Xếp hạng'], ['cm', 'Cam kết']], TAB);
  const doi = x => { TAB = x; history.replaceState(null, '', '#dt/' + x); render(v, []); };
  v.onclick = e => { const b = e.target.closest('[data-seg="dt"] button'); if (b) return doi(b.dataset.v); const g = e.target.closest('[data-hang]'); if (g) { TAB = 'hang'; history.replaceState(null, '', '#dt/hang/' + g.dataset.hang); render(v, ['hang', g.dataset.hang]); } };
  if (SUB[TAB]) { v.innerHTML = h + '<div id="dsub"></div>'; const d = v.querySelector('#dsub'), m = await SUB[TAB](); return d.isConnected ? m.render(d, rest) : null; }
  if (TAB === 'st') h += isQL() ? reportImgs() : '<button class="btn ghost wide" id="xanh">🖼️ Xem ảnh báo cáo (LKNV · Realtime)</button>';
  if (!v.__ri) { v.__ri = 1; bindReportImgs(v, () => render(v, [])); }
  if (!c) { v.innerHTML = h + empty('Chưa có số lũy kế. Số sẽ hiện sau khi quản lý cập nhật LKNV.'); return; }
  const T = await import('./td.js');
  h += TAB === 'me' ? tomTat(c) + mine(c) : store(c);
  if (TAB !== 'me' || myLK(c)) h += `<details class="tdct" ${td ? 'open' : ''}><summary>🏆 Chi tiết thi đua ${c.rows.length} môn <small>${TAB === 'me' ? 'của tôi' : 'siêu thị'}</small></summary>${TAB === 'me' ? T.mine(c) : T.store(c)}</details>`;
  // 5: một dòng công thức chung cuối trang
  h += `<p class="mut sm c">Target tháng mỗi NV = ${fmt(E.cfg().mtNV, 1)} tr × ${E.pc(E.heSo().dt)} = ${fmt(c.nvT, 0)} tr · Siêu thị = ${fmt(c.st.tg, 0)} tr · % dự kiến = lũy kế × ${c.N}/${c.dq} ÷ target · vạch đứng trên thanh = tiến độ chuẩn hôm nay (${pct(c.dq / c.N * 100)})</p>`;
  v.innerHTML = h; if (td) v.querySelector('.tdct')?.scrollIntoView();
  const xa = v.querySelector('#xanh');
  if (xa) xa.onclick = () => { const sh = sheet(reportImgs().replace(/<label[\s\S]*?<\/label>/g, ''), { title: 'Ảnh báo cáo mới nhất' });
    (sh?.el || document.querySelector('.sheet-wrap:last-of-type'))?.addEventListener('click', e => { const z = e.target.closest('[data-rz]'); if (z) zoom(z.dataset.rz); }); };
}
const upd = c => `<div class="upd">🕒 Lũy kế đến hết ${dm(c.s.den)} · ${c.dq}/${c.N} ngày${c.s.luc ? ' · Cập nhật ' + esc(c.s.luc) : ''}</div>`;

/* 3 câu hay hỏi nhất: thiếu bao nhiêu mỗi ngày · môn nào kém nhất · đang hạng mấy */
function tomTat(c) {
  const me = myLK(c); if (!me) return '';
  const kem = me.rows.filter(r => r.t > 0).map(r => ({ ...r, x: r.has ? r.pdk : 0 })).sort((a, b) => a.x - b.x).slice(0, 3);
  return `<section class="tt3"><div class="tt-a"><span>Cần bán mỗi ngày để đạt target</span><b>${fmt(me.tday, 1)}<small> tr</small></b></div>
    <div class="tt-h">${[['dt', 'Doanh thu', me.hDT], ['td', 'Thi đua', me.hTD], ['mln', 'Lọc nước', me.hMLN]].map(([k, l, x]) => `<button data-hang="${k}"><small>Hạng ${l}</small><b class="${x >= 5 ? 'low-t' : ''}">#${x}</b></button>`).join('')}</div>
    <div class="tt-k"><b>3 môn cần đẩy nhất</b>${kem.map(r => `<div><span>${esc(E.short(r.n))}</span><small>cần ${fmt(r.can, r.can < 1 ? 2 : 1)} ${r.u === 'SL' ? 'cái' : 'tr'}/ngày</small>${`<span class="pl ${cls(r.x)}">${pct(r.x)}</span>`}</div>`).join('')}</div></section>`;
}
function mine(c) {
  const me = myLK(c); if (!me) return empty('Chưa có số của bạn trong LKNV.');
  const t = todayDT(), nt = t ? t.x.nv.find(n => n.ten === me.ten) : null;
  let h = upd(c);
  h += card('Doanh thu tháng của tôi', `<div class="kps k3">${kpi('DT lũy kế', fmt(me.dt, 1) + '<small> tr</small>')}${kpi('Dự kiến cuối tháng', fmt(me.dk, 0) + `<small> / ${fmt(c.nvT, 0)} tr</small>`)}${kpi('% dự kiến', pct(me.p), cls(me.p))}</div>
    ${bar(me.p, c.dq / c.N * 100)}`, 'b', '#' + me.hDT + ' doanh thu');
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
    ${bar(st.p, c.dq / c.N * 100)}`, 'b');
  const t = todayDT();
  if (t) h += card(t.kind === 'rt' ? `Hôm nay · realtime ${t.r.gio}` : `Hôm nay · chốt ${t.r.gio}`, `<div class="kps k3">${kpi('Doanh thu', fmt(t.r.stDT, 0) + '<small> tr</small>')}${kpi('Target ngày', fmt(t.x.stT, 0) + '<small> tr</small>')}${kpi('Môn đạt ngày', t.x.dat.length + '<small>/' + t.x.rows.length + '</small>', 'ok')}</div>
    <table class="tb"><thead><tr><th class="l">Nhân viên</th><th>DT (tr)</th><th>Target ngày</th><th>%</th></tr></thead><tbody>${t.x.nv.map(n => `<tr><td class="l"><b>${esc(short(n.ten))}</b></td><td>${fmt(n.dt, 1)}</td><td>${fmt(n.tg, 1)}</td><td>${pl(n.pDay)}</td></tr>`).join('')}</tbody></table>`, 'b');
  return h;
}
const short = t => t.split(' ').slice(-2).join(' ');
const pl = p => `<span class="pl ${cls(p)}">${pct(p)}</span>`;

