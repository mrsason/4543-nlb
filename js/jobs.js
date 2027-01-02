/* Việc: trạng thái, thẻ việc, hộp nộp việc, hộp quản lý việc */
import { DD_URL } from './config.js';
import * as SD from './pages/sodo.js';   // import cả gói: máy còn giữ bản cũ trong bộ nhớ đệm vẫn chạy được
const khuCua = id => SD.khuCua ? SD.khuCua(id) : { ds: [] }, khuHtml = (id, toi) => SD.khuHtml ? SD.khuHtml(id, toi) : '', khuMo = el => SD.khuMo && SD.khuMo(el);
import { api } from './api.js';
import { S, isQL, nameOf } from './state.js';
import { esc, sheet, toast, errMsg, when, minsTxt, vnHM, zoom, confirmBox, compress, dm } from './ui.js';

/* thời lượng gọn cho nhãn: 25p · 7h10 · 2 ngày */
const gon = m => { m = Math.round(m); return m < 60 ? m + 'p' : m < 1440 ? Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '') : Math.floor(m / 1440) + ' ngày'; };
export function stateOf(j, now = Date.now()) {
  if (j.status === 'off') return { k: 'off', t: j.off_reason || 'Miễn', c: 'na' };
  if (j.status === 'done') { const by = j.grp && j.done_by && j.done_by !== j.staff_id ? nameOf(j.done_by) + ' ' : '';
    if (j.ai_status === 'bad') return { k: 'late', t: '🤖 Báo cáo cần xem', c: 'low' };
    if (j.ai_status === 'ql_sai') return { k: 'late', t: '✍️ QL nhận xét sai', c: 'low' };
    return j.late ? { k: 'late', t: by + 'nộp trễ ' + vnHM(j.done_at), c: 'mid' } : { k: 'done', t: (by ? by + 'xong ' : 'Xong ') + vnHM(j.done_at), c: 'ok' }; }
  const o = new Date(j.open_at).getTime(), d = new Date(j.due_at).getTime();
  if (now < o - 5 * 60e3) return { k: 'wait', t: 'Mở lúc ' + vnHM(j.open_at), c: 'na' };
  if (now > d) return { k: 'over', t: 'Quá hạn ' + gon((now - d) / 60e3), c: 'low' };
  if (d - now < 60 * 60e3) return { k: 'soon', t: 'Còn ' + minsTxt((d - now) / 60e3), c: 'mid' };
  return { k: 'open', t: 'Hạn ' + when(j.due_at), c: 'open' };
}
let DANGMO = false;
const ORDER = { over: 0, soon: 1, open: 2, wait: 3, late: 4, done: 5, off: 6 };
export const sortJobs = list => [...list].sort((a, b) => (ORDER[stateOf(a).k] - ORDER[stateOf(b).k]) || a.due_at.localeCompare(b.due_at));
export const isPending = j => ['over', 'soon', 'open'].includes(stateOf(j).k);

/* 🧹 việc Vệ sinh: khu phụ trách theo Sơ đồ vệ sinh */
export const khuDong = j => { if (j.cat !== 'vesinh') return ''; const d = khuCua(j.staff_id).ds; return d.length ? '📍 ' + d.join(', ') : ''; };
/* số ảnh tối thiểu: việc Vệ sinh = số cụm khu phụ trách */
const minAnh = j => j.cat === 'vesinh' ? Math.max(j.min_photos, Math.min(khuCua(j.staff_id).ds.length, j.max_photos)) : j.min_photos;
const doi = j => String(j.grp || '').startsWith('cap:'), tenBan = j => (j.ban || []).map(nameOf).join(' + ');   // roadshow đi đôi
const nhanNhom = j => rieng(j) ? 'Làm chung' : doi(j) ? (tenBan(j) ? 'Đi chung với ' + tenBan(j) : 'Đi theo đôi') : 'Cả ca';
/* 🏠 Combo nhà mới: tiến độ do trang tờ rơi gửi sang, đủ nhà thì tự hoàn tất (không bấm xong tay) */
export const laNhaMoi = j => j.cat === 'nhamoi';
export const hanOf = j => laNhaMoi(j) ? dm(vnDay(j.due_at)) + ' ' + vnHM(j.due_at) : vnHM(j.due_at);
const vnDay = t => new Date(new Date(t).getTime() + 7 * 3600e3).toISOString().slice(0, 10);
const tienDo = j => (String(j.note || '').match(/^Tiến độ: (\d+\/\d+)/) || [])[1] || '';
export function jobCard(j, { who = false } = {}) {
  const st = stateOf(j);
  return `<button class="job ${st.k}" data-job="${j.id}">
    <span class="ji">${esc(j.icon || '📌')}</span>
    <span class="jt"><b>${esc(j.title)}</b><small>${who ? esc(nameOf(j.staff_id)) + ' · ' : ''}${j.grp ? '👥 ' + esc(nhanNhom(j)) + ' · ' : ''}${laNhaMoi(j) ? '🏠 ' + tienDo(j) + ' nhà' : j.proof === 'photo' ? '📷 Ảnh' : '☑️ Bấm xong'} · Hạn ${hanOf(j)}</small>${khuDong(j) ? `<small style="display:block;color:#0B4EA2;font-weight:700;margin-top:2px">${esc(khuDong(j))}</small>` : ''}</span>
    <span class="chip ${st.c}">${esc(st.t)}</span></button>`;
}

