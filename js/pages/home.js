/* 🏠 Ca của tôi (NV + PG) */
import { api, treTu } from '../api.js';
import { snLoad, snCard, snShow } from '../sinhnhat.js';
import { S, isPG, lk, myLK, ranking, shiftOf, weekDays, today as todayDT, roundInfo, soldIn } from '../state.js';
import { esc, fmt, pct, vnDate, vnHM, addDays, dayLabel, DOWL, dowOf, dm, kpi, card, bar, cls, toast, errMsg, avatar, empty, sheet, confirmBox } from '../ui.js';
import * as JB from '../jobs.js';
import { jobCard, openSubmit, openPhieu, nhomPhieu, sortJobs, stateOf, isPending } from '../jobs.js';
import { pushCard } from '../push.js';
import { commitCard, commitClick } from './commit.js';
import { go } from '../app.js';

export async function render(v) {
  const t = vnDate(), me = S.me;
  await api.generate(t);
  const [jobs, off, rounds, tre, sn] = await Promise.all([api.jobs(t), api.isOff(t).catch(() => false), api.rounds().catch(() => []), api.treThang().catch(() => null), snLoad()]);
  const mine = sortJobs(jobs.filter(j => j.staff_id === me.id));
  api.seen(mine.filter(j => !j.seen_at).map(j => j.id)).catch(() => {});
  const sh = shiftOf(me, t), mai = shiftOf(me, addDays(t, 1));
  // việc công nợ đã hiện ở thẻ 💰 riêng → không lặp lại trong danh sách việc
  const cnRef = new Set(S.kv.congno?.ngay === t ? (S.kv.congno.ds || []).filter(x => (x.nv || []).includes(me.id)).map(x => x.ma) : []), ngoaiCN = j => !(j.cat === 'congno' && cnRef.has(j.ref));
  const next = mine.filter(ngoaiCN).find(isPending), PH = nhomPhieu(mine), phN = next && PH[next.nhom] ? next.nhom : null;
  const doneN = mine.filter(j => j.status === 'done').length, needN = mine.filter(j => j.status !== 'off').length;
  const c = lk(), my = isPG() ? null : myLK(c);
  const rk = my ? ranking(c).find(x => x.ten === my.ten) : null;

  const hoiNV = !isPG() && ((S.settings && S.settings.HOI_NV) || ['322760']).map(String).includes(String(me.id));   // 28/12: NV mới hỏi nghiệp vụ
  let h = vinhDanh(c) + (hoiNV ? '<div id="hoi-nv"></div>' : '') + `<section class="hero">
    <div class="hr1">${avatar(me.ngan, me.id)}<div><div class="hi">Chào ${esc(me.ngan)} 👋</div>
    <div class="hs">${DOWL[dowOf(t)]}, ${dm(t)} · ${sh ? (sh.off ? '<b>Hôm nay OFF</b>' : `Ca <b>${esc(sh.label)}</b> ${esc(sh.txt || '')}`) : 'Chưa có lịch ca tuần này'}</div>${mai ? `<div class="hs">Mai: ${mai.off ? '<b>OFF</b>' : `ca <b>${esc(mai.label)}</b>`}</div>` : ''}</div></div>
    <div class="hr2"><div><b>${doneN}/${needN}</b><span>Việc xong</span></div>
      ${my ? `<div><b>${pct(my.p)}</b><span>DT dự kiến</span></div><div><b>${my.somon}/${c.rows.length}</b><span>môn về đích</span></div><div><b>#${rk?.hang ?? '–'}</b><span>hạng tổng</span></div>`
        : `<div><b>${mine.filter(j => stateOf(j).k === 'over').length}</b><span>Quá hạn</span></div>`}</div></section>`;

  h += cnNV(S.kv.congno, t, me, mine);
  if (next) { const st = stateOf(next);
    h += `<section class="next ${st.k}"><div class="nx-l"><span class="nx-tag">Việc tiếp theo</span><b>${esc(next.icon)} ${esc(next.title)}</b><small>${esc(st.t)}</small>${JB.khuDong?.(next) ? `<small style="display:block;font-weight:700;color:#0B4EA2;margin-top:2px">${esc(JB.khuDong(next))}</small>` : ''}</div>
      <button class="btn" data-job="${next.id}">${next.proof === 'photo' ? '📷 Nộp ngay' : next.cat === 'nhamoi' ? '🏠 Xem' : '✅ Xong'}</button>${phN ? `<button class="btn ghost ph-n" data-ph="${esc(phN)}">📋 Nộp chung ${PH[phN].length} việc ${esc(phN.toLowerCase())}</button>` : ''}</section>`; }

  const NH = ['Vào ca', 'Đầu ca sáng', 'Hằng ngày', 'Đầu ca chiều', 'Định kỳ tuần', 'Cuối ngày'];
  const todo = mine.filter(j => j.status !== 'done' && j.status !== 'off' && ngoaiCN(j)), khac = todo.filter(j => j !== next), rest = khac.filter(j => stateOf(j).k !== 'wait'), cho = khac.filter(j => stateOf(j).k === 'wait');
  const done = mine.filter(j => j.status === 'done'), loi = done.filter(j => j.ai_status === 'bad' || j.ai_status === 'ql_sai'), xong = done.filter(j => !loi.includes(j));
  const groups = {}; rest.forEach(j => (groups[j.nhom || (j.template_id ? 'Hằng ngày' : 'Việc được giao')] ||= []).push(j));
  const keys = Object.keys(groups).sort((a, b) => ((NH.indexOf(a) + 1 || 9) - (NH.indexOf(b) + 1 || 9)));
  if (loi.length) h += `<details class="canxem"><summary>⚠️ <b>${loi.length} báo cáo cần làm lại</b> · bấm để xem</summary><div class="jobs">${loi.map(j => jobCard(j)).join('')}</div></details>`;
  h += card(next ? 'Việc còn lại' : 'Việc hôm nay', (rest.length ? keys.map(k => `<div class="jg"><div class="jg-h">${esc(k)}${PH[k] && k !== phN ? `<button class="ph-b" data-ph="${esc(k)}">📋 Nộp chung ${PH[k].length} việc</button>` : `<small>Còn ${groups[k].length}</small>`}</div><div class="jobs">${groups[k].map(j => jobCard(j)).join('')}</div></div>`).join('') : empty(next ? 'Hiện chỉ có 1 việc ở trên.' : needN ? 'Đã xong hết việc hôm nay 👍' : 'Hôm nay chưa có việc.'))
    + (cho.length ? `<details class="da-nop"><summary>🔒 Chưa tới giờ · ${cho.length} việc <small>mở sớm nhất ${vnHM(cho.map(j => j.open_at).sort()[0])}</small></summary><div class="jobs">${cho.map(j => jobCard(j)).join('')}</div></details>` : '')
    + (xong.length ? `<details class="da-nop"><summary>✅ Đã nộp hôm nay · ${xong.length} <small>xem lại · nộp lại · xin bỏ trễ</small></summary><div class="jobs">${xong.map(j => jobCard(j)).join('')}</div></details>` : '')
    + `<button class="link-btn" id="off">${off ? '↩️ Bỏ "Hôm nay nghỉ"' : '🌙 Hôm nay nghỉ (không tính trễ)'}</button>`, 'g', `Tổng còn ${todo.length} việc`);

  // thẻ bật thông báo + các kỳ cam kết đang chạy (QL có thể mở nhiều kỳ cho từng nhóm NV): tải song song cho nhanh
  const myRounds = isPG() ? [] : rounds.filter(x => !roundInfo(x).ended && (!x.nv || !x.nv.length || x.nv.map(String).includes(String(S.me.id))));
  const [pc, ...cms] = await Promise.all([pushCard(), ...myRounds.map(r => commitCard(r).catch(e => card('🎯 Cam kết số', empty('Lỗi tải cam kết: ' + esc(errMsg(e))), 'p')))]);
  h += pc + cms.join('');

  // sinh nhật · trễ việc: xếp sau việc cần làm (vinh danh đã đưa lên đầu trang)
  h += snCard(sn.L, sn.chuc) + treBar(tre, t);
  const days = weekDays(t);
  h += card('🗓️ Lịch tuần của tôi', `<div class="wk">${days.map(d => { const s = shiftOf(me, d);
    return `<div class="wd ${d === t ? 'now' : ''} ${s?.off ? 'off' : ''}"><span>${dayLabel(d).split(' ')[0]}</span><b>${d.slice(8)}</b><small>${s ? esc(s.off ? 'OFF' : s.label) : '–'}</small></div>`; }).join('')}</div>
    <button class="link-btn" data-go="lich">Xem lịch cả shop ›</button>`, 'p');

  v.innerHTML = h;
  { const hn = v.querySelector('#hoi-nv'); if (hn) import('./tt.js').then(m => m.hoiCard(hn, me)).catch(() => {}); }
  v.onclick = async e => {
    if (e.target.closest('[data-sn]')) return snShow(sn.L, sn.chuc, () => render(v));
    if (await commitClick(e, () => render(v))) return;
    const ph = e.target.closest('[data-ph]'); if (ph) return openPhieu(ph.dataset.ph, t, () => render(v));
    const j = e.target.closest('[data-job]'); if (j) { const job = jobs.find(x => x.id == j.dataset.job); return openSubmit(job, () => render(v)); }
    const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
    if (e.target.closest('[data-tre]') && tre) return treSheet(tre, t, () => render(v));
    if (e.target.closest('#off')) { if (!off && !await confirmBox('Hôm nay bạn nghỉ? Các việc hôm nay sẽ không tính trễ. Chỉ bấm khi bạn nghỉ thật.', 'Đúng, tôi nghỉ')) return; try { await api.dayOff(!off, t); toast(off ? 'Đã bỏ nghỉ' : 'Đã ghi nhận hôm nay nghỉ', 'ok'); render(v); } catch (err) { toast(errMsg(err), 'err'); } }
  };
}
const pctPill = p => `<span class="pl ${cls(p)}">${pct(p)}</span>`;

/* ⏰ Top 3 trễ việc tháng này (cả shop đều thấy) — nộp sau hạn + quá hạn chưa nộp */
const rkOf = (L, x) => 1 + L.filter(y => y.so > x.so).length;   // bằng số trễ thì cùng hạng
/* 👑 Vinh danh top 1: doanh thu (vàng) · thi đua (bạc) · máy lọc nước (đồng) — theo lũy kế mới nhất */
export const VOTAY = `<svg class="vd-mc" viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="58" rx="0" r="0"/>
  <path d="M14 64 C14 46 22 40 32 40 C42 40 50 46 50 64 Z" fill="#1f6fe0"/><path d="M26 40 L32 47 L38 40 L35 39 L32 43 L29 39 Z" fill="#0d4fb8"/><rect x="38" y="51" width="8" height="5" rx="1" fill="#ffd400"/>
  <circle cx="32" cy="24" r="14" fill="#ffd9b8"/><path d="M18 22 C18 10 46 8 46 22 C42 16 24 16 18 22 Z" fill="#3a2a20"/>
  <circle cx="27" cy="25" r="1.8" fill="#2a1d14"/><circle cx="37" cy="25" r="1.8" fill="#2a1d14"/>
  <path d="M26.5 31 Q32 36 37.5 31" stroke="#b5462f" stroke-width="2" fill="none" stroke-linecap="round"/>
  <circle cx="23" cy="30" r="2.4" fill="#ffb3a1" opacity=".7"/><circle cx="41" cy="30" r="2.4" fill="#ffb3a1" opacity=".7"/>
  <g class="vd-hl"><ellipse cx="25" cy="49" rx="5" ry="6.5" fill="#ffd9b8" stroke="#e8b48f"/></g>
  <g class="vd-hr"><ellipse cx="39" cy="49" rx="5" ry="6.5" fill="#ffd9b8" stroke="#e8b48f"/></g>
  <g class="vd-sp"><path d="M10 40 l3 -4 M8 47 h5 M54 40 l-3 -4 M56 47 h-5" stroke="#f2b400" stroke-width="2.2" stroke-linecap="round"/></g>
