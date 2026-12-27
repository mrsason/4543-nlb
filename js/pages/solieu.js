/* 📊 Số liệu: 4 mục
   1. Sức khỏe siêu thị — 3 bảng LKNV (doanh thu lũy kế, xếp hạng nhân viên, thi đua siêu thị) đúng mẫu 3
   2. Nhân viên — 7 thẻ sức khỏe nhân viên (ảnh LKNV cá nhân)
   3. Gửi số realtime — ảnh realtime mới nhất; quản lý up hình dữ liệu cho AI đọc, tự kiểm rồi lưu (+ ghi sang Google Sheet)
   4. Cam kết số — kỳ cam kết doanh thu: NV tự cam kết, tool cộng DT từng ngày */
import { api, QT } from '../api.js';
import { S, isQL, loadAll, staffById, shiftOf } from '../state.js';
import { E, R } from '../engine.js';
import { esc, seg, card, empty, toast, errMsg, vnDate, dm, sheet } from '../ui.js';
import { prompt, parseJ, toB64, kiemAnh, doanLoai, buildDraft } from '../so-nhap.js';
import { board as cmBoard } from './commit.js';
// realtime / BCCN: NV hôm đó OFF theo lịch ca → ghi "OFF" thay vì 0% đỏ
const cd = (r, k) => { const x = E.calcDay(r, k);
  for (const n of x.nv || []) { try { const st = staffById(String(n.ma)), sh = st && shiftOf(st, r.ngay); if (sh && sh.off) n.off = true; } catch (e) { } }
  return x; };

let TAB = null, LKD = null, RTK = null;
const U = { files: [], busy: false, kind: null, draft: null, items: null };   // phiên up hình của quản lý
const TABS = [['st', 'Sức khỏe siêu thị'], ['nv', 'Nhân viên'], ['rt', 'Nhập số · Realtime'], ['cm', 'Cam kết số']];
const KIND = { lk: 'Lũy kế sáng', rt: 'Realtime', bccn: 'Cuối ngày' };

function css() { if (document.getElementById('ppcss')) return; const s = document.createElement('style'); s.id = 'ppcss'; s.textContent = R.CSS + '.pp .top{position:static;z-index:auto;background:none;color:inherit}.pp .kps{margin:0}.pp .bar{position:static}'; document.head.appendChild(s); }
/* ---- báo cáo = ẢNH cố định (dựng bằng html2canvas ở đúng bề rộng gốc): không tràn chữ trên mọi máy, gửi LINE được ---- */
const wOf = html => +(String(html).match(/width:\s*(\d+)px/) || [])[1] || 1000;
let HT = [], GEN = 0;                      // báo cáo của lần vẽ hiện tại
const IMG = new Map();                     // ảnh đã dựng: mã nội dung → {url, blob}
const hk = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return t.length + '.' + h; };
const tenFile = n => String(n).normalize('NFC').replace(/[\\/:*?"<>|#&'·]/g, ' ').replace(/\s+/g, ' ').trim() || 'Bao cao';
const pp = (html, label, name) => {
  const i = HT.push({ html, name: name || 'Báo cáo' }) - 1;
  return `<div class="ppw ppi" data-pp="${i}" title="Bấm để xem to"><div class="ppload">⏳ Đang dựng ảnh báo cáo…</div></div>
    <div class="ppact"><span class="mut sm">🔍 ${label || 'Bấm ảnh để xem to'}</span><button class="btn sm" data-share="${i}">📤 Gửi ảnh</button></div>`;
};
let H2C = null;
function h2c() {
  if (window.html2canvas) return Promise.resolve(window.html2canvas);
  return H2C || (H2C = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    s.onload = () => ok(window.html2canvas); s.onerror = () => { H2C = null; s.remove(); no(new Error('Không tải được bộ dựng ảnh, kiểm tra mạng rồi mở lại')); }; document.head.appendChild(s); }));
}
// dựng 1 báo cáo thành canvas ở đúng bề rộng gốc (giới hạn ~14 triệu điểm ảnh cho iPhone)
async function veCanvas(html, maxScale = 2) {
  const f = await h2c(), w = wOf(html), box = document.createElement('div');
  box.style.cssText = `position:absolute;left:-${w + 400}px;top:0;width:${w}px;pointer-events:none`;
  box.innerHTML = html; document.body.appendChild(box);
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const el = box.firstElementChild, h = Math.ceil(el.getBoundingClientRect().height) || 1000;
    const scale = Math.max(1, Math.min(maxScale, Math.sqrt(14e6 / (w * h))));
    return await f(el, { scale, backgroundColor: '#eaeff5', useCORS: true, logging: false, windowWidth: w + 40, width: w, height: h, scrollX: 0, scrollY: 0 });
  } finally { box.remove(); }
}
const blobOf = (cv, t, q) => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('Máy không tạo được ảnh')), t, q));
async function anh(html) {
  const k = hk(html); if (IMG.has(k)) return IMG.get(k);
  const p = (async () => { const cv = await veCanvas(html); const blob = await blobOf(cv, 'image/png'); return { url: URL.createObjectURL(blob), blob }; })();
  IMG.set(k, p); p.then(o => DONE.set(k, o), () => IMG.delete(k)); return p;
}
const DONE = new Map();                    // ảnh đã dựng xong (chia sẻ ngay, giữ thao tác bấm của iPhone)
async function hydrate(v) {
  const g = GEN;
  for (const el of v.querySelectorAll('.ppi')) {
    const it = HT[+el.dataset.pp]; if (!it) continue;
    try { const o = await anh(it.html); if (g !== GEN) return; el.innerHTML = `<img src="${o.url}" alt="${esc(it.name)}">`; }
    catch (e) { if (g !== GEN) return; el.innerHTML = `<div class="ppload err">${esc(errMsg(e))}</div>`; }
  }
}
// gửi 1 hoặc nhiều ảnh qua bảng chia sẻ (LINE); ảnh phải dựng xong trước để iPhone không chặn
async function chiaSe(list) {
  const its = (Array.isArray(list) ? list : [list]).map(i => HT[i]).filter(Boolean); if (!its.length) return;
  const os = its.map(it => DONE.get(hk(it.html)));
  if (os.some(o => !o)) { its.forEach(it => anh(it.html).catch(() => 0)); return toast('Ảnh đang dựng, chờ vài giây rồi bấm lại'); }
  const files = os.map((o, j) => new File([o.blob], tenFile(its[j].name) + '.png', { type: 'image/png' }));
  try {
    if (navigator.canShare && navigator.canShare({ files })) return await navigator.share({ files });
    files.forEach((f, j) => setTimeout(() => { const a = document.createElement('a'); a.href = os[j].url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); }, j * 400));
    toast(`Đã tải ${files.length} ảnh về máy, mở LINE để gửi`, 'ok');
  } catch (e) { if (!e || e.name !== 'AbortError') toast(e && e.name === 'NotAllowedError' ? 'Bấm lại nút gửi một lần nữa' : errMsg(e), 'err'); }
}
function viewer(i) {
  const it = HT[i]; if (!it) return;
  const w = document.createElement('div'); w.className = 'ppv';
  w.innerHTML = `<div class="ppvb"><button data-z="fit">Vừa màn hình</button><button data-z="big">Phóng to</button><button data-z="share">📤 Gửi</button><button class="x" aria-label="Đóng">✕</button></div><div class="ppvs"><div class="ppload">⏳ Đang dựng ảnh…</div></div>`;
  const sc = w.querySelector('.ppvs');
  anh(it.html).then(o => { sc.innerHTML = `<img src="${o.url}" alt="" style="width:100%;max-width:none;display:block">`; }).catch(e => { sc.innerHTML = `<div class="ppload err">${esc(errMsg(e))}</div>`; });
  document.body.appendChild(w); document.body.classList.add('noscroll');
  w.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('x')) { w.remove(); document.body.classList.remove('noscroll'); return; }
    if (b.dataset.z === 'share') return chiaSe(i);
    const im = sc.querySelector('img'); if (im) im.style.width = b.dataset.z === 'big' ? '250%' : '100%'; };
}