/* ---------- bài share: lấy từ máy chủ app (bài đã qua AI / QL duyệt); lỗi thì đọc thẳng web Điểm danh ---------- */
let BAI = null;
async function baiShare(el, fb) {
  if (!el) return;
  const nut = b => `<div class="bs-b"><a class="btn sm fb" href="${esc(b.u)}" target="_blank" rel="noopener">Mở Facebook ↗</a><button class="btn sm ghost" data-copy="${esc(b.u)}">📋 Chép link</button></div>`;
  try {
    const { dangShare, baiImg } = await import('./pages/bai.js');
    const ps = dangShare(await api.baiList()); if (!ps.length) throw 0;
    el.innerHTML = `<div class="ddh">📣 ${ps.length} bài cần share <small>· mỗi bài 10 lần</small></div>` +
      ps.map(b => `<div class="bs-nv">${baiImg(b)}<div class="bs-x"><b>${b.src === 'ghim' ? '<span class="bs-pin">GHIM</span>' : ''}${esc(b.t)}</b>${b.tt ? `<div class="bs-tt">${esc(b.tt)}</div>` : ''}</div>${nut(b)}</div>`).join('');
  } catch (e0) {
    try {
      if (!BAI || Date.now() - BAI.t > 5 * 60e3) { const r = await fetch(DD_URL + '?api=posts'); const o = await r.json(); if (!o.posts) throw 0; BAI = { t: Date.now(), o }; }
      const ps = BAI.o.posts.slice(0, 6); if (!ps.length) throw 0;
      el.innerHTML = `<div class="ddh">📣 ${ps.length} bài mới nhất cần share</div>` +
        ps.map((p, i) => `<a class="ddl" href="${esc(p.u)}" target="_blank" rel="noopener"><b>${i + 1}</b><span>${esc(p.t)}</span><i>↗</i></a>`).join('');
    } catch (e) { el.innerHTML = fb ? `<a class="btn ghost wide" href="${esc(fb)}" target="_blank" rel="noopener">🔗 Mở fanpage ↗</a>` : ''; }
  }
  el.onclick = e => { const c = e.target.closest('[data-copy]'); if (!c) return; navigator.clipboard?.writeText(c.dataset.copy).then(() => toast('Đã chép link', 'ok'), () => toast('Không chép được, bấm Mở Facebook', 'err')); };
}

