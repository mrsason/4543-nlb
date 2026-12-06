/* 📊 Số liệu: 4 mục
   1. Sức khỏe siêu thị — 3 bảng LKNV (doanh thu lũy kế, xếp hạng nhân viên, thi đua siêu thị) đúng mẫu 3
   2. Nhân viên — 7 thẻ sức khỏe nhân viên (ảnh LKNV cá nhân)
   3. Gửi số realtime — ảnh realtime mới nhất; quản lý up hình dữ liệu cho AI đọc, tự kiểm rồi lưu (+ ghi sang Google Sheet)
   4. Cam kết số — kỳ cam kết doanh thu: NV tự cam kết, tool cộng DT từng ngày */
import { api } from '../api.js';
import { S, isQL, loadAll, staffById } from '../state.js';
import { E, R } from '../engine.js';
import { esc, seg, card, empty, toast, errMsg, vnDate, dm } from '../ui.js';
import { prompt, parseJ, toB64, kiemAnh, doanLoai, buildDraft } from '../so-nhap.js';
import { board as cmBoard } from './commit.js';

let TAB = null, LKD = null, RTK = null;
const U = { files: [], busy: false, kind: null, draft: null, items: null };   // phiên up hình của quản lý
const TABS = [['st', 'Sức khỏe siêu thị'], ['nv', 'Nhân viên'], ['rt', 'Gửi số realtime'], ['cm', 'Cam kết số']];
const KIND = { lk: 'Lũy kế sáng', rt: 'Realtime', bccn: 'Cuối ngày' };

function css() { if (document.getElementById('ppcss')) return; const s = document.createElement('style'); s.id = 'ppcss'; s.textContent = R.CSS + '.pp .top{position:static;z-index:auto;background:none;color:inherit}.pp .kps{margin:0}.pp .bar{position:static}'; document.head.appendChild(s); }
// báo cáo mẫu 3 thu vừa khung điện thoại; bấm để mở to
const wOf = html => +(String(html).match(/width:\s*(\d+)px/) || [])[1] || 1000;
const khung = () => Math.min(innerWidth, 560) - 28 - 28;   // bề ngang thẻ trên điện thoại (trừ lề trang + lề thẻ)
const pp = (html, label) => `<div class="ppw" data-pp title="Bấm để phóng to"><div class="ppz" style="zoom:${Math.min(1, khung() / wOf(html)).toFixed(4)}">${html}</div><span class="pphint">🔍 ${label || 'Bấm để xem to'}</span></div>`;
function fit(root) {
  root.querySelectorAll('.ppw > .ppz').forEach(z => {
    const w = parseFloat(z.firstElementChild?.style.width) || 1000;
    const cw = Math.round(z.parentElement.getBoundingClientRect().width) || khung();
    z.style.zoom = Math.min(1, Math.min(cw, khung() + 28) / w).toFixed(4);
  });
}
// thu nhỏ lại mỗi khi khung đổi kích thước (xoay máy, mở lại app, thẻ vừa hiện ra)
let RO = null;
function watchFit(v) {
  fit(v);
  if (!RO && 'ResizeObserver' in window) RO = new ResizeObserver(() => { const x = document.getElementById('view'); if (x) fit(x); });
  if (RO) { RO.disconnect(); v.querySelectorAll('.ppw').forEach(w => RO.observe(w)); }
}
function viewer(html) {
  const w = document.createElement('div'); w.className = 'ppv';
  w.innerHTML = `<div class="ppvb"><button data-z="fit">Vừa màn hình</button><button data-z="big">Phóng to</button><button class="x" aria-label="Đóng">✕</button></div><div class="ppvs"><div class="ppz">${html}</div></div>`;
  const z = w.querySelector('.ppz'), base = () => parseFloat(z.firstElementChild.style.width) || 1000;
  const set = k => { z.style.zoom = k === 'big' ? Math.min(1, innerWidth / base() * 2.2) : innerWidth / base(); };
  set('fit'); document.body.appendChild(w); document.body.classList.add('noscroll');
  w.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('x')) { w.remove(); document.body.classList.remove('noscroll'); } else set(b.dataset.z); };
}