/* ---- đẩy ảnh lên bot LINE (Dữ Liệu 4543): gõ lk / sknv / realtime / bccn trong nhóm LINE là ra ảnh mới ---- */
async function jpg(html, maxScale, wPrev) {
  const cv = await veCanvas(html, maxScale);
  const nho = document.createElement('canvas'), k = Math.min(1, wPrev / cv.width);
  nho.width = Math.round(cv.width * k); nho.height = Math.round(cv.height * k); nho.getContext('2d').drawImage(cv, 0, 0, nho.width, nho.height);
  const b = c => c.toDataURL('image/jpeg', .86).split(',')[1];
  return [b(cv), b(nho)];
}
async function guiBot(key) {
  const [kind, ngay, hm] = key.split('|'), kv = S.kv[key]; if (!kv) throw new Error('Không có số ' + key);
  const d = ngay.slice(8, 10) + '-' + ngay.slice(5, 7) + '-' + ngay.slice(0, 4);
  let a, nv = [], name, text;
  if (kind === 'lk') {
    const c = E.calcLK(kv); a = await jpg(R.lk(c), 1.6, 720);
    for (const x of [...c.nv].sort((p, q) => p.hDT - q.hDT)) if (!x.thieu) nv.push([...await jpg(R.nv(c, x), 1.6, 540), x.ten]);   // [ảnh to, ảnh nhỏ, tên] – bot LINE gõ #tên trả đúng ảnh
    name = 'LKNV ' + d; text = `📊 LKNV · lũy kế hết ${dm(ngay)} (${c.dq}/${c.N} ngày)`;
  } else if (kind === 'rt') {
    a = await jpg(R.rt(cd(kv, 'rt')), 1.8, 720); name = 'REALTIME ' + d + ' ' + hm.slice(0, 2) + 'h' + hm.slice(2); text = `⚡ Realtime ${kv.gio || ''} ngày ${dm(ngay)}`;
  } else {
    const x = cd(kv, 'bccn'), prev = E.bccnOf(E.addDay(ngay, -1)); a = await jpg(R.bccn(x, prev, E.nhanXet(x, prev)), 1.6, 720);
    name = 'BCCN ' + d; text = `🌙 Báo cáo cuối ngày ${dm(ngay)}`;
  }
  return api.soAnh({ kind, ngay, name, text, a, nv });
}
const botMsg = g => g && g.ok ? `Bot LINE đã có ảnh mới${g.nv ? ` (+${g.nv} ảnh NV)` : ''}${g.sent === 'pushed' ? ', đã gửi nhóm' : ''}` : 'Bot LINE chưa nhận ảnh' + (g && g.error ? ': ' + g.error : '');

