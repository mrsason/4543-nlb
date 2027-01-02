/* 🏠 Bàn điều hành (QL) */
import { api } from '../api.js';
import { snLoad, snCard, snShow } from '../sinhnhat.js';
import { S, lk, today as todayDT, workers, nameOf, roundInfo } from '../state.js';
import { esc, fmt, pct, vnDate, vnHM, dm, DOWL, dowOf, kpi, card, bar, cls, empty, toast } from '../ui.js';
import { stateOf, openSubmit, jobCard, sortJobs } from '../jobs.js';
import { statusOf } from './commit.js';
import { go } from '../app.js';
import { treSheet, VOTAY } from './home.js';
import { gom, inboxHTML, duyetSheet, bulk } from './duyet.js';
import { aiBox, aiBind } from './troly.js';
import { dangShare } from './bai.js';
import { luoiCard, luoiTao } from '../luoi.js';

const baiCard = L => { if (!L) return ''; const g = L.filter(b => b.status === 'giu').length, d = dangShare(L).length;
  return `<button class="note bs-qc" data-go="bai"><span>📣 <b>Bài share Facebook</b> · ${d} bài NV đang share${g ? ` · <b class="low-t">⚠️ ${g} bài chờ duyệt</b>` : ''}</span><b>›</b></button>`; };
/* 🏍 31/12 (Kha): từ 1/1 mỗi ngày đủ 4 đợt roadshow, mỗi đợt 1 hình Strava → đếm đợt đã giao / đã nộp, thiếu thì báo đỏ */
const RS_NGAY = 4;
const rsCard = (jobs, t) => { if (t < '2027-01-01') return '';
  const G = {}; jobs.filter(j => j.cat === 'roadshow' && j.status !== 'off').forEach(j => (G[j.grp || j.id] ||= []).push(j));
  const D = Object.values(G), xong = D.filter(L => L.some(j => j.status === 'done')).length, thieu = RS_NGAY - D.length, cho = D.filter(L => !L.some(j => j.status === 'done')).map(L => L.map(j => nameOf(j.staff_id)).join(' + '));
  return `<button class="note bs-qc" data-go="giao/rs"><span>🏍 <b>Roadshow hôm nay</b> · ${xong}/${RS_NGAY} đợt đã nộp${thieu > 0 ? ` · <b class="low-t">⚠️ Mới giao ${D.length}/${RS_NGAY} đợt, bấm để giao thêm</b>` : cho.length ? ` · <b class="${vnHM(new Date().toISOString()) >= '16:30' ? 'low-t' : ''}">Chờ: ${esc(cho.join(', '))}</b>` : ' ✅'}</span><b>›</b></button>`; };
/* việc giao riêng (cam kết số…): gom theo từng NV, bấm để mở */
const riengNV = list => { const by = {}; list.forEach(j => (by[j.staff_id] ||= []).push(j));
  return Object.entries(by).sort((a, b) => S.staff.findIndex(x => x.id === a[0]) - S.staff.findIndex(x => x.id === b[0])).map(([id, L]) => {
    const k = L.map(j => stateOf(j).k), xong = k.filter(x => x === 'done' || x === 'late').length, qh = k.filter(x => x === 'over').length, sap = k.filter(x => x === 'soon').length;
    return `<details class="rnv"><summary><b>${esc(nameOf(id))}</b><span>${L.length} việc · <i class="ok-t">${xong} xong</i>${qh ? ` · <i class="low-t">${qh} quá hạn</i>` : ''}${sap ? ` · <i class="mid-t">${sap} sắp hết hạn</i>` : ''}</span></summary>
      <div class="jobs">${L.map(j => jobCard(j)).join('')}</div></details>`; }).join(''); };