export async function render(v, [sub]) {
  css();
  if (sub && TABS.some(t => t[0] === sub)) TAB = sub;
  if (!TAB) TAB = isQL() ? 'st' : 'nv';
  let h = seg('so', TABS, TAB).replace('class="seg', 'class="seg so4');
  h += TAB === 'cm' ? '<div id="cmb"></div>' : TAB === 'st' ? stView() : TAB === 'nv' ? nvView() : rtView();
  v.innerHTML = h;
  watchFit(v);
  if (TAB === 'cm') { try { await cmBoard(v.querySelector('#cmb')); } catch (e) { v.querySelector('#cmb').innerHTML = empty(errMsg(e)); } }
  requestAnimationFrame(() => fit(v));
  if (!v.__b) { v.__b = 1; addEventListener('resize', () => document.body.contains(v) && fit(v)); document.addEventListener('visibilitychange', () => !document.hidden && document.body.contains(v) && fit(v)); }
  v.onclick = e => {
    const sb = e.target.closest('[data-seg] button');
    if (sb) { const g = sb.closest('[data-seg]').dataset.seg;
      if (g === 'so') { TAB = sb.dataset.v; history.replaceState(null, '', '#so/' + TAB); stopAuto(); return loadAll().catch(() => 0).then(() => render(v, [])); }
      if (g === 'rtk') { RTK = sb.dataset.v; return render(v, []); }
      if (g === 'kind' && U.items) { stopAuto(); U.kind = sb.dataset.v; U.draft = ghep(); return render(v, []); }
    }
    const w = e.target.closest('[data-pp]'); if (w) return viewer(w.querySelector('.ppz').innerHTML);
    const a = e.target.closest('[data-act]'); if (a) { if (a.dataset.act !== 'luu') stopAuto(); return act(a.dataset.act, a, v); }
  };
  v.onchange = e => {
    if (e.target.id === 'lkd') { LKD = e.target.value; return render(v, []); }
    if (e.target.id === 'upf') { const f = [...e.target.files]; if (U.files.length + f.length > 12) toast('Tối đa 12 ảnh một lần', 'err');
      U.files.push(...f.slice(0, 12 - U.files.length).map(f => ({ f, name: f.name, st: 'Chờ đọc' }))); U.draft = U.items = null; return render(v, []); }
    if (e.target.id === 'force') { U.force = e.target.checked; const b = v.querySelector('[data-act="luu"]'); if (b) b.disabled = U.draft.warn.some(w => w[0] === 'LỖI') && !U.force; }
  };
}

/* ---------- 1. Sức khỏe siêu thị ---------- */
function stView() {
  const ks = E.keys('lk'); if (!ks.length) return empty('Chưa có số lũy kế. Quản lý up hình dữ liệu ở mục Gửi số realtime.');
  const k = ks.includes('lk|' + LKD) ? 'lk|' + LKD : ks[ks.length - 1], s = E.KV[k], c = E.calcLK(s);
  const opt = ks.slice(-31).reverse().map(x => `<option value="${x.slice(3)}" ${x === k ? 'selected' : ''}>Lũy kế hết ${dm(x.slice(3))}</option>`).join('');
  return `<div class="row-sel"><select id="lkd" aria-label="Chọn ngày lũy kế">${opt}</select><span class="mut sm">Cập nhật ${esc(s.luuLuc || s.luc || '')}</span></div>`
    + pp(R.lk(c), 'Bấm để xem to · 3 bảng: doanh thu, xếp hạng, thi đua');
}