export async function render(v, [sub]) {
  css(); HT = []; GEN++;
  if (sub && TABS.some(t => t[0] === sub)) TAB = sub;
  if (!TAB) TAB = isQL() ? 'st' : 'nv';
  let h = seg('so', TABS, TAB).replace('class="seg', 'class="seg so4');
  h += TAB === 'cm' ? '<div id="cmb"></div>' : TAB === 'st' ? stView() : TAB === 'nv' ? nvView() : rtView();
  v.innerHTML = h;
  hydrate(v);
  if (TAB === 'cm') { try { await cmBoard(v.querySelector('#cmb')); } catch (e) { v.querySelector('#cmb').innerHTML = empty(errMsg(e)); } }
  v.onclick = e => {
    const sb = e.target.closest('[data-seg] button');
    if (sb) { const g = sb.closest('[data-seg]').dataset.seg;
      if (g === 'so') { TAB = sb.dataset.v; if (v.id !== 'qlSo') history.replaceState(null, '', '#so/' + TAB); return loadAll().catch(() => 0).then(() => render(v, [])); }
      if (g === 'rtk') { RTK = sb.dataset.v; return render(v, []); }
      if (g === 'kind' && U.items) { stopAuto(); U.kind = sb.dataset.v; U.draft = ghep(); return render(v, []); }
    }
    const sh = e.target.closest('[data-share]'); if (sh) return chiaSe(+sh.dataset.share);
    if (e.target.closest('[data-shareall]')) return chiaSe([...v.querySelectorAll('.nvc .ppi')].map(x => +x.dataset.pp));
    const w = e.target.closest('[data-pp]'); if (w) return viewer(+w.dataset.pp);
    const a = e.target.closest('[data-act]'); if (a) { if (a.dataset.act !== 'luu') stopAuto(); return act(a.dataset.act, a, v); }
  };
  v.onchange = e => {
    if (e.target.id === 'lkd') { LKD = e.target.value; return render(v, []); }
    if (e.target.id === 'upf') { const f = [...e.target.files]; if (U.files.length + f.length > 12) toast('Tối đa 12 ảnh một lần', 'err');
      U.files.push(...f.slice(0, 12 - U.files.length).map(f => ({ f, name: f.name, st: 'Chờ đọc', luc: Date.now() }))); U.draft = U.items = null; return render(v, []); }
    if (e.target.id === 'force') { U.force = e.target.checked; const b = v.querySelector('[data-act="luu"]'); if (b) b.disabled = U.draft.warn.some(w => w[0] === 'LỖI') && !U.force; }
  };
}

const botBtn = k => isQL() ? `<button class="btn ghost wide sm botb" data-act="bot" data-k="${esc(k)}">🤖 Cập nhật ảnh này cho bot LINE</button>` : '';
/* ---------- 1. Sức khỏe siêu thị ---------- */
function stView() {
  const ks = E.keys('lk'); if (!ks.length) return empty('Chưa có số lũy kế. Quản lý up hình dữ liệu ở mục Nhập số.');
  const k = ks.includes('lk|' + LKD) ? 'lk|' + LKD : ks[ks.length - 1], s = E.KV[k], c = E.calcLK(s);
  const opt = ks.slice(-31).reverse().map(x => `<option value="${x.slice(3)}" ${x === k ? 'selected' : ''}>Lũy kế hết ${dm(x.slice(3))}</option>`).join('');
  return `<div class="row-sel"><select id="lkd" aria-label="Chọn ngày lũy kế">${opt}</select><span class="mut sm">Cập nhật ${esc(s.luuLuc || s.luc || '')}</span></div>`
    + pp(R.lk(c), 'Bấm ảnh để xem to', 'LKNV ' + dm(s.den || k.slice(3)).replace('/', '-')) + botBtn(k);
}

/* ---------- 2. Nhân viên: 7 thẻ ---------- */
function nvView() {
  const s = E.lastLK(); if (!s) return empty('Chưa có số lũy kế của nhân viên.');
  const c = E.calcLK(s), me = S.me && staffById(S.me.id)?.ten;
  const list = [...c.nv].sort((a, b) => (b.ten === me) - (a.ten === me) || a.hDT - b.hDT);
  const pl = p => `<span class="pl ${R.cl70(p)}">${E.pct(p)}</span>`;
  const rk = (r, l) => `<span class="rkc ${r >= 5 ? 'bad' : ''}"><small>Hạng ${l}</small>${r}</span>`;
  return `<div class="upd">🕒 Lũy kế hết ${dm(s.den)} · ${c.dq}/${c.N} ngày · Bấm thẻ để xem to</div><button class="btn wide shareall" data-shareall>📤 Gửi cả ${list.filter(x => !x.thieu).length} ảnh sức khỏe nhân viên (LINE)</button>` + list.map(x => `<section class="card nvc${x.ten === me ? ' me' : ''}">
    <div class="nvh"><div><b>${esc(x.ten)}</b><small>Dự kiến ${E.fmt(x.dk, 0)} / ${E.fmt(c.nvT, 0)} tr · ${x.somon}/${c.rows.length} môn về đích</small></div>${pl(x.p)}</div>
    <div class="rks">${rk(x.hDT, 'DT')}${rk(x.hTD, 'Thi đua')}${rk(x.hMLN, 'MLN')}</div>
    ${x.thieu ? empty('Chưa có thẻ sức khỏe của nhân viên này.') : pp(R.nv(c, x), 'Bấm ảnh để xem to', 'LKNV ' + x.ten + ' ' + dm(s.den).replace('/', '-'))}</section>`).join('');
}