/* 👑 Vinh Danh + ⏰ Trễ việc: 2 ô nhỏ */
const vdMini = c => { const nv = (c?.nv || []).filter(n => !n.thieu); if (!nv.length) return '';
  const top = f => { const m = Math.max(...nv.map(n => +n[f] || 0)); return m > 0 ? nv.filter(n => Math.abs((+n[f] || 0) - m) < 1e-9).map(n => String(n.ten).split(' ').pop()).join(', ') : null; };
  const L = [['DT', top('p')], ['TĐ', top('somon')], ['MLN', top('mln')]].filter(x => x[1]); if (!L.length) return '';
  return `<button class="mn vd" data-go="dt/hang/tong">${VOTAY}<span><b>👑 Vinh Danh</b><small>${L.map(([k, n]) => `${k} <b>${esc(n)}</b>`).join(' · ')} ›</small></span></button>`; };
const treMini = (L, t) => { if (!L) return ''; const top = L.filter(x => x.so > 0).slice(0, 3);
  return `<button class="mn tre" data-tre><span><b>⏰ Trễ nhiều nhất</b><small>${top.length ? top.map(x => `${esc(x.ngan)} <b>${x.so}</b>`).join(' · ') + ' ›' : '🎉 Tháng này chưa ai trễ'}</small></span></button>`; };
/* 💰 công nợ kho mình (máy chủ đọc file công nợ 14h45 mỗi ngày): NV shop → đã nhắc + giao việc nộp; ngoài shop → QL xử lý */
const tien = n => (+n || 0).toLocaleString('vi-VN') + 'đ';
const congNoCard = (c, t, jobs = []) => { if (!c || c.ngay !== t || !(c.ds || []).length) return '';
  const tong = c.ds.reduce((a, x) => a + (+x.so || 0), 0);
  const tenNV = x => x.nv.map(id => { const n = nameOf(id); return n !== id ? n : ([x.thu, x.gh].find(v => String(v).startsWith(id + ' ')) || id).split(' - ').pop(); }).join(', ');
  // NV vừa bấm "Đã nộp" sau 14h45 → lấy theo việc hôm nay
  const xongNay = x => jobs.find(j => j.cat === 'congno' && j.ref === x.ma && j.status === 'done');
  const muc = x => { const j = xongNay(x), nop = x.nop || (j && t), anh = x.anh || (j?.photos || [])[0]?.u;
    const tag = !x.nv.length ? '<span class="tag ql">Quản lý xử lý</span>'
      : x.khan ? `<span class="tag hot">🚨 Báo nộp ${x.nopNgay} ngày vẫn còn nợ</span>`
      : nop ? `<span class="tag wait">Đã nộp ${dm(nop)} · chờ kế toán${x.nopNgay != null ? ` (ngày ${x.nopNgay + 1}/2)` : ''}</span>`
      : x.tre ? `<span class="tag hot">⛔ Quá 24h chưa nộp · lần ${x.lan}</span>` : '<span class="tag own">Chưa nộp · hạn 21h</span>';
    return { w: !x.nv.length ? 2 : x.khan ? 0 : nop ? 3 : x.tre ? 1 : 2, h: `<div class="cn-it${x.khan || (x.tre && !nop) ? ' khan' : ''}"><b>${x.nv.length ? esc(tenNV(x)) : 'Không phải NV shop'}</b>${tag}
    <div>${esc(x.ma)} · ${esc(x.loai)} · ${esc(x.ngay)}</div><div>${esc(x.kh)} · <b class="cn-tien">${tien(x.so)}</b></div><small class="mut">Giao: ${esc(x.gh || '–')} · Thu: ${esc(x.thu || '–')}${anh ? ` · <a href="${esc(anh)}" target="_blank" rel="noopener">ảnh đơn hết nợ ›</a>` : ''}</small></div>` }; };
  // QL bấm "Đã xử lý" → ẩn phiếu (lưu settings CONGNO_XL, mọi máy QL cùng thấy); phiếu hết trên file thì tự mất
  const XL = (S.settings && S.settings.CONGNO_XL) || {}, an = c.ds.filter(x => XL[x.ma]), hien = c.ds.filter(x => !XL[x.ma]);
  const L = hien.map(x => { const m = muc(x); m.h = m.h.replace(/<\/div>$/, `<div class="cn-xl"><button class="btn sm ghost" data-cnxl="${esc(x.ma)}">✓ Đã xử lý · ẩn</button></div></div>`); return m; }).sort((a, b) => a.w - b.w);
  const bat = hien.some(x => x.khan || (x.tre && !xongNay(x))), tongH = hien.reduce((a, x) => a + (+x.so || 0), 0);
  const chan = an.length ? `<div class="cn-an mut">Đã ẩn ${an.length} phiếu đã xử lý · <button class="link-btn" data-cnhien>Hiện lại</button></div>` : '';
  if (!hien.length) return an.length ? `<div class="cn-an-only mut">💰 Công nợ hôm nay: ${an.length} phiếu đã xử lý · <button class="link-btn" data-cnhien>Xem</button></div>` : '';
  return card(`${bat ? '🚨' : '💰'} Công nợ chưa thu · ${vnHM(c.luc)}`, L.map(x => x.h).join('') + chan, bat ? 'r' : 'p', `${hien.length} phiếu · ${tien(tongH)}`); };