/* ---------- 📋 phiếu nộp chung: các việc chung ca cùng nhóm nằm trên 1 màn, mỗi việc vẫn nộp + tính hạn + AI soát riêng ---------- */
const rieng = j => String(j.grp || '').startsWith('rieng:');   // việc cố định có chỉ định người
export const chungCa = L => L.filter(j => j.grp && j.status === 'todo' && j.proof === 'photo' && j.min_photos > 0 && isPending(j));
export const nhomPhieu = L => { const g = {}; chungCa(L).forEach(j => (g[j.nhom || 'Việc chung ca'] ||= []).push(j)); return Object.fromEntries(Object.entries(g).filter(([, x]) => x.length > 1)); };
export async function openPhieu(nhom, day, after) {
  if (DANGMO) return; DANGMO = true;
  try {
    const all = await api.jobs(day), L = nhomPhieu(all.filter(j => j.staff_id === S.me.id))[nhom];
    if (!L) { toast('Các việc này vừa có người nộp rồi', 'ok'); return after && after(); }
    const F = new Map(L.map(j => [j.id, []])), xong = new Set(); let gui = false, daNop = 0;
    const o = j => { const st = stateOf(j); return `<section class="ph-o" data-o="${j.id}"><div class="ph-h"><span class="ji">${esc(j.icon || '📌')}</span><div><b>${esc(j.title)}</b><small>Hạn ${vnHM(j.due_at)}</small></div><span class="chip ${st.c}">${esc(st.t)}</span></div>
      ${j.ql_yc ? `<div class="note yc">✍️ <b>Quản lý nhận xét:</b> ${esc(j.ql_yc)}</div>` : ''}${j.note ? `<div class="mut sm">${esc(j.note)}</div>` : ''}<div class="ph-y"></div>
      <div class="ph-a"><div class="thumbs"></div><label class="ph-p">📷 <span>Thêm ảnh</span><input type="file" accept="image/*" multiple hidden></label></div><div class="ph-e low-t sm"></div></section>`; };
    const sh = sheet(`<p class="mut sm">Chụp ảnh vào từng ô rồi bấm nộp 1 lần. Ô chưa có ảnh thì để lại, bạn khác trong ca nộp sau vẫn được.</p>${L.map(o).join('')}<div class="sticky-act"><button class="btn wide" id="phn" disabled>Chưa có ảnh</button></div>`,
      { title: `📋 ${esc(nhom)} · ${L.length} việc`, onClose: () => { if (daNop) after && after(); } });
    const nut = sh.el.querySelector('#phn'), oo = id => sh.el.querySelector(`[data-o="${id}"]`), san = () => L.filter(j => !xong.has(j.id) && F.get(j.id).length >= j.min_photos);
    const ve = j => { const x = oo(j.id), f = F.get(j.id); x.querySelector('.thumbs').innerHTML = f.map((y, i) => `<span class="th"><img src="${URL.createObjectURL(y)}" alt=""><b data-rm="${i}">✕</b></span>`).join('');
      x.classList.toggle('co', f.length > 0); x.querySelector('.ph-p span').textContent = f.length ? 'Thêm' : 'Thêm ảnh'; dem(); };
    const dem = () => { const n = san().length; nut.disabled = gui || !n; nut.textContent = n ? `Nộp ${n} việc` : 'Chưa có ảnh'; };
    L.forEach(j => ycCu(j, oo(j.id).querySelector('.ph-y')));
    sh.el.addEventListener('change', e => { const x = e.target.closest('[data-o]'); if (!x || gui || e.target.type !== 'file') return; const j = L.find(y => y.id == x.dataset.o), f = F.get(j.id);
      if (f.length + e.target.files.length > j.max_photos) toast('Tối đa ' + j.max_photos + ' ảnh mỗi việc'); for (const y of e.target.files) if (f.length < j.max_photos) f.push(y); e.target.value = ''; ve(j); });
    sh.el.addEventListener('click', e => { const r = e.target.closest('[data-rm]'); if (!r || gui) return; const j = L.find(y => y.id == r.closest('[data-o]').dataset.o); F.get(j.id).splice(+r.dataset.rm, 1); ve(j); });
    nut.onclick = async () => { if (gui) return; const N = san(); gui = true; nut.disabled = true; let loi = 0;
      for (const [i, j] of N.entries()) { const x = oo(j.id); x.querySelector('.ph-e').textContent = ''; nut.textContent = `Đang nộp ${i + 1}/${N.length}…`;
        try { const r = await api.submit(j, F.get(j.id), ''); xong.add(j.id); daNop++; x.classList.add('xong'); x.querySelector('.chip').className = 'chip ' + (r?.late ? 'mid' : 'ok'); x.querySelector('.chip').textContent = r?.late ? 'Đã nộp (trễ)' : 'Đã nộp ✓'; }
        catch (err) { loi++; x.querySelector('.ph-e').textContent = '✖ ' + errMsg(err); } }
      gui = false; dem();
      if (loi) return toast(`Còn ${loi} việc chưa nộp được, ảnh vẫn giữ. Bấm nộp lại`, 'err');
      if (![...F].some(([id, f]) => f.length && !xong.has(id))) sh.clean();
      toast(`Đã nộp ${N.length} việc ✓`, 'ok'); sh.close(); };
  } catch (e) { toast(errMsg(e), 'err'); } finally { DANGMO = false; }
}
/* ⚠️ tên việc giao tay gần giống việc cố định đang chạy (so chữ, bỏ dấu) */
const tu = s => new Set(String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1 && !/^(ca|sang|chieu|cuoi|ngay|dau|khung|viec|va|lam|\d+h?\d*)$/.test(w)));
export function trungMau(title, tpls) { const a = tu(title); if (!a.size) return [];
  return (tpls || []).filter(t => { if (!t.active) return false; const b = tu(t.title); if (!b.size) return false; const n = [...a].filter(w => b.has(w)).length; return n >= Math.min(2, a.size, b.size) && n / Math.min(a.size, b.size) >= .7; }); }