/* ---------- 3. Gửi số realtime ---------- */
function rtView() {
  let h = isQL() ? upCard() : '';
  const ks = E.keys('rt'); if (!ks.length) return h + empty('Chưa có số realtime.');
  const day = ks[ks.length - 1].split('|')[1], times = ks.filter(k => k.startsWith('rt|' + day + '|'));
  const k = times.includes(RTK) ? RTK : times[times.length - 1], r = E.KV[k], x = cd(r, 'rt');
  if (times.length > 1) h += seg('rtk', times.slice(-4).map(t => [t, t.slice(-4, -2) + 'h' + t.slice(-2)]), k);
  h += `<div class="upd">🕒 Realtime ${r.gio} ngày ${dm(r.ngay)}${r.ngay !== vnDate() ? ' (chưa có số hôm nay)' : ''}</div>` + pp(R.rt(x), 'Bấm ảnh để xem to', 'REALTIME ' + dm(r.ngay).replace('/', '-') + ' ' + String(r.gio || '').replace(':', 'h')) + botBtn(k);
  const b = E.lastOf('bccn'); if (b && b.ngay >= r.ngay) { const xb = cd(b, 'bccn'), prev = E.bccnOf(E.addDay(b.ngay, -1)); h += `<div class="upd">🌙 Chốt cuối ngày ${dm(b.ngay)}</div>` + pp(R.bccn(xb, prev, E.nhanXet(xb, prev)), 'Bấm ảnh để xem to', 'BCCN ' + dm(b.ngay).replace('/', '-')) + botBtn('bccn|' + b.ngay); }
  return h;
}

function upCard() {
  const st = f => f.err ? `<span class="t-err">✖ ${esc(f.st)}</span>` : f.items ? `<span class="t-ok">${esc(f.st)}</span>` : `<span class="mut">${esc(f.st)}</span>`;
  let b = `<p class="mut sm"><b>Sáng (lũy kế):</b> 7 thẻ sức khỏe nhân viên + bảng thi đua siêu thị (đủ các môn) + tab doanh thu ngành hàng (dòng Tổng).<br><b>Trong ngày (realtime):</b> bảng thi đua trong ngày + ngành hàng + nhân viên / ngành hàng. Chọn được nhiều ảnh cùng lúc.</p>
    <label class="pick">📷 Chọn ảnh dữ liệu <small>${U.files.length ? `Đã chọn ${U.files.length} ảnh · chọn thêm được` : 'Tối đa 12 ảnh'}</small><input id="upf" type="file" accept="image/*" multiple hidden></label>`;
  if (U.files.length) b += `<ol class="upl">${U.files.map((f, i) => `<li><span>${esc(f.name.slice(-28))}</span>${st(f)}${U.busy ? '' : `<button class="link-btn" data-act="bo" data-i="${i}" aria-label="Bỏ ảnh">✕</button>`}</li>`).join('')}</ol>
    ${(c => c ? `<div class="wbox warn"><b>⏰ Có ảnh đã chọn từ ${new Date(c).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}${new Date(c).toDateString() !== new Date().toDateString() ? ' hôm trước' : ''}</b> – có thể là ảnh cũ. Muốn đổ số mới thì bấm Xoá hết rồi chọn ảnh vừa chụp.</div>` : '')(U.files.map(f => f.luc || 0).filter(t => t && Date.now() - t > 2 * 3600e3).sort()[0])}
    <div class="row2"><button class="btn ghost" data-act="xoa" ${U.busy ? 'disabled' : ''}>Xoá hết</button><button class="btn" data-act="doc" ${U.busy || !U.files.some(f => !f.items) ? 'disabled' : ''}>${U.busy ? '🤖 AI đang đọc…' : '🤖 AI đọc số'}</button></div>`;
  if (U.draft) {
    const D = U.draft, loi = D.warn.filter(w => w[0] === 'LỖI'), cb = D.warn.filter(w => w[0] !== 'LỖI');
    b += `<div class="sep"></div><b>Loại số liệu</b>${seg('kind', Object.entries(KIND), U.kind)}`;
    { const nghi = D.warn.filter(w => w[0] === 'LỖI' || w[0] === 'CẢNH BÁO'), cho = (D.goiY || []).length;
      if (nghi.length || cho) b += `<div class="wbox duyet"><b>🛑 Có ${nghi.length + cho} điểm nghi ngờ – chưa tự lưu, anh chọn:</b>
        <div class="row2"><button class="btn" data-act="luu" ${loi.length && !U.force ? 'disabled' : ''}>✅ Đã kiểm – Duyệt lưu</button><button class="btn ghost" data-act="docl">🔁 Đọc lại tất cả ảnh</button></div>
        <small class="mut">${loi.length ? 'Có lỗi: tick ô "Em đã kiểm tay" ở dưới mới duyệt lưu được. ' : ''}Xem chi tiết từng điểm ngay bên dưới.</small></div>`; }
    b += loi.length ? `<div class="wbox err"><b>✖ ${loi.length} lỗi, chưa lưu được</b><ul>${loi.map(w => `<li><b>${esc(w[1])}:</b> ${esc(w[2])}</li>`).join('')}</ul></div>` : `<div class="wbox ok"><b>✔ Không có lỗi</b> · số khớp các phép kiểm</div>`;
    if (D.goiY && D.goiY.length) b += `<div class="wbox gy"><b>🤔 AI đọc tên môn chưa rõ — anh xác nhận</b>${D.goiY.map((g, i) => `<div class="gyr"><span>"${esc(g.doc)}" → <b>${esc(g.mon)}</b>?</span><button class="btn sm" data-act="gy" data-i="${i}" data-ok="1">✔ Đúng</button><button class="btn sm ghost" data-act="gy" data-i="${i}">✖ Không</button></div>`).join('')}${D.goiY.length > 1 ? `<button class="btn wide sm" data-act="gyall">✔ Đúng hết ${D.goiY.length} môn</button>` : ''}<small class="mut">Xác nhận xong app nhớ trên máy này, lần sau tự sửa.</small></div>`;
    if (cb.length) b += `<details class="wbox warn" ${loi.length ? '' : 'open'}><summary><b>⚠ ${cb.length} điểm cần xem</b></summary><ul>${cb.map(w => `<li><b>${esc(w[1])}:</b> ${esc(w[2])}</li>`).join('')}</ul></details>`;
    b += bangSo(D);
    b += `<div class="mut sm">Xem trước báo cáo sau khi lưu (${esc(D.key.replace(/\|/g, ' · '))}) · bấm để xem to:</div>` + pp(preview(D), 'Bấm ảnh để xem to', 'Xem trước');
    if (loi.length) b += `<label class="chk"><input type="checkbox" id="force" ${U.force ? 'checked' : ''}> Em đã kiểm tay từng lỗi trên với ảnh gốc, vẫn lưu</label>`;
    b += `<button class="btn wide" data-act="luu" ${loi.length && !U.force ? 'disabled' : ''}>💾 Lưu số vào app${U.auto ? ` · tự lưu sau ${U.auto}s` : ''}</button>`;
    if (U.auto) b += `<button class="btn wide ghost" data-act="huytu">Huỷ tự lưu, em xem lại đã</button>`;
  }
  const ym = vnDate().slice(0, 7); E.useM(ym); const hs = E.heSo();
  b += `<div class="sep"></div><button class="hs-row" data-act="heso"><span>⚙️</span><div><b>Hệ số nâng target · tháng ${ym.slice(5)}</b><small>Doanh thu × ${E.fmt(hs.dt, 2)} (${E.pc(hs.dt)}) · Thi đua × ${E.fmt(hs.td, 2)} (${E.pc(hs.td)}) · chung mọi môn</small></div><i>Chỉnh ›</i></button>
    <button class="btn wide ghost" data-act="tgt">🎯 Cập nhật target tháng <small class="mut">· ít dùng</small></button>`;
  return card('📥 Up hình dữ liệu cho AI đọc', b, 'g', 'Quản lý');
}