/* 🩺 Tự kiểm app hằng tuần (máy chủ chạy tối CN) – có lỗi thì hiện thẻ đỏ, ổn thì 1 dòng nhỏ */
// 28/12: thẻ thông báo đã đọc thì ẩn (lưu trên máy), có bản mới thì hiện lại
const daXem = (k, id) => { try { return localStorage.getItem('dmx-dx-' + k) === String(id); } catch (e) { return false; } };
const nutDoc = (k, id) => `<button class="link-btn dx" data-dx="${k}" data-id="${esc(String(id))}">✓ Đã đọc · ẩn</button>`;
function tuKiemCard(k) {
  const nut = '<button class="link-btn" data-tk>Chạy kiểm ngay</button>';
  if (!k || daXem('tukiem', k.luc)) return '';
  const luc = new Date(k.luc), lc = luc.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
  const li = (a, ic) => (a || []).map(x => `<li>${ic} ${esc(x)}</li>`).join('');
  if (!(k.loi || []).length && !(k.nhe || []).length) return `<div class="tk-l mut">🩺 Tự kiểm ${lc}: <b class="ok-t">mọi tính năng ổn</b>${(k.sua || []).length ? ' · đã tự sửa ' + k.sua.length : ''} · <button class="link-btn" data-tkx>Chi tiết</button> · ${nutDoc('tukiem', k.luc)}<div class="tk-ct" hidden><ul>${li(k.sua, '🔧')}<li>✅ ${esc((k.ok || []).join(', '))}</li></ul>${nut}</div></div>`;
  return card(`🩺 Tự kiểm app · ${lc}`, `<ul class="tk-ul">${li(k.loi, '❌')}${li(k.sua, '🔧')}${li(k.nhe, '⚠️')}</ul><p class="mut sm">✅ Ổn: ${esc((k.ok || []).join(', '))}</p><div class="row2">${nut}${nutDoc('tukiem', k.luc)}</div><p class="mut sm">Lỗi ❌ đã gửi vào hộp "Chờ nâng cấp" của Trợ lý AI.</p>`, (k.loi || []).length ? 'r' : 'p', `${(k.loi || []).length} lỗi`);
}
async function cnXL(ma, bo) { const cur = { ...((S.settings && S.settings.CONGNO_XL) || {}) };
  if (bo) { if (ma) delete cur[ma]; else for (const k of Object.keys(cur)) delete cur[k]; } else cur[ma] = { ngay: vnDate(), by: S.me?.id || 'ql' };
  await api.setSetting('CONGNO_XL', cur); S.settings = { ...(S.settings || {}), CONGNO_XL: cur }; }
