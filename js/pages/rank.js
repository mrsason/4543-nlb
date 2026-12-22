/* 🏅 Xếp hạng (mục nhỏ trong tab Doanh thu): Tổng / Doanh thu / Thi đua / Máy lọc nước / Cam kết */
import { S, lk, ranking, staffById } from '../state.js';
import { esc, fmt, pct, dm, card, seg, empty, cls, sheet, avatar, fold } from '../ui.js';
import { board } from './commit.js';
import { E } from '../engine.js';

let TAB = 'tong';
export async function render(v, [sub]) {
  if (sub) TAB = sub; if (TAB === 'cm') TAB = 'tong';
  let h = seg('rk', [['tong', 'Tổng'], ['dt', 'Doanh thu'], ['td', 'Thi đua'], ['mln', 'Lọc nước']], TAB).replace('class="seg"', 'class="seg sm"');
  if (TAB === 'cm') { v.innerHTML = h + '<div id="cmb"></div>'; await board(v.querySelector('#cmb')); bindSeg(v); return; }
  const c = lk(); if (!c) { v.innerHTML = h + empty('Chưa có số lũy kế.'); bindSeg(v); return; }
  const R = ranking(c), meTen = staffById(S.me.id)?.ten;
  h += `<div class="upd">🕒 Lũy kế đến hết ${dm(c.s.den)} · ${c.dq}/${c.N} ngày</div>`;
  let list, val, sub2;
  if (TAB === 'tong') { list = R; val = x => fmt(x.diem, 0) + '<small> điểm</small>'; sub2 = x => `Thi đua ${fmt(x.dTD, 0)} + DT ${fmt(x.dDT, 0)}`; }
  if (TAB === 'dt') { list = [...R].sort((a, b) => a.hDT - b.hDT); val = x => pct(x.p); sub2 = x => `${fmt(x.dt, 1)} tr · dự kiến ${fmt(x.dk, 0)} tr`; }
  if (TAB === 'td') { list = [...R].sort((a, b) => a.hTD - b.hTD); val = x => x.somon + '<small>/' + c.rows.length + '</small>'; sub2 = () => 'môn dự kiến về đích'; }
  if (TAB === 'mln') {
    const mn = c.rows.find(r => fold(r.n).includes('maylocnuoc'));
    if (!mn) { v.innerHTML = h + empty('Tháng này chưa có môn Máy lọc nước.'); bindSeg(v); return; }
    const ml = x => x.rows.find(r => r.n === mn.n) || { pdk: 0, th: 0, t: 0, u: mn.u };
    const n1 = (y, u) => u === 'SL' ? fmt(y, y < 10 ? 1 : 0) : fmt(y, 1);
    list = [...R].sort((a, b) => a.hMLN - b.hMLN);
    val = x => pct(ml(x).pdk); sub2 = x => { const r = ml(x); return `Đã bán ${n1(r.th, r.u)} / ${n1(r.t, r.u)} ${r.u === 'SL' ? 'cái' : 'tr'}`; };
  }
  const hk = { tong: 'hang', dt: 'hDT', td: 'hTD', mln: 'hMLN' }[TAB];
  const top = list.slice(0, 3);
  h += `<div class="podium">${[1, 0, 2].map(i => top[i] ? `<div class="pd p${i + 1}" data-ten="${esc(top[i].ten)}">${avatar(short(top[i].ten), top[i].ma)}<b>${esc(short(top[i].ten))}</b><span>${val(top[i])}</span><i>${top[i][hk]}</i></div>` : '').join('')}</div>`;
  h += card('', `<div class="rlist">${list.map(x => `<button class="ri ${x.ten === meTen ? 'me' : ''}" data-ten="${esc(x.ten)}"><span class="rk ${x[hk] >= 5 ? 'bad' : ''}">${x[hk]}</span>${avatar(short(x.ten), x.ma)}
    <span class="rn"><b>${esc(x.ten)}</b><small>${sub2(x)}</small></span><span class="rv">${val(x)}</span></button>`).join('')}</div>`);
  h += `<p class="mut sm c">${TAB === 'tong' ? 'Điểm tổng = điểm thi đua (số môn dự kiến về đích ÷ ' + c.rows.length + ' môn × 100) + điểm doanh thu (% dự kiến hoàn thành target ' + E.pc(E.heSo().dt) + ').' : TAB === 'dt' ? 'Hạng doanh thu theo % dự kiến hoàn thành target tháng (' + E.pc(E.heSo().dt) + ').' : TAB === 'mln' ? 'Hạng máy lọc nước theo % dự kiến hoàn thành môn Máy lọc nước (target mỗi NV = target siêu thị × ' + E.pc(E.heSo().td) + ' ÷ ' + c.nv.length + ').' : 'Hạng thi đua theo số môn dự kiến về đích (target ' + E.pc(E.heSo().td) + ').'} Hạng 5–7 tô đỏ.</p>`;
  v.innerHTML = h; bindSeg(v);
  v.onclick = e => {
    const b = e.target.closest('[data-seg="rk"] button'); if (b) { TAB = b.dataset.v; history.replaceState(null, '', '#dt/hang/' + TAB); return render(v, []); }
    const r = e.target.closest('[data-ten]'); if (r) detail(c, R.find(x => x.ten === r.dataset.ten));
  };
}
function bindSeg(v) { v.onclick = e => { const b = e.target.closest('[data-seg="rk"] button'); if (b) { TAB = b.dataset.v; history.replaceState(null, '', '#dt/hang/' + TAB); render(v, []); } }; }
const short = t => t.split(' ').slice(-1)[0];
function detail(c, x) {
  if (!x) return;
  sheet(`<div class="kps k3"><div class="kp"><div class="l">Hạng tổng</div><div class="v">#${x.hang}</div></div><div class="kp ${cls(x.p)}"><div class="l">DT dự kiến</div><div class="v">${pct(x.p)}</div></div><div class="kp ok"><div class="l">Môn về đích</div><div class="v">${x.somon}/${c.rows.length}</div></div></div>
    <div class="mut sm">DT lũy kế ${fmt(x.dt, 1)} tr · Cần ${fmt(x.tday, 1)} tr/ngày · Hạng DT #${x.hDT} · Hạng thi đua #${x.hTD} · Hạng lọc nước #${x.hMLN}</div>`, { title: esc(x.ten) });
}
export { fold };