</svg>`;
const KIM = { vang: ['#fff6c2', '#ffd34d', '#e0a000', '#8a5600'], bac: ['#ffffff', '#e4e8ee', '#a7b0bb', '#5f6874'], dong: ['#ffe2c2', '#e3a466', '#b0692b', '#6b3810'] };
const CROWN = (id, k, sz) => { const [a, b, c, d] = KIM[k]; return `<svg class="vd-cr ${sz}" viewBox="0 0 64 48" aria-hidden="true"><defs>
  <linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".4" stop-color="${b}"/><stop offset=".75" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></linearGradient>
  <linearGradient id="h${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <clipPath id="c${id}"><path d="M6 16 L18 28 L32 6 L46 28 L58 16 L53 40 H11 Z"/><rect x="10" y="39" width="44" height="7" rx="2"/></clipPath></defs>
  <path d="M6 16 L18 28 L32 6 L46 28 L58 16 L53 40 H11 Z" fill="url(#g${id})" stroke="${d}" stroke-width="1.6" stroke-linejoin="round"/>
  <rect x="10" y="39" width="44" height="7" rx="2" fill="url(#g${id})" stroke="${d}" stroke-width="1.6"/>
  <circle cx="6" cy="15" r="3.6" fill="url(#g${id})" stroke="${d}" stroke-width="1.3"/><circle cx="32" cy="5" r="3.8" fill="url(#g${id})" stroke="${d}" stroke-width="1.3"/><circle cx="58" cy="15" r="3.6" fill="url(#g${id})" stroke="${d}" stroke-width="1.3"/>
  <circle cx="32" cy="30" r="4.4" fill="#e0193a" stroke="#7a0016"/><circle cx="20" cy="33" r="3" fill="#1f6fe0" stroke="#0c3a85"/><circle cx="44" cy="33" r="3" fill="#1fae5b" stroke="#0b5c2e"/><circle cx="30.6" cy="28.6" r="1.3" fill="#fff" opacity=".9"/>
  <g clip-path="url(#c${id})"><rect class="vd-sh" x="-30" y="0" width="20" height="48" fill="url(#h${id})"/></g></svg>`; };
export function vinhDanh(c) {
  const nv = (c?.nv || []).filter(n => !n.thieu); if (!nv.length) return '';
  const top = f => { const m = Math.max(...nv.map(n => +n[f] || 0)); if (!(m > 0)) return null;
    return { ten: nv.filter(n => Math.abs((+n[f] || 0) - m) < 1e-9).map(n => String(n.ten).split(' ').pop()).join(', '), v: m }; };
  const L = [['l1', 'Doanh thu', top('p'), v => pct(v)], ['l2', 'Thi đua', top('somon'), v => `${v}/${c.rows.length}`], ['l3', 'Lọc nước', top('mln'), v => pct(c.nTD ? v * c.K / c.nTD : v)]].filter(x => x[2]);
  if (!L.length) return '';
  return `<section class="vdbar"${isPG() ? '' : ' data-go="dt/hang/tong"'}><div class="vd-t"><span class="vd-tl">${VOTAY}👑 Vinh Danh</span><small>Lũy kế đến ${dm(c.s.den)} ${isPG() ? '' : ' · bấm xem hạng ›'}</small></div>
    <div class="vd-cs">${L.map(([k, t, x, f], i) => `<span class="vd-c ${k}"${isPG() ? '' : ` data-go="dt/hang/${{ l1: 'dt', l2: 'td', l3: 'mln' }[k]}"`}><span class="vd-h">${CROWN(i, 'vang', k)}<small>${t}</small></span><span class="vd-v"><b${x.ten.includes(',') ? ' class="nh"' : ''}>${esc(x.ten)}</b><em>${f(x.v)}</em></span></span>`).join('')}</div></section>`;
}
export function treBar(L, t) {
  if (!L || !L.length) return '';
  const top = L.filter(x => x.so > 0).slice(0, 3), th = +t.slice(5, 7);
  return `<section class="trebar" data-tre>${top.length
    ? `<div class="tb-t">⏰ Trễ việc nhiều nhất<small>${treTu(t).endsWith('-01') ? 'Tháng ' + th : 'Từ ' + dm(treTu(t))} · bấm xem thêm ›</small></div><div class="tb-cs">${top.map(x => { const r = rkOf(L, x); return `<span class="tb-c"><i class="r${r}">${r}</i>${esc(x.ngan)}<em>${x.so}</em></span>`; }).join('')}</div>`
    : `<div class="tb-t ok">🎉 Tháng ${th} chưa ai trễ việc<small>Giữ vững nhé!</small></div>`}</section>`;
}
export async function treSheet(L, t, after) {
  const me = S.me, th = +t.slice(5, 7), mine = L.find(x => x.id === me.id);
  let h = `<div class="tb-ls">${L.map(x => { const r = rkOf(L, x); return `<div class="tb-r${x.id === me.id ? ' me' : ''}"><i class="${x.so && r <= 3 ? 'r' + r : 'r0'}">${r}</i><b>${esc(x.ten)}</b><small>${x.tre} nộp trễ · ${x.qh} quá hạn</small><em>${x.so}</em></div>`; }).join('')}</div>
    <p class="mut sm">Tính từ ${dm(treTu(t))} đến hôm nay · trễ = nộp sau hạn + quá hạn chưa nộp · ngày nghỉ, việc tắt không tính.</p>`;
  const sh = sheet(h + (mine ? '<div class="mut sm c">Đang tải việc trễ của bạn…</div>' : ''), { title: `⏰ Trễ việc tháng ${th}` });
  if (!mine) return;
  const now = new Date(), js = (await api.jobsBy({ from: treTu(t), staff: me.id }).catch(() => []))
    .filter(j => j.staff_id === me.id && j.day <= t && ((j.status === 'done' && j.late) || (j.status === 'todo' && new Date(j.due_at) < now))).sort((a, b) => b.day.localeCompare(a.day));
  const b = sh.el; if (!b) return;
  b.innerHTML = h + `<div class="sec-t">Việc trễ của bạn (${js.length})</div>` + (js.length ? `<div class="tb-my">${js.map(j => `<div${j.status === 'done' || j.day === t ? ` data-tj="${j.id}"` : ''}><span>${dm(j.day)}</span><b>${esc(j.icon || '')} ${esc(j.title)}</b><small class="${j.status === 'done' ? 'mid-t' : 'low-t'}">${j.status === 'done' ? (j.xin_mien ? (j.xin_kq ? 'đã duyệt' : 'chờ duyệt') : 'nộp trễ · xin bỏ trễ ›') : j.day === t ? 'nộp ngay ›' : 'quá hạn'}</small></div>`).join('')}</div>` : empty('Bạn không trễ việc nào tháng này 👍'));
  b.addEventListener('click', e => { const x = e.target.closest('[data-tj]'); if (x) openSubmit(js.find(j => j.id == x.dataset.tj), () => { sh.close(); after && after(); }); });
}

/* 💰 công nợ của tôi (máy chủ kiểm 14h45): chưa nộp → nút Đã nộp (ảnh đơn hàng hết công nợ) · đã nộp → chờ kế toán · quá 4 ngày → khẩn */
function cnNV(c, t, me, mine) {
  if (!c || c.ngay !== t) return '';
  const XL = (S.settings && S.settings.CONGNO_XL) || {}, ds = (c.ds || []).filter(x => (x.nv || []).includes(me.id) && !XL[x.ma]); if (!ds.length) return '';
  const tien = n => (+n || 0).toLocaleString('vi-VN') + 'đ';
  const it = ds.map(x => { const j = mine.find(j => j.cat === 'congno' && j.ref === x.ma && j.status !== 'off'), xong = j?.status === 'done', nop = x.nop || (xong && t);
    const tt = x.khan ? `<div class="cn-k">⚠️ Báo nộp ${dm(x.nop)} nhưng ${x.nopNgay} ngày file công nợ vẫn còn – kiểm tra lại với kế toán NGAY</div>`
      : nop ? `<span class="tag wait">Đã nộp ${dm(nop)} · chờ kế toán cập nhật</span>`
      : j ? `<button class="btn wide" data-job="${j.id}">✅ Đã nộp – hoàn tất</button><div class="mut sm" style="text-align:center;margin-top:4px">Bằng chứng: ảnh đơn hàng trên hệ thống đã hết công nợ</div>` : '';
    return `<div class="cn-it${x.khan || (x.tre && !nop) ? ' khan' : ''}"><b>${esc(x.ma)}</b> · xuất ${esc(x.ngay)}${x.tre && !nop ? ' <span class="tag hot">Quá 24h</span>' : ''}
      <div>${esc(x.kh)}</div><div><b class="cn-tien">${tien(x.so)}</b>${!nop ? ' <small class="mut">· nộp trong hôm nay, hạn 21h00</small>' : ''}</div>${tt}</div>`; }).join('');
  const can = ds.filter(x => !x.nop && !mine.some(j => j.cat === 'congno' && j.ref === x.ma && j.status === 'done')).length;
  return card(can ? '💰 Công nợ cần nộp hôm nay' : '💰 Công nợ đã nộp', it, can || ds.some(x => x.khan) ? 'r' : 'g', `${ds.length} phiếu`);
}