// bảng số AI đọc — chữ thường, đọc được ngay trên điện thoại để soát trước khi lưu
function bangSo(D) {
  const v = D.value || {}, f1 = x => E.fmt(+x || 0, Number.isInteger(+x) ? 0 : 2);
  const mons = Object.entries(v.mon || {}).map(([n, x]) => Array.isArray(x) ? [n, x[0], x[1]] : [n, x, (v.tg || {})[n]]);
  const nvs = Object.entries(v.nv || {}).map(([t, x]) => [t, x.dt, x.td ? Object.keys(x.td).length : null]);
  const thieu = (E.cfg().nv || []).map(x => x.ten).filter(t => !(v.nv || {})[t]);
  let h = `<div class="sochk"><div class="kps k3"><div class="kp"><div class="l">DT siêu thị</div><div class="v sm">${f1(v.stDT)} tr</div></div>
    <div class="kp"><div class="l">Số môn</div><div class="v sm">${mons.length}</div></div><div class="kp ${thieu.length ? 'low' : ''}"><div class="l">Nhân viên</div><div class="v sm">${nvs.length}/${(E.cfg().nv || []).length || 7}</div></div></div>`;
  if (thieu.length) h += `<div class="wbox err sm">Thiếu số của: ${thieu.map(esc).join(', ')}</div>`;
  h += `<details><summary>Xem ${mons.length} môn AI đọc (thực hiện / target)</summary><table class="tsm"><tr><th>Môn</th><th>TH</th><th>Target</th><th>%</th></tr>${mons.map(([n, a, t]) => `<tr><td>${esc(n)}</td><td>${f1(a)}</td><td>${t == null ? '–' : f1(t)}</td><td>${+t ? Math.round(a / t * 100) + '%' : '–'}</td></tr>`).join('')}</table></details>`;
  h += `<details><summary>Xem ${nvs.length} nhân viên</summary><table class="tsm"><tr><th>Nhân viên</th><th>DT (tr)</th>${D.kind === 'lk' ? '<th>Số môn có %</th>' : ''}</tr>${nvs.map(([t, d, n]) => `<tr><td>${esc(t)}</td><td>${f1(d)}</td>${D.kind === 'lk' ? `<td>${n ?? '–'}</td>` : ''}</tr>`).join('')}</table></details></div>`;
  return h;
}
// Tự lưu: không lỗi, không còn tên môn chờ xác nhận → tự lưu (lũy kế: cảnh báo không chặn, chỉ báo anh nắm).
// Rời trang vẫn lưu tiếp; có trục trặc thì báo.
let AUTO_T = null;
function stopAuto() { if (AUTO_T) clearInterval(AUTO_T); AUTO_T = null; U.auto = 0; }
function hẹnTựLưu(v) {
  stopAuto(); const D = U.draft; if (!D) return;
  // Từ 26/12: có BẤT KỲ lỗi / cảnh báo / tên môn chờ xác nhận → không tự lưu, báo QL duyệt lưu hoặc đọc lại. Chỉ THÔNG TIN không chặn.
  const nghi = D.warn.filter(w => w[0] === 'LỖI' || w[0] === 'CẢNH BÁO'), cho = (D.goiY || []).length;
  if (nghi.length || cho) {
    const tom = [...new Set(nghi.map(w => w[1]))].slice(0, 3).join(', ') + (cho ? (nghi.length ? ' · ' : '') + cho + ' tên môn chờ xác nhận' : '');
    toast(`🛑 ${KIND[D.kind] || 'Số liệu'} chưa lưu – cần anh duyệt: ${tom}`, 'err');
    if (document.hidden || !document.body.contains(v)) api.nhan(S.me.id, `🛑 ${KIND[D.kind] || 'Số liệu'} cần anh duyệt`, `Nghi ngờ: ${tom}. Mở app → Số liệu để Duyệt lưu hoặc Đọc lại.`, './#so/rt').catch(() => {});
    return; }
  U.auto = D.kind === 'lk' ? 3 : 10; D.tuLuu = true;
  AUTO_T = setInterval(() => {
    if (U.draft !== D) return stopAuto();
    U.auto--; const b = document.body.contains(v) ? v.querySelector('[data-act="luu"]') : null;
    if (U.auto <= 0) { stopAuto(); act('luu', b || document.createElement('button'), v); return; }
    if (b) b.textContent = `💾 Lưu số vào app · tự lưu sau ${U.auto}s`;
  }, 1000);
}