/* ---------- hộp nộp việc ---------- */
const hm60 = () => vnHM(new Date(Date.now() + 3600e3).toISOString());
export async function openSubmit(j, after) { if (DANGMO) return; DANGMO = true; try { return await moViec(j, after); } finally { DANGMO = false; } }   // chạm đúp chỉ mở 1 hộp
async function moViec(j, after) {
  const st = stateOf(j), mine = j.staff_id === S.me.id, ql = isQL();
  let mates = [];
  if (j.grp) try { mates = (await api.jobs(j.day)).filter(x => x.grp === j.grp).map(x => nameOf(x.staff_id)); } catch (e) { }
  const photos = (j.photos || []).map(p => p.v ? `<a class="th-clip" href="${esc(p.u)}" target="_blank" rel="noopener">🎬 Clip</a>` : `<img src="${esc(p.u)}" data-z="${esc(p.u)}" alt="ảnh">`).join('');
  const head = `<div class="jh"><span class="ji big">${esc(j.icon || '📌')}</span><div><b>${esc(j.title)}</b>
    <div class="mut">${esc(nameOf(j.staff_id))} · Mở ${vnHM(j.open_at)} · Hạn ${when(j.due_at)}</div></div><span class="chip ${st.c}">${esc(st.t)}</span></div>
    ${j.grp ? `<div class="note grp">👥 <b>${doi(j) ? 'Đi chung đôi' : rieng(j) ? 'Việc chung' : 'Việc chung của ca'}</b>${mates.length ? ': ' + mates.map(esc).join(', ') : ''}. Chỉ cần 1 người ${j.proof === 'photo' ? 'nộp ảnh' : 'bấm xong'} là xong cho ${doi(j) ? 'cả đôi' : rieng(j) ? 'mọi người được giao' : 'cả ca'}.</div>` : ''}
    ${j.note ? `<div class="note">${esc(j.note).replace(/\n/g, '<br>')}</div>` : ''}
    ${j.cat === 'vesinh' ? khuHtml(j.staff_id, mine) : ''}
    ${j.ql_yc ? `<div class="note yc">✍️ <b>Quản lý nhận xét${j.ql_yc_at ? ' ' + vnHM(j.ql_yc_at) : ''}:</b> ${esc(j.ql_yc).replace(/\n/g, '<br>')}${j.status !== 'done' ? '<br><small>Sửa đúng theo nhận xét rồi nộp lại.</small>' : ''}</div>` : ''}
    ${j.status !== 'done' && j.status !== 'off' ? '<div id="ycc"></div>' : ''}
    ${j.ai_check && j.status !== 'done' ? `<div class="mut sm">🤖 AI sẽ xem ảnh có đúng việc không. Chụp rõ nội dung công việc.</div>` : ''}
    ${j.cat === 'share' ? `<div class="ddp" id="ddp"><div class="mut sm">⏳ Đang lấy 5 bài mới nhất…</div></div>` : laNhaMoi(j) ? `<a class="btn wide" href="${esc(j.link)}" target="_blank" rel="noopener">🏠 Mở trang tờ rơi để thêm nhà ↗</a>${j.status === 'todo' ? '<p class="mut sm c">Nhập đủ nhà, đủ thông tin thì việc tự hoàn tất.</p>' : ''}` : j.link ? `<a class="btn ghost wide" href="${esc(j.link)}" target="_blank" rel="noopener">🔗 Mở link ${j.cat === 'toroi' ? 'bản đồ tuyến' : ''} ↗</a>` : ''}`;
  let body = head;
  if (j.status === 'done') {
    const ai = j.ai_status === 'bad' ? `<div class="ai bad">🤖 AI thấy bất thường — ${esc(j.ai_note || '')}</div>` : j.ai_status === 'ok' ? `<div class="ai ok">🤖 AI: báo cáo đúng việc ✓</div>` : j.ai_status === 'ok_ql' ? `<div class="ai ok">✅ Quản lý xác nhận ảnh đúng</div>` : j.status === 'done' && !j.ai_status && !laNhaMoi(j) ? `<div class="ai">🤖 AI đang soát báo cáo…</div>` : '';
    body += `<div class="done-box"><div class="ok-t">✅ ${j.done_by && j.done_by !== j.staff_id ? esc(nameOf(j.done_by)) + ' đã nộp' : 'Đã nộp'} lúc ${when(j.done_at)}${j.late ? ' · <b class="low-t">trễ</b>' : ''}</div>${ai}
      ${photos ? `<div class="thumbs">${photos}</div>` : ''}${j.done_note ? `<div class="mut">📝 ${esc(j.done_note)}</div>` : ''}</div>`;
    const toi = mine || j.done_by === S.me.id;
    if (toi && !ql && j.late) body += j.xin_mien ? `<div class="note">🙏 Đã xin bỏ trễ: "${esc(j.xin_mien)}" · ${j.xin_kq === 'ok' ? '<b class="ok-t">QL đã đồng ý</b>' : j.xin_kq === 'no' ? '<b class="low-t">QL không đồng ý</b>' : 'chờ quản lý duyệt'}</div>`
      : `<div class="xin"><textarea id="xly" rows="2" placeholder="Lý do nộp trễ (vd: kẹt khách, hàng về muộn…)"></textarea><button class="btn ghost wide" id="xin">🙏 Xin bỏ trễ</button></div>`;
    // 🔁 NV tự báo cáo lại: khi AI / QL báo bất thường, hoặc trong 60 phút sau khi nộp (nộp nhầm)
    const canBL = toi && !ql && !laNhaMoi(j) && (j.ai_status === 'bad' || j.ai_status === 'ql_sai' || (j.done_at && Date.now() - new Date(j.done_at).getTime() < 3600e3));
    if (canBL) body += `<div class="bl"><button class="btn wide bl-b" id="bl">🔁 Báo cáo lại · hạn 60 phút</button>
      <small>${j.ai_status === 'bad' || j.ai_status === 'ql_sai' ? 'Sửa đúng chỗ bị báo rồi nộp lại.' : 'Nộp nhầm ảnh / ghi chú? Bấm để nộp lại.'} Việc mở lại ngay, hạn nộp ${hm60()}. Quá hạn chưa nộp sẽ tính trễ.</small></div>`;
    else if (mine && !ql && !laNhaMoi(j)) body += `<p class="mut c">Đã quá 60 phút sau khi nộp. Cần nộp lại thì báo quản lý mở lại.</p>`;
  } else if (j.status === 'off') {
    body += `<div class="note">Việc này đã được miễn (${esc(j.off_reason || '')}).</div>`;
  } else if (st.k === 'wait' && !ql) {
    body += `<div class="note">🔒 Chưa tới giờ nộp. Mở lúc ${vnHM(j.open_at)}.</div>`;
  } else if ((mine || ql) && !laNhaMoi(j)) {
    if (j.proof === 'photo') body += `<label class="pick">📷 Chụp hoặc chọn ${j.cat === 'roadshow' ? 'ảnh / clip ngắn' : 'ảnh'} <small>Từ ${minAnh(j)} đến ${j.max_photos} ${j.cat === 'roadshow' ? 'ảnh hoặc clip ≤ 5 giây' : 'ảnh'}${j.cat === 'vesinh' && minAnh(j) > 1 ? ' · mỗi khu ít nhất 1 ảnh' : ''}</small>
        <input type="file" accept="image/*${j.cat === 'roadshow' ? ',video/*' : ''}" multiple hidden></label><div class="thumbs" id="pv"></div>`;
    body += `<textarea id="jn" rows="2" placeholder="Ghi chú (không bắt buộc)"></textarea>
      <button class="btn wide" id="go" ${j.proof === 'photo' ? 'disabled' : ''}>${j.proof === 'photo' ? 'Nộp ảnh' : '✅ Đã làm xong'}${!mine ? ' (nộp hộ)' : ''}</button>`;
  }
  const sh = sheet(body, { title: 'Việc' }); khuMo(sh.el);
  if (j.cat === 'share') baiShare(sh.el.querySelector('#ddp'), j.link);
  ycCu(j, sh.el.querySelector('#ycc'));
  sh.el.addEventListener('click', e => { const z = e.target.closest('[data-z]'); if (z) zoom(z.dataset.z); });
  const bl = sh.el.querySelector('#bl'); bl && bl.addEventListener('click', async () => { bl.disabled = true; bl.textContent = 'Đang mở lại…';
    try { const r = await api.baoLai(j.id); toast('Đã mở lại · nộp lại trước ' + vnHM(r?.due_at || new Date(Date.now() + 3600e3).toISOString()), 'ok'); sh.close(); after && after(); }
    catch (err) { toast(errMsg(err), 'err'); bl.disabled = false; bl.textContent = '🔁 Báo cáo lại · hạn 60 phút'; } });
  const xb = sh.el.querySelector('#xin'); xb && xb.addEventListener('click', async () => { const ly = sh.el.querySelector('#xly').value.trim(); if (!ly) return toast('Nhập lý do trước');
    xb.disabled = true; try { await api.xinMien(j.id, ly); toast('Đã gửi quản lý duyệt', 'ok'); sh.close(); after && after(); } catch (err) { toast(errMsg(err), 'err'); xb.disabled = false; } });
  let gui = false; const files = []; const inp = sh.el.querySelector('input[type=file]'), go = sh.el.querySelector('#go');
  const draw = () => { const pv = sh.el.querySelector('#pv'); if (!pv || gui) return;
    pv.innerHTML = files.map((f, i) => `<span class="th">${/^video/.test(f.type) ? `<video src="${URL.createObjectURL(f)}" muted playsinline></video><i class="th-v">▶</i>` : `<img src="${URL.createObjectURL(f)}" alt="">`}<b data-rm="${i}">✕</b></span>`).join('');
    const thieu = minAnh(j) - files.length; go.disabled = thieu > 0; go.textContent = !files.length ? 'Nộp ảnh' : thieu > 0 ? `Còn thiếu ${thieu} ảnh` : `Nộp ${files.length} ảnh`; };
  inp && inp.addEventListener('change', async () => { const du = files.length + inp.files.length > j.max_photos;
    for (const f of [...inp.files]) { if (files.length >= j.max_photos) break;
      if (/^video/.test(f.type)) { const g = await clipGiay(f); if (g > 6.5) { toast(`Clip dài ${Math.round(g)} giây – chỉ nhận clip ≤ 5 giây`, 'err'); continue; } if (f.size > 20e6) { toast('Clip quá nặng (trên 20MB) – quay lại độ phân giải thấp hơn', 'err'); continue; } }
      files.push(f); }
    if (du) toast('Tối đa ' + j.max_photos + ' ảnh / clip'); inp.value = ''; draw(); });
  sh.el.addEventListener('click', e => { const r = e.target.closest('[data-rm]'); if (r && !gui) { files.splice(+r.dataset.rm, 1); draw(); } });
  go && go.addEventListener('click', async () => {
    if (gui) return; gui = true; go.disabled = true; go.textContent = 'Đang gửi…';
    try { const r = await api.submit(j, files, sh.el.querySelector('#jn').value.trim(), (a, b) => { go.textContent = `Đang lưu ảnh ${a}/${b}…`; });
      toast(r?.late ? 'Đã nộp (trễ hạn)' : 'Đã nộp ✓', r?.late ? 'warn' : 'ok'); sh.close(); after && after(); }
    catch (e) { gui = false; toast(errMsg(e), 'err'); go.disabled = false; go.textContent = 'Thử lại'; }
  });
  if (ql) manageButtons(j, sh, after);
}