/* ---------- 2. Nhân viên: 7 thẻ ---------- */
function nvView() {
  const s = E.lastLK(); if (!s) return empty('Chưa có số lũy kế của nhân viên.');
  const c = E.calcLK(s), me = S.me && staffById(S.me.id)?.ten;
  const list = [...c.nv].sort((a, b) => (b.ten === me) - (a.ten === me) || a.hDT - b.hDT);
  const pl = p => `<span class="pl ${R.cl70(p)}">${E.pct(p)}</span>`;
  const rk = (r, l) => `<span class="rkc ${r >= 5 ? 'bad' : ''}"><small>Hạng ${l}</small>${r}</span>`;
  return `<div class="upd">🕒 Lũy kế hết ${dm(s.den)} · ${c.dq}/${c.N} ngày · Bấm thẻ để xem to</div>` + list.map(x => `<section class="card nvc${x.ten === me ? ' me' : ''}">
    <div class="nvh"><div><b>${esc(x.ten)}</b><small>Dự kiến ${E.fmt(x.dk, 0)} / ${E.fmt(c.nvT, 0)} tr · ${x.somon}/${c.rows.length} môn về đích</small></div>${pl(x.p)}</div>
    <div class="rks">${rk(x.hDT, 'DT')}${rk(x.hTD, 'Thi đua')}${rk(x.hMLN, 'MLN')}</div>
    ${x.thieu ? empty('Chưa có thẻ sức khỏe của nhân viên này.') : pp(R.nv(c, x), 'Sức khỏe ' + esc(x.ten.split(' ').pop()))}</section>`).join('');
}

/* ---------- 3. Gửi số realtime ---------- */
function rtView() {
  let h = isQL() ? upCard() : '';
  const ks = E.keys('rt'); if (!ks.length) return h + empty('Chưa có số realtime.');
  const day = ks[ks.length - 1].split('|')[1], times = ks.filter(k => k.startsWith('rt|' + day + '|'));
  const k = times.includes(RTK) ? RTK : times[times.length - 1], r = E.KV[k], x = E.calcDay(r, 'rt');
  if (times.length > 1) h += seg('rtk', times.slice(-4).map(t => [t, t.slice(-4, -2) + 'h' + t.slice(-2)]), k);
  h += `<div class="upd">🕒 Realtime ${r.gio} ngày ${dm(r.ngay)}${r.ngay !== vnDate() ? ' (chưa có số hôm nay)' : ''}</div>` + pp(R.rt(x), 'Bấm để xem to');
  const b = E.lastOf('bccn'); if (b && b.ngay >= r.ngay) { const xb = E.calcDay(b, 'bccn'), prev = E.bccnOf(E.addDay(b.ngay, -1)); h += `<div class="upd">🌙 Chốt cuối ngày ${dm(b.ngay)}</div>` + pp(R.bccn(xb, prev, E.nhanXet(xb, prev)), 'Báo cáo cuối ngày'); }
  return h;
}