function preview(D) {
  const kv = E.KV; E.load({ ...kv, [D.key]: D.value });
  try {
    if (D.kind === 'lk') return R.lk(E.calcLK(D.value));
    const x = cd(D.value, D.kind);
    if (D.kind === 'rt') return R.rt(x);
    const prev = E.bccnOf(E.addDay(D.value.ngay, -1)); return R.bccn(x, prev, E.nhanXet(x, prev));
  } catch (e) { return `<div class="pp" style="width:600px;padding:20px">Không dựng được bản xem trước: ${esc(e.message)}</div>`; }
  finally { E.load(kv); }
}
function ghep() {
  const d = buildDraft(U.kind, U.items);
  U.files.filter(f => f.issues?.length).forEach(f => f.issues.forEach(t => d.warn.unshift(['LỖI', 'Nghi AI đọc sai (' + f.name.slice(-20) + ')', t])));
  U.force = false; return d;
}

async function act(a, btn, v) {
  if (a === 'heso') return heSoSheet(v);
  if (a === 'bo') { U.files.splice(+btn.dataset.i, 1); U.draft = U.items = null; return render(v, []); }
  if (a === 'xoa') { U.files = []; U.draft = U.items = null; U.boQua = null; return render(v, []); }
  if (a === 'gy' || a === 'gyall') { const D = U.draft; if (!D || !D.goiY) return;
    if (a === 'gyall') D.goiY.forEach(g => E.addAlias(g.doc, g.mon));
    else { const g = D.goiY[+btn.dataset.i]; if (!g) return; if (btn.dataset.ok) E.addAlias(g.doc, g.mon); else { (U.boQua ||= new Set()).add(g.doc); } }
    U.draft = ghep(); if (U.boQua) { U.draft.goiY = U.draft.goiY.filter(g => !U.boQua.has(g.doc)); U.draft.warn = U.draft.warn.filter(w => !(w[1] === 'Đoán tên môn' && [...U.boQua].some(x => w[2].includes('"' + x + '"')))); U.boQua.forEach(x => U.draft.warn.push(['CẢNH BÁO', 'Tên môn không khớp', x + ' – bỏ qua'])); }
    toast(a === 'gyall' || btn.dataset.ok ? 'Đã sửa tên môn ✓' : 'Đã bỏ qua', 'ok'); render(v, []); if (!(U.draft.goiY || []).length) { hẹnTựLưu(v); render(v, []); } return; }
  if (a === 'docl') { U.files.forEach(f => { f.items = null; f.issues = null; f.err = 0; f.st = 'Chờ đọc'; }); U.draft = null; U.force = false; return act('doc', btn, v); }
  if (a === 'doc') {
    U.busy = true; U.draft = null; U.boQua = null; render(v, []);
    const todo = U.files.filter(f => !f.items); let qi = 0;
    const one = async F => {
      try {
        F.st = 'Đang nén ảnh…'; F.err = 0; render(v, []);
        const b64 = await toB64(F.f), t0 = Date.now();
        F.st = 'AI đang đọc…'; render(v, []);
        const cho = (s2, k) => { F.st = `⏳ AI Google đang quá tải · tự thử lại sau ${s2}s (lần ${k}/4)`; render(v, []); };
        let items = parseJ(await api.soDoc(prompt(), b64, cho)), nghi = kiemAnh(items);
        for (let lan = 1; nghi.length && lan <= 2; lan++) { F.st = `Nghi sai ${nghi.length} chỗ → AI đọc lại lần ${lan}/2…`; render(v, []);
          try { const i2 = parseJ(await api.soDoc(prompt(nghi.join('; ')), b64, cho)), n2 = kiemAnh(i2); if (n2.length <= nghi.length) { items = i2; nghi = n2; } } catch (e) { /* lỗi lần soát lại → giữ kết quả lần đầu */ } }
        F.items = items; F.issues = nghi;
        F.st = (nghi.length ? `⚠ còn ${nghi.length} chỗ nghi sai · ` : '✔ ') + Math.round((Date.now() - t0) / 1000) + 's · ' + items.map(j => ({ td_luyke: 'Thi đua lũy kế', td_ngay: 'Thi đua ngày', nganh: 'Ngành hàng', nv_ngay: 'NV trong ngày', nv_luyke: 'Thẻ ' + (j.ten || 'NV'), khac: 'Ảnh khác' }[j.loai] || j.loai) + (j.rows ? ` ${j.rows.length} dòng` : '')).join(', ');
      } catch (e) {
        F.err = 1; F.st = (QT.test(errMsg(e)) ? 'AI Google đang quá tải' : /PerDay|quota/i.test(errMsg(e)) ? 'AI Google hết lượt miễn phí hôm nay' : errMsg(e)); }
      render(v, []);
    };
    // Lỗi (mạng, AI quá tải, AI trả JSON hỏng…) → tự đọc lại ngầm, giãn dần, không chờ quản lý bấm
    const CHO = [10, 20, 40, 60, 90, 120, 180, 240];
    const ben = async F => { await one(F);
      for (let k = 0; F.err && k < CHO.length; k++) {
        if (!U.files.includes(F) || /Không mở được ảnh/.test(F.st)) return;
        const ly = F.st; for (let s2 = CHO[k]; s2 > 0; s2--) { if (!U.files.includes(F)) return; F.st = `🔁 ${ly} · tự đọc lại sau ${s2}s (lần ${k + 1}/${CHO.length})`; render(v, []); await new Promise(r => setTimeout(r, 1000)); }
        await one(F); }
      if (F.err) { F.st += ' · đã tự thử lại nhiều lần, anh bấm AI đọc số để thử tiếp'; render(v, []); } };
    await Promise.all([0, 1, 2, 3].map(async () => { while (qi < todo.length) await ben(todo[qi++]); }));   // 4 ảnh cùng lúc (quá tải thì tự đọc lại)
    U.busy = false; U.items = [].concat(...U.files.filter(f => f.items).map(f => f.items)).filter(i => i.loai !== 'khac');
    if (U.items.length) { U.kind = doanLoai(U.items); U.draft = ghep(); } else toast('Chưa đọc được bảng số nào', 'err');
    const hong = U.files.filter(f => f.err).length;
    if (hong && U.draft) toast(`⚠️ Chưa tự lưu: ${hong} ảnh đọc lỗi – anh bấm AI đọc số lại hoặc bỏ ảnh lỗi rồi bấm 💾 Lưu`, 'err'); else hẹnTựLưu(v);
    return render(v, []);
  }
  if (a === 'tgt') { const m = await import('./target.js'); return m.openTarget(() => render(v, [])); }
  if (a === 'huytu') { stopAuto(); return render(v, []); }
  if (a === 'luu') {
    stopAuto();
    const D = U.draft; if (!D || btn.disabled && btn.textContent.startsWith('Đang')) return;
    btn.disabled = true; btn.textContent = 'Đang lưu…';
    let r;
    try { r = await api.soLuu(D.key, D.value); }
    catch (e) { toast((D.tuLuu ? '⚠️ Tự lưu lũy kế lỗi: ' : '') + errMsg(e) + (D.tuLuu ? ' – anh bấm 💾 Lưu để thử lại' : ''), 'err'); btn.disabled = false; btn.textContent = '💾 Lưu số vào app'; return; }
    // 1) hiện ngay số vừa lưu, không chờ Google Sheet
    S.kv = { ...S.kv, [D.key]: { ...D.value, nguon: 'app', luuLuc: r.luc || '' } }; E.load(S.kv);
    const warn = D.warn.filter(w => w[0] !== 'THÔNG TIN').slice(0, 40), ten = `${KIND[D.kind]} ${D.key.split('|')[1].slice(8, 10)}/${D.key.split('|')[1].slice(5, 7)}`;
    U.files = []; U.draft = U.items = null; TAB = D.kind === 'lk' ? 'st' : 'rt';
    LKD = D.kind === 'lk' ? D.key.slice(3) : null; RTK = D.kind === 'rt' ? D.key : null;
    if (document.body.contains(v)) { const h = '#so/' + TAB; if (v.id !== 'qlSo' && location.hash !== h) history.replaceState(null, '', h);
    render(v, [TAB]); window.scrollTo(0, 0); }
    const cbN = D.warn.filter(w => w[0] === 'CẢNH BÁO');
    toast(`${D.tuLuu ? '🤖 Đã tự lưu' : 'Đã lưu'} ${ten}${r.cu ? ' (thay bản cũ, bản cũ vẫn cất lại)' : ''}${cbN.length ? ` · ⚠️ ${cbN.length} điểm cần xem: ${cbN.slice(0, 2).map(w => w[1]).join(', ')}${cbN.length > 2 ? '…' : ''}` : ''}`, cbN.length ? 'err' : 'ok');
    // 2) chạy nền: tải lại số từ máy chủ + ghi sang Dữ Liệu 4543 / Kho số 4543
    loadAll(true).then(() => { if (document.body.contains(v) && (v.id === 'qlSo' || location.hash.startsWith('#so'))) render(v, []); }).catch(() => 0);
    api.soGs(D.key, warn).then(g => {
      if (g && g.ok) toast('Đã ghi sang Dữ Liệu 4543' + (g.kho ? ' + Kho số 4543' : '') + (g.note ? ' · ' + g.note : ''), 'ok');
      else toast('Google Sheet chưa nhận, máy chủ tự ghi lại trong ít phút' + (g && g.error ? ' (' + g.error + ')' : ''));
    }).catch(() => toast('Google Sheet chưa nhận, máy chủ tự ghi lại trong ít phút'));
    // 3) dựng ảnh báo cáo → bot LINE (gõ lk / sknv / realtime / bccn trong nhóm)
    setTimeout(() => guiBot(D.key).then(g => toast(botMsg(g), g && g.ok ? 'ok' : 'err')).catch(e => toast('Bot LINE chưa nhận ảnh: ' + errMsg(e), 'err')), 1500);
  }
  if (a === 'bot') {
    const key = btn.dataset.k; btn.disabled = true; const t0 = btn.textContent; btn.textContent = '⏳ Đang dựng & gửi ảnh…';
    try { const g = await guiBot(key); toast(botMsg(g), g && g.ok ? 'ok' : 'err'); } catch (e) { toast(errMsg(e), 'err'); }
    btn.disabled = false; btn.textContent = t0;
  }
}