/* ---------- nút quản lý (QL) ---------- */
function manageButtons(j, sh, after) {
  const box = document.createElement('div'); box.className = 'mg';
  box.innerHTML = `<div class="sec-t">Quản lý</div>${j.status === 'done' ? '<button class="btn yc-b wide" data-a="yc">✍️ Yêu cầu · nhận xét chỗ sai</button>' : ''}<div class="row3">
    ${j.ai_status === 'bad' || j.ai_status === 'ql_sai' ? '<button class="btn" data-a="aiok">✅ Báo cáo đúng (AI học)</button>' : ''}
    ${j.status !== 'off' ? '<button class="btn ghost" data-a="off">🚫 Huỷ / Miễn</button>' : '<button class="btn ghost" data-a="reopen">↩️ Bỏ miễn</button>'}
    ${j.status === 'done' ? `<button class="btn ghost" data-a="reopen">${j.ai_status === 'bad' ? '↩️ Bắt nộp lại' : '↩️ Mở lại'}</button>` : laNhaMoi(j) ? '' : '<button class="btn ghost" data-a="due">⏰ Đổi hạn</button>'}
    <button class="btn ghost danger" data-a="del">🗑️ Xoá</button></div>`;
  sh.el.appendChild(box);
  box.addEventListener('click', async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    try {
      if (a === 'yc') { yeuCauBox(j, box, sh, after); return; }
      if (a === 'aiok') { await api.updateJob(j.id, { ai_status: 'ok_ql' }, j.grp); toast('Đã ghi nhận: AI sẽ không báo lỗi "' + (j.ai_note || '').slice(0, 40) + '" ở việc này nữa', 'ok'); }
      if (a === 'off') { if (box.querySelector('.huy')) return; const row = document.createElement('div'); row.className = 'huy';
        row.innerHTML = `<div class="sec-t">Huỷ việc "${esc(j.title)}"</div><button class="btn ghost wide" data-h="1">Chỉ hôm nay (${dm(j.day)})</button>
          ${j.template_id ? '<button class="btn ghost danger wide" data-h="tpl">Từ hôm nay về sau · tắt việc cố định này</button>'
            : `<button class="btn ghost danger wide" data-h="nv">Từ hôm nay về sau · chỉ ${esc(nameOf(j.staff_id))}</button><button class="btn ghost danger wide" data-h="all">Từ hôm nay về sau · tất cả NV có việc này</button>`}`;
        box.appendChild(row); row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        row.onclick = async ev => { const h = ev.target.closest('[data-h]')?.dataset.h; if (!h) return; if (h !== '1' && !await confirmBox('Huỷ việc này từ hôm nay về sau?' + (h === 'tpl' ? ' Việc cố định sẽ tắt cho mọi người.' : ''), 'Huỷ việc')) return; ev.target.disabled = true;
          try { if (h === '1') { await api.updateJob(j.id, { status: 'off', off_reason: 'QL huỷ hôm nay' }, j.grp); toast('Đã huỷ việc hôm nay', 'ok'); }
            else { const n = await api.huyTuNay(j, h === 'all', 'QL huỷ từ ' + dm(j.day)); toast(`Đã huỷ ${n} việc từ ${dm(j.day)} về sau` + (h === 'tpl' ? ' · đã tắt việc cố định' : ''), 'ok'); }
            sh.close(); after && after(); } catch (err) { toast(errMsg(err), 'err'); ev.target.disabled = false; } };
        return; }
      if (a === 'reopen' && j.status === 'done' && !await confirmBox(`Mở lại "${esc(j.title)}"? Ảnh đã nộp sẽ gỡ khỏi việc này.`, 'Mở lại')) return;
      if (a === 'reopen') await api.updateJob(j.id, { status: 'todo', off_reason: null, done_at: null, done_by: null, late: false, photos: [], remind_at: null, overdue_at: null, ai_status: null, ai_note: null, ai_tries: 0, ai_pushed_at: null }, j.grp);
      if (a === 'due') { const cu = box.querySelector('.dh'); if (cu) return cu.scrollIntoView({ block: 'center' }); const row = document.createElement('div'); row.className = 'row2 dh'; row.innerHTML = `<input type="time" value="${vnHM(j.due_at)}"><button class="btn">Lưu hạn mới</button>`;
        box.appendChild(row); row.scrollIntoView({ block: 'center', behavior: 'smooth' }); row.querySelector('button').onclick = async () => { const v = row.querySelector('input').value; if (!v) return;
          try { await api.updateJob(j.id, { due_at: new Date(j.day + 'T' + v + ':00+07:00').toISOString(), remind_at: null, overdue_at: null }, j.grp); toast('Đã đổi hạn', 'ok'); sh.close(); after && after(); } catch (err) { toast(errMsg(err), 'err'); } };
        return; }
      if (a === 'del') { if (!await confirmBox(`Xoá việc "${esc(j.title)}" của ${esc(nameOf(j.staff_id))}?`, 'Xoá')) return; await api.deleteJob(j.id); }
      toast('Đã cập nhật', 'ok'); sh.close(); after && after();
    } catch (err) { toast(errMsg(err), 'err'); }
  });
}
/* lưu ý QL từng nhận xét ở việc này (các lần trước) → NV xem trước khi nộp */
async function ycCu(j, el) {
  if (!el) return;
  try { const L = (await api.ycCu(j.template_id, j.cat)).filter(n => n && n !== j.ql_yc); if (!L.length) return;
    el.innerHTML = `<div class="note yc old">📌 <b>Lưu ý từ quản lý (lần trước):</b><ul>${L.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>`; } catch (e) { }
}