function upCard() {
  const st = f => f.err ? `<span class="t-err">✖ ${esc(f.st)}</span>` : f.items ? `<span class="t-ok">${esc(f.st)}</span>` : `<span class="mut">${esc(f.st)}</span>`;
  let b = `<p class="mut sm"><b>Sáng (lũy kế):</b> 7 thẻ sức khỏe nhân viên + bảng thi đua siêu thị (đủ các môn) + tab doanh thu ngành hàng (dòng Tổng).<br><b>Trong ngày (realtime):</b> bảng thi đua trong ngày + ngành hàng + nhân viên / ngành hàng. Chọn được nhiều ảnh cùng lúc.</p>
    <label class="pick">📷 Chọn ảnh dữ liệu <small>${U.files.length ? `Đã chọn ${U.files.length} ảnh · chọn thêm được` : 'Tối đa 12 ảnh'}</small><input id="upf" type="file" accept="image/*" multiple hidden></label>`;
  if (U.files.length) b += `<ol class="upl">${U.files.map((f, i) => `<li><span>${esc(f.name.slice(-28))}</span>${st(f)}${U.busy ? '' : `<button class="link-btn" data-act="bo" data-i="${i}" aria-label="Bỏ ảnh">✕</button>`}</li>`).join('')}</ol>
    <div class="row2"><button class="btn ghost" data-act="xoa" ${U.busy ? 'disabled' : ''}>Xoá hết</button><button class="btn" data-act="doc" ${U.busy || !U.files.some(f => !f.items) ? 'disabled' : ''}>${U.busy ? '🤖 AI đang đọc…' : '🤖 AI đọc số'}</button></div>`;
  if (U.draft) {
    const D = U.draft, loi = D.warn.filter(w => w[0] === 'LỖI'), cb = D.warn.filter(w => w[0] !== 'LỖI');
    b += `<div class="sep"></div><b>Loại số liệu</b>${seg('kind', Object.entries(KIND), U.kind)}`;
    b += loi.length ? `<div class="wbox err"><b>✖ ${loi.length} lỗi, chưa lưu được</b><ul>${loi.map(w => `<li><b>${esc(w[1])}:</b> ${esc(w[2])}</li>`).join('')}</ul></div>` : `<div class="wbox ok"><b>✔ Không có lỗi</b> · số khớp các phép kiểm</div>`;
    if (cb.length) b += `<details class="wbox warn" ${loi.length ? '' : 'open'}><summary><b>⚠ ${cb.length} điểm cần xem</b></summary><ul>${cb.map(w => `<li><b>${esc(w[1])}:</b> ${esc(w[2])}</li>`).join('')}</ul></details>`;
    b += bangSo(D);
    b += `<div class="mut sm">Xem trước báo cáo sau khi lưu (${esc(D.key.replace(/\|/g, ' · '))}) · bấm để xem to:</div>` + pp(preview(D), 'Xem trước');
    if (loi.length) b += `<label class="chk"><input type="checkbox" id="force" ${U.force ? 'checked' : ''}> Em đã kiểm tay từng lỗi trên với ảnh gốc, vẫn lưu</label>`;
    b += `<button class="btn wide" data-act="luu" ${loi.length && !U.force ? 'disabled' : ''}>💾 Lưu số vào app${U.auto ? ` · tự lưu sau ${U.auto}s` : ''}</button>`;
    if (U.auto) b += `<button class="btn wide ghost" data-act="huytu">Huỷ tự lưu, em xem lại đã</button>`;
  }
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
// không lỗi, không cảnh báo → tự lưu sau 10 giây (anh vẫn huỷ được)
let AUTO_T = null;
function stopAuto() { if (AUTO_T) clearInterval(AUTO_T); AUTO_T = null; U.auto = 0; }
function hẹnTựLưu(v) {
  stopAuto(); const D = U.draft; if (!D || D.warn.some(w => w[0] === 'LỖI' || w[0] === 'CẢNH BÁO')) return;
  U.auto = 10;
  AUTO_T = setInterval(() => {
    if (!document.body.contains(v) || U.draft !== D) return stopAuto();
    U.auto--; const b = v.querySelector('[data-act="luu"]');
    if (U.auto <= 0) { stopAuto(); if (b) act('luu', b, v); return; }
    if (b) b.textContent = `💾 Lưu số vào app · tự lưu sau ${U.auto}s`;
  }, 1000);
}

function preview(D) {
  const kv = E.KV; E.load({ ...kv, [D.key]: D.value });
  try {
    if (D.kind === 'lk') return R.lk(E.calcLK(D.value));
    const x = E.calcDay(D.value, D.kind);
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
  if (a === 'bo') { U.files.splice(+btn.dataset.i, 1); U.draft = U.items = null; return render(v, []); }
  if (a === 'xoa') { U.files = []; U.draft = U.items = null; return render(v, []); }
  if (a === 'doc') {
    U.busy = true; U.draft = null; render(v, []);
    const todo = U.files.filter(f => !f.items); let qi = 0;
    const one = async F => {
      try {
        F.st = 'Đang nén ảnh…'; F.err = 0; render(v, []);
        const b64 = await toB64(F.f), t0 = Date.now();
        F.st = 'AI đang đọc…'; render(v, []);
        let items = parseJ(await api.soDoc(prompt(), b64)), nghi = kiemAnh(items);
        if (nghi.length) { F.st = `Nghi sai ${nghi.length} chỗ → AI đọc lại…`; render(v, []); items = parseJ(await api.soDoc(prompt(nghi.join('; ')), b64)); nghi = kiemAnh(items); }
        F.items = items; F.issues = nghi;
        F.st = (nghi.length ? `⚠ còn ${nghi.length} chỗ nghi sai · ` : '✔ ') + Math.round((Date.now() - t0) / 1000) + 's · ' + items.map(j => ({ td_luyke: 'Thi đua lũy kế', td_ngay: 'Thi đua ngày', nganh: 'Ngành hàng', nv_ngay: 'NV trong ngày', nv_luyke: 'Thẻ ' + (j.ten || 'NV'), khac: 'Ảnh khác' }[j.loai] || j.loai) + (j.rows ? ` ${j.rows.length} dòng` : '')).join(', ');
      } catch (e) { F.err = 1; F.st = errMsg(e) + ' · bấm AI đọc số để thử lại'; }
      render(v, []);
    };
    await Promise.all([0, 1, 2].map(async () => { while (qi < todo.length) await one(todo[qi++]); }));
    U.busy = false; U.items = [].concat(...U.files.filter(f => f.items).map(f => f.items)).filter(i => i.loai !== 'khac');
    if (U.items.length) { U.kind = doanLoai(U.items); U.draft = ghep(); } else toast('Chưa đọc được bảng số nào', 'err');
    hẹnTựLưu(v);
    return render(v, []);
  }
  if (a === 'huytu') { stopAuto(); return render(v, []); }
  if (a === 'luu') {
    stopAuto();
    const D = U.draft; if (!D || btn.disabled && btn.textContent.startsWith('Đang')) return;
    btn.disabled = true; btn.textContent = 'Đang lưu…';
    let r;
    try { r = await api.soLuu(D.key, D.value); }
    catch (e) { toast(errMsg(e), 'err'); btn.disabled = false; btn.textContent = '💾 Lưu số vào app'; return; }
    // 1) hiện ngay số vừa lưu, không chờ Google Sheet
    S.kv = { ...S.kv, [D.key]: { ...D.value, nguon: 'app', luuLuc: r.luc || '' } }; E.load(S.kv);
    const warn = D.warn.filter(w => w[0] !== 'THÔNG TIN').slice(0, 40), ten = `${KIND[D.kind]} ${D.key.split('|')[1].slice(8, 10)}/${D.key.split('|')[1].slice(5, 7)}`;
    U.files = []; U.draft = U.items = null; TAB = D.kind === 'lk' ? 'st' : 'rt';
    LKD = D.kind === 'lk' ? D.key.slice(3) : null; RTK = D.kind === 'rt' ? D.key : null;
    const h = '#so/' + TAB; if (location.hash !== h) history.replaceState(null, '', h);
    render(v, [TAB]); window.scrollTo(0, 0);
    toast(`Đã lưu ${ten}${r.cu ? ' (thay bản cũ, bản cũ vẫn cất lại)' : ''}`, 'ok');
    // 2) chạy nền: tải lại số từ máy chủ + ghi sang Dữ Liệu 4543 / Kho số 4543
    loadAll(true).then(() => { if (document.body.contains(v) && location.hash.startsWith('#so')) render(v, []); }).catch(() => 0);
    api.soGs(D.key, warn).then(g => {
      if (g && g.ok) toast('Đã ghi sang Dữ Liệu 4543' + (g.kho ? ' + Kho số 4543' : '') + (g.note ? ' · ' + g.note : ''), 'ok');
      else toast('Google Sheet chưa nhận, máy chủ tự ghi lại trong ít phút' + (g && g.error ? ' (' + g.error + ')' : ''));
    }).catch(() => toast('Google Sheet chưa nhận, máy chủ tự ghi lại trong ít phút'));
  }
}