/* 📋 bản tóm tắt máy chủ gửi 8h45 · 14h55 · 21h: xem lại bản mới nhất ngay trên Bàn điều hành */
const tomTatCard = x => { if (!x?.dong?.length || Date.now() - new Date(x.at) > 26 * 3600e3 || daXem('tomtat', x.at)) return '';
  return card(`📋 Tóm tắt ${esc(x.ten.toLowerCase())}`, `<div class="tt-gon">${x.dong.map(d => { const i = d.indexOf(' '); return `<div><i>${esc(d.slice(0, i))}</i><span>${esc(d.slice(i + 1)).replace(/^([^:]{3,28}:)/, '<b>$1</b>')}</span></div>`; }).join('')}</div><div class="r-al">${nutDoc('tomtat', x.at)}</div>`, x.can ? 'r' : 'g', `${vnHM(x.at)} · ${dm(vnDate(new Date(x.at)))}`); };
let XEM = null, THEO = 'viec';   // THEO: xem theo việc / theo người · XEM null: việc đang diễn ra · 'over': chỉ việc quá hạn · 'all': tất cả việc
export async function render(v) {
  const dv = sessionStorage.getItem('dmx-duyet'); sessionStorage.removeItem('dmx-duyet');
  if (sessionStorage.getItem('dmx-hoc')) { sessionStorage.removeItem('dmx-hoc'); import('./troly.js').then(m => m.hocSheet()); }
  const t = vnDate(); await api.generate(t);
  const cmN = await api.cmDon().catch(() => 0); if (cmN) toast(`Đã huỷ ${cmN} việc báo cáo cam kết của kỳ đã xoá`, 'ok');
  const [jobs, tre, bai, can, sn] = await Promise.all([api.jobs(t), api.treThang().catch(() => null), api.baiList().catch(() => null), api.canDuyet().catch(() => null), snLoad()]);
  const seenG = new Set(); const live = jobs.filter(j => j.status !== 'off' && (!j.grp || (!seenG.has(j.grp) && seenG.add(j.grp))));
  const over = live.filter(j => stateOf(j).k === 'over'), done = live.filter(j => j.status === 'done');
  const IT = gom(jobs, can || [], bai), hong = !can || !bai;
  let h = `<div class="upd">${DOWL[dowOf(t)]}, ${dm(t)}</div>`;
  const c = lk();
  h += tomTatCard(S.kv.tomtat);
  // việc lặp lại giao cho chính quản lý (vd 🗓️ Đồng bộ lịch làm việc tuần sau – CN 17h)
  const cuaToi = sortJobs(jobs.filter(j => j.staff_id === S.me.id && j.status === 'todo' && new Date(j.open_at) <= Date.now()));
  h += congNoCard(S.kv.congno, t, jobs);
  h += tuKiemCard(S.kv.tukiem);
  h += rsCard(jobs, t);
  h += luoiCard(jobs);
  if (cuaToi.length) h += card('Việc của anh', `<div class="jobs">${cuaToi.map(j => jobCard(j)).join('')}</div>`, 'g', `Còn ${cuaToi.length}`);
  // thứ tự: số nóng → cần duyệt → việc đang mở → trợ lý AI → bài share, vinh danh, trễ, sinh nhật
  h += `<div class="hot"><button class="h1 ${over.length ? 'low' : 'ok'} ${XEM === 'over' ? 'on' : ''}" data-xem="over"><b>${over.length}</b><span>Việc quá hạn</span></button>
    <button class="h2 ${XEM === 'all' ? 'on' : ''}" data-xem="all"><b>${done.length}/${live.length}</b><span>Việc đã xong</span></button>
    <button class="h3 ${IT.length ? 'mid' : 'ok'}" data-cd><b>${IT.length}</b><span>Cần duyệt</span></button></div>` + (hong ? '<div class="note">⚠️ Chưa tải đủ mục cần duyệt (mạng yếu). <button class="link-btn" data-lai>Tải lại</button></div>' : '') + (hong && !IT.length ? '' : inboxHTML(IT, jobs));

  // bảng việc lặp lại theo nhóm: việc mỗi người (tên tô màu) · việc chung ca (ai đã nộp)
  const NH = ['Vào ca', 'Đầu ca sáng', 'Hằng ngày', 'Đầu ca chiều', 'Định kỳ tuần', 'Cuối ngày'];
  // lọc: mặc định chỉ việc đang diễn ra / quá hạn; bấm ô số để xem quá hạn hoặc tất cả
  const dang = j => ['over', 'soon', 'open'].includes(stateOf(j).k);
  const hien = XEM === 'all' ? () => true : XEM === 'over' ? j => stateOf(j).k === 'over' : dang;
  const groups = {}; jobs.filter(j => j.template_id).forEach(j => (groups[j.template_id] ||= []).push(j));
  Object.keys(groups).forEach(k => { const l = groups[k]; if (!l.some(hien)) delete groups[k]; else if (XEM === 'over' && !l[0].grp) groups[k] = l.filter(hien); });
  const byNhom = {}; Object.values(groups).forEach(l => (byNhom[l[0].nhom || 'Hằng ngày'] ||= []).push(l));
  const ord = S.staff.map(s => s.id);
  const tplRows = Object.keys(byNhom).sort((a, b) => ((NH.indexOf(a) + 1 || 9) - (NH.indexOf(b) + 1 || 9))).map(nh => `<div class="jg-h">${esc(nh)}</div>` +
    byNhom[nh].sort((a, b) => a[0].due_at.localeCompare(b[0].due_at)).map(list => {
      const j0 = list[0]; list.sort((a, b) => ord.indexOf(a.staff_id) - ord.indexOf(b.staff_id));
      if (j0.grp) { const st = stateOf(j0), d = j0.status === 'done';
        return `<div class="tg"><div class="tg-h"><b>${esc(j0.icon)} ${esc(j0.title)}</b><small>Hạn ${j0.cat === 'nhamoi' ? dm(j0.due_at.slice(0, 10)) + ' ' : ''}${vnHM(j0.due_at)}</small></div>
          <div class="names"><button class="nm ${st.c}" data-job="${j0.id}">${d ? (j0.ai_status === 'bad' ? '🤖⚠️ ' : '✓ ') + esc(nameOf(j0.done_by)) + ' ' + vnHM(j0.done_at) : esc(st.t)}</button>
          ${list.map(j => `<span class="nm ${d && j.staff_id === j0.done_by ? 'ok me' : ''}">${esc(nameOf(j.staff_id))}</span>`).join('')}</div></div>`; }
      const n = list.filter(j => j.status === 'done').length, m = list.filter(j => j.status !== 'off').length;
      return `<div class="tg"><div class="tg-h"><b>${esc(j0.icon)} ${esc(j0.title)}</b><small>Hạn ${j0.cat === 'nhamoi' ? dm(j0.due_at.slice(0, 10)) + ' ' : ''}${vnHM(j0.due_at)} · ${n}/${m}</small></div>
        <div class="names">${list.map(j => { const st = stateOf(j); return `<button class="nm ${st.c}" data-job="${j.id}" title="${esc(st.t)}">${esc(nameOf(j.staff_id))}</button>`; }).join('')}</div></div>`;
    }).join('')).join('');
  const theoNguoi = THEO === 'nguoi' ? riengNV(jobs.filter(j => j.status !== 'off' && hien(j))) : '';
  const manual = sortJobs(jobs.filter(j => !j.template_id && j.status !== 'off' && (XEM === 'all' || hien(j))));
  const rieng = manual.length ? `<div class="jg-h">📌 Giao riêng · bấm tên để xem</div>${riengNV(manual)}` : '';
  const TEN = { over: '⛔ Việc quá hạn', all: '📋 Tất cả việc hôm nay' };
  const bo = XEM ? `<button class="btn ghost wide sm" data-xem="">‹ Về việc đang mở</button>` : '';
  h += card(TEN[XEM] || '📋 Việc đang mở', bo + `<div class="seg sm" data-theo><button class="${THEO === 'nguoi' ? '' : 'on'}" data-v="viec">Theo việc</button><button class="${THEO === 'nguoi' ? 'on' : ''}" data-v="nguoi">Theo người</button></div>` + ((THEO === 'nguoi' ? theoNguoi : tplRows + rieng) || empty(XEM === 'over' ? 'Không có việc quá hạn 🎉' : XEM ? 'Chưa có việc hôm nay.' : 'Không có việc nào đang mở hoặc quá hạn.')) + `<div class="legend"><span class="nm ok">Xong</span><span class="nm open">Đang mở</span><span class="nm mid">Sắp hết hạn</span><span class="nm low">Quá hạn</span></div>
    <button class="btn wide" data-go="giao/new">➕ Giao việc</button>`, 'g');
  h += aiBox() + baiCard(bai) + `<div class="mini2">${vdMini(c)}${treMini(tre, t)}</div>` + snCard(sn.L, sn.chuc);

  v.innerHTML = h; aiBind(v, () => render(v));
  v.onclick = e => {
    const xl = e.target.closest('[data-cnxl]'); if (xl) { xl.disabled = true; cnXL(xl.dataset.cnxl).then(() => { toast('Đã ẩn phiếu công nợ', 'ok'); render(v); }).catch(er => { xl.disabled = false; toast(er.message || 'Lỗi lưu', 'err'); }); return; }
    const dx = e.target.closest('[data-dx]'); if (dx) { try { localStorage.setItem('dmx-dx-' + dx.dataset.dx, dx.dataset.id); } catch (er) {} const c = dx.closest('.card,.tk-l'); if (c) c.remove(); return; }
    if (e.target.closest('[data-tkx]')) { const c = v.querySelector('.tk-ct'); if (c) c.hidden = !c.hidden; return; }
    const tk = e.target.closest('[data-tk]'); if (tk) { tk.disabled = true; tk.textContent = 'Đang kiểm… (~30 giây)'; api.fn('tu_kiem').then(r => { S.kv.tukiem = r; toast((r.loi || []).length ? `Có ${r.loi.length} lỗi – xem thẻ Tự kiểm` : 'Mọi tính năng ổn ✓', (r.loi || []).length ? 'err' : 'ok'); render(v); }).catch(er => { tk.disabled = false; tk.textContent = 'Chạy kiểm ngay'; toast(er.message || 'Lỗi', 'err'); }); return; }
    if (e.target.closest('[data-cnhien]')) { cnXL(null, true).then(() => render(v)).catch(er => toast(er.message || 'Lỗi lưu', 'err')); return; }
    if (e.target.closest('[data-sn]')) return snShow(sn.L, sn.chuc, () => render(v));
    const x = e.target.closest('[data-xem]'); if (x) { const n = x.dataset.xem || null; XEM = XEM === n ? null : n; return render(v).then(() => v.querySelector('[data-theo]')?.closest('.card')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }
    const th = e.target.closest('[data-theo] [data-v]'); if (th) { THEO = th.dataset.v; return render(v); }
    const lu = e.target.closest('[data-luoi]'); if (lu) return luoiTao(jobs, lu);
    if (e.target.closest('.lu-out')) return;
    if (e.target.closest('[data-lai]')) return render(v);
    if (e.target.closest('[data-cd]')) return v.querySelector('.inbox')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
    if (e.target.closest('[data-tre]') && tre) return treSheet(tre, t);
    const bk = e.target.closest('[data-bulk]'); if (bk) return bulk(bk.dataset.bulk, IT, jobs, () => render(v));
    const d = e.target.closest('[data-dv]'); if (d) return duyetSheet(IT, +d.dataset.dv, jobs, () => render(v));
    if (e.target.closest('.aib')) return;
    const j = e.target.closest('[data-job]'); if (j) openSubmit(jobs.find(x => x.id == j.dataset.job), () => render(v));
  };
  if (dv) { const id = +dv, i = dv === 'qh' ? IT.findIndex(x => x.k === 'qh') : IT.findIndex(x => x.j && (x.j.id === id || (x.j.grp && (can || []).some(y => y.id === id && y.grp === x.j.grp))));
    if (i >= 0) duyetSheet(IT, i, jobs, () => render(v)); else toast('Mục này đã được xử lý', 'ok'); }
}