/* ⚙️ Hệ số nâng target (chung mọi môn) – lưu theo tháng trong tg|YYYY-MM, tháng sau giữ nguyên tới khi đổi */
function heSoSheet(v) {
  const ym = vnDate().slice(0, 7), key = 'tg|' + ym, cu = S.kv[key] || {};
  E.useM(ym); const h0 = E.heSo(); let dt = h0.dt, td = h0.td;
  // xem trước theo lũy kế mới nhất (đầu tháng chưa có lũy kế tháng này thì dùng lũy kế gần nhất)
  const tinh = (nDT, nTD) => { const last = E.lastLK(); if (!last) return null; const k2 = 'tg|' + String(last.den).slice(0, 7);
    E.load({ ...S.kv, [k2]: { ...(S.kv[k2] || {}), nangDT: nDT, nangTD: nTD } }); const c = E.calcLK(last); E.load(S.kv); return c; };
  const sh = sheet('', { title: '⚙️ Hệ số nâng target' });
  const o = (l, a, b, u = '') => `<tr><td>${l}</td><td>${a}${u}</td><td class="${a !== b ? 'hs-new' : ''}">${b}${u}</td></tr>`;
  const draw = () => {
    const c0 = tinh(h0.dt, h0.td), c1 = tinh(dt, td), f = (x, d = 0) => E.fmt(x, d);
    const st = (n, val, step) => `<div class="hs-in"><b>${n}</b><div class="hs-st"><button data-hs="${n}" data-d="-${step}">−</button><input id="hs_${n === 'Doanh thu' ? 'dt' : 'td'}" type="number" step="0.01" min="1" max="2" inputmode="decimal" value="${val.toFixed(2)}"><button data-hs="${n}" data-d="${step}">+</button></div><small>= ${E.pc(val)} target gốc</small></div>`;
    sh.el.innerHTML = `<p class="mut sm">Áp dụng cho cả tháng ${ym.slice(5)}/${ym.slice(0, 4)}: LKNV, realtime, BCCN, ảnh sức khỏe NV, xếp hạng, tab Doanh thu / Thi đua. Tháng sau giữ nguyên tới khi anh đổi. Ảnh đã gửi LINE trước đó không đổi.</p>
      <div class="hs-two">${st('Doanh thu', dt, 0.05)}${st('Thi đua', td, 0.05)}</div>
      ${c0 && c1 ? `<div class="sec-t">Xem trước theo lũy kế hết ${dm(c1.s.den)}</div><table class="hs-tb"><thead><tr><th></th><th>Hiện tại</th><th>Sau khi đổi</th></tr></thead><tbody>
        ${o('Target DT siêu thị', f(c0.st.tg), f(c1.st.tg), ' tr')}${o('Target DT mỗi NV', f(c0.nvT), f(c1.nvT), ' tr')}
        ${o('% dự kiến DT siêu thị', E.pct(c0.st.p), E.pct(c1.st.p))}${o('Môn TĐ siêu thị dự kiến về đích', c0.st.monDK + '/' + c0.rows.length, c1.st.monDK + '/' + c1.rows.length)}
        <tr class="hs-sub"><td colspan="3">Nhân viên · % DT dự kiến · số môn về đích</td></tr>
        ${c1.nv.filter(n => !n.thieu).map(n => { const a = c0.nv.find(x => x.ten === n.ten); return o(n.ten.split(' ').pop(), a ? E.pct(a.p) + ' · ' + a.somon : '–', E.pct(n.p) + ' · ' + n.somon); }).join('')}
        </tbody></table>` : '<p class="mut sm">Chưa có lũy kế tháng này để xem trước.</p>'}
      ${cu.heSoAt ? `<p class="mut sm">Lần đổi gần nhất: ${new Date(cu.heSoAt).toLocaleString('vi-VN')}</p>` : ''}
      <div class="row2"><button class="btn ghost" id="hs0">↺ Về 1,20 / 1,10</button><button class="btn" id="hsok" ${dt === h0.dt && td === h0.td ? 'disabled' : ''}>💾 Lưu hệ số</button></div>`;
  };
  draw();
  const clamp = x => Math.min(2, Math.max(1, Math.round(x * 100) / 100));
  sh.el.addEventListener('click', async e => {
    const b = e.target.closest('[data-hs]'); if (b) { if (b.dataset.hs === 'Doanh thu') dt = clamp(dt + +b.dataset.d); else td = clamp(td + +b.dataset.d); return draw(); }
    if (e.target.id === 'hs0') { dt = 1.2; td = 1.1; return draw(); }
    if (e.target.id === 'hsok') { const k = e.target; k.disabled = true; k.textContent = 'Đang lưu…';
      try { const val = { ...cu, thang: ym, nangDT: dt, nangTD: td, heSoAt: new Date().toISOString() }; await api.soLuu(key, val);
        S.kv = { ...S.kv, [key]: val }; E.load(S.kv); toast(`Đã lưu hệ số tháng ${ym.slice(5)}: DT ×${E.fmt(dt, 2)} · thi đua ×${E.fmt(td, 2)}`, 'ok'); sh.close(); render(v, []);
        api.heSoGs(dt, td).catch(err => toast('Chưa ghi được sang Kho số: ' + errMsg(err), 'warn')); }
      catch (err) { toast(errMsg(err), 'err'); k.disabled = false; k.textContent = '💾 Lưu hệ số'; } }
  });
  sh.el.addEventListener('change', e => { if (e.target.id === 'hs_dt') dt = clamp(+e.target.value || 1.2); if (e.target.id === 'hs_td') td = clamp(+e.target.value || 1.1); draw(); });
}