/* QL: nhận xét báo cáo sai → gửi thẳng NV liên quan, AI ghi nhớ để soát lần sau */
function yeuCauBox(j, box, sh, after) {
  if (box.querySelector('.yc-f')) return box.querySelector('.yc-f textarea').focus();
  const f = document.createElement('div'); f.className = 'yc-f';
  f.innerHTML = `<textarea rows="3" placeholder="Chỗ nào sai, cần làm thế nào cho đúng… (vd: chưa lau sàn góc trái, ảnh phải thấy toàn quầy)"></textarea>
    <label class="yc-c"><input type="checkbox" checked> Bắt nộp lại (hạn thêm 1 giờ)</label>
    <button class="btn wide">📨 Gửi nhân viên</button>
    <p class="mut sm">Nhận xét gửi thẳng tới ${j.grp ? (rieng(j) || doi(j) ? 'các bạn làm chung' : 'các bạn trong ca') : esc(nameOf(j.done_by || j.staff_id))}. AI ghi nhớ để soát kỹ lỗi này ở việc này từ lần sau.</p>`;
  box.querySelector('.yc-b').after(f); const ta = f.querySelector('textarea'); ta.focus();
  const bt = f.querySelector('button');
  bt.onclick = async () => { const t = ta.value.trim(); if (!t) return toast('Nhập nhận xét trước'); const lai = f.querySelector('input').checked;
    bt.disabled = true; bt.textContent = 'Đang gửi…';
    try { const r = await api.yeuCau(j.id, t, lai);
      let dst = [r?.who || j.done_by || j.staff_id];
      if (j.grp) try { dst = [...new Set([...dst, ...(await api.jobs(j.day)).filter(x => x.grp === j.grp).map(x => x.staff_id)])]; } catch (e) { }
      const due = lai ? vnHM(new Date(Math.max(Date.now() + 3600e3, new Date(j.due_at).getTime())).toISOString()) : '';
      await api.nhan(dst, (lai ? '↩️ Nộp lại: ' : '✍️ Nhận xét: ') + j.title, t + (lai ? ` · Nộp lại trước ${due}` : ''), './#home').catch(() => {});
      toast(lai ? 'Đã gửi nhận xét · yêu cầu nộp lại' : 'Đã gửi nhận xét · AI đã ghi nhớ', 'ok'); sh.close(); after && after(); }
    catch (e) { toast(errMsg(e), 'err'); bt.disabled = false; bt.textContent = '📨 Gửi nhân viên'; } };
}
export { compress };

/* 🎬 30/12: độ dài clip (giây) – roadshow nhận clip ngắn ≤ 5 giây */
function clipGiay(f) { return new Promise(ok => { const v = document.createElement('video'), u = URL.createObjectURL(f); v.preload = 'metadata';
  v.onloadedmetadata = () => { URL.revokeObjectURL(u); ok(isFinite(v.duration) ? v.duration : 0); }; v.onerror = () => { URL.revokeObjectURL(u); ok(0); }; v.src = u; setTimeout(() => ok(0), 5000); }); }
