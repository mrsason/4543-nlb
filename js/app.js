/* Khung app: đăng nhập, thanh dưới, điều hướng */
import { api, isDemo } from './api.js';
import { S, loadAll, isQL, isPG, isTT } from './state.js';
import { $, esc, toast, errMsg, avatar, fold, vnDate } from './ui.js';
import { QL_LOGIN, SHOP, APP_VER, APP_NAME } from './config.js';
import { ICON } from './icons.js';

const PAGES = {
  home: () => import('./pages/home.js'), dt: () => import('./pages/dt.js'), td: () => import('./pages/td.js'),
  rank: () => import('./pages/rank.js'), lich: () => import('./pages/lich.js'), more: () => import('./pages/more.js'), kd: () => import('./pages/kd.js'), popup: () => import('./pages/popup.js'), baogia: () => import('./pages/baogia.js'), bbhh: () => import('./pages/bbhh.js'),
  notif: () => import('./pages/notif.js'), ql: () => import('./pages/ql.js'), giao: () => import('./pages/giao.js'),
  so: () => import('./pages/so.js'),
  ttkh: () => tt('kh'), tthoc: () => tt('hoc'), tthoi: () => tt('hoi'), nv: () => import('./pages/nv.js'), caidat: () => import('./pages/caidat.js'), giatri: () => import('./pages/giatri.js'), sodo: () => import('./pages/sodo.js'), bai: () => import('./pages/bai.js'), fanpage: () => import('./pages/fanpage.js'),
};
const tt = k => import('./pages/tt.js').then(m => ({ render: v => m.render(v, k) }));   // 🎓 tài khoản Nhân viên thực tập
const TABS = {
  nv: [['home', 'Ca của tôi', 'home'], ['dt', 'Doanh thu', 'money'], ['+', 'Nộp', 'plus'], ['fanpage', 'Fanpage Chat', 'msg'], ['lich', 'Lịch', 'cal'], ['more', 'Thêm', 'menu']],
  pg: [['home', 'Ca của tôi', 'home'], ['lich', 'Lịch', 'cal'], ['+', 'Nộp', 'plus'], ['dt', 'Siêu thị', 'money'], ['more', 'Thêm', 'menu']],
  tt: [['ttkh', 'Chính sách', 'star'], ['tthoc', 'Học việc', 'book'], ['tthoi', 'Hỏi', 'chat'], ['more', 'Thêm', 'menu']],
  ql: [['ql', 'Điều hành', 'home'], ['giao', 'Giao việc', 'list'], ['fanpage', 'Fanpage Chat', 'msg'], ['so', 'Số liệu', 'chart'], ['more', 'Thêm', 'menu']],
};
const TITLES = { fanpage: 'Fanpage Chat', home: 'Ca của tôi', dt: 'Doanh thu', td: 'Thi đua', rank: 'Xếp hạng', lich: 'Lịch làm việc', more: 'Thêm', kd: 'Kinh doanh', popup: 'In Popup', baogia: 'Báo giá', bbhh: 'Biên bản hàng hóa', notif: 'Thông báo', ql: 'Bàn điều hành', giao: 'Giao việc', so: 'Số liệu', nv: 'Hồ sơ nhân viên', caidat: 'Cài đặt', bai: 'Bài share', ttkh: 'Trải nghiệm khách hàng', giatri: 'Giá trị Vùng Trung Bộ', sodo: 'Sơ đồ vệ sinh', tthoc: 'Học nghiệp vụ', tthoi: 'Hỏi nghiệp vụ' };

const app = $('#app');
let LOGIN_LIST = [];
async function loadLogin() { try { LOGIN_LIST = await api.loginList(); } catch (e) { LOGIN_LIST = []; } }

/* ---------------- đăng nhập ---------------- */
function loginView(pick) {
  const who = pick ? (pick === QL_LOGIN.id ? { id: 'ql', ngan: 'Quản lý' } : LOGIN_LIST.find(x => x.id === pick)) : null;
  app.innerHTML = `<div class="login">
    <div class="brand"><div class="logo">${ICON.logo}</div><h1>${esc(APP_NAME)}</h1><p>${esc(SHOP.ten)} · P. Liên Chiểu</p></div>
    ${!who ? `<div class="lg-card"><div class="lg-t">Bạn là ai?</div>
      <div class="lg-grid">${LOGIN_LIST.filter(x => x.role === 'nv').map(x => `<button data-p="${x.id}">${avatar(x.ngan, x.id)}<span>${esc(x.ngan)}</span></button>`).join('')}</div>
      <div class="lg-t sm">PG</div>
      <div class="lg-grid">${LOGIN_LIST.filter(x => x.role === 'pg').map(x => `<button data-p="${x.id}">${avatar(x.ngan, x.id)}<span>${esc(x.ngan)}</span></button>`).join('')}</div>
      ${LOGIN_LIST.some(x => x.role === 'tt') ? `<div class="lg-t sm">Nhân viên mới</div><div class="lg-grid">${LOGIN_LIST.filter(x => x.role === 'tt').map(x => `<button data-p="${x.id}">${avatar(x.ngan, x.id)}<span>${esc(x.ngan)}</span></button>`).join('')}</div>` : ''}
      <button class="lg-ql" data-p="ql">🔑 Quản lý</button></div>`
    : `<div class="lg-card"><button class="lg-back">‹ Chọn lại</button>
      <div class="lg-who">${avatar(who.ngan, who.id)}<b>${esc(who.ngan)}</b></div>
      ${who.id === 'ql' ? '<div class="mut c">Mã quản lý 23989</div>' : ''}
      <form id="lf"><input id="pw" type="password" autocomplete="current-password" placeholder="Mật khẩu" autofocus>
      <button class="btn wide" id="lb">Đăng nhập</button><div class="err" id="le"></div></form></div>`}
    ${isDemo ? '<div class="demo-tag">Bản xem thử · Số liệu mẫu, không lưu</div>' : ''}
    <div class="ver">v${APP_VER}</div></div>`;
  app.onclick = e => { const b = e.target.closest('[data-p]'); if (b) loginView(b.dataset.p); if (e.target.closest('.lg-back')) loginView(); };
  const f = $('#lf'); if (!f) return;
  f.onsubmit = async e => { e.preventDefault(); const pw = $('#pw').value; if (!pw.trim()) return;
    $('#lb').disabled = true; $('#lb').textContent = 'Đang vào…';
    try { S.me = await api.login(who.id, pw); localStorage.setItem('dmx4543-last', who.id); start(); }
    catch (err) { $('#le').textContent = errMsg(err); $('#lb').disabled = false; $('#lb').textContent = 'Đăng nhập'; $('#pw').select(); } };
}

/* ---------------- khung chính ---------------- */
let CUR = null, DEM = null;
function shell() {
  const tabs = TABS[S.me.role] || TABS.nv;
  app.innerHTML = `<header class="top"><div class="tl"><span class="logo sm">${ICON.logo}</span><b id="ttl"></b></div>
    <div class="tr"><button class="ib" id="bell" aria-label="Thông báo">${ICON.bell}<i id="bn" hidden></i></button></div></header>
    ${isDemo ? '<div class="demo-bar">Bản xem thử · Số liệu mẫu từ kho số, thao tác không lưu</div>' : ''}
    <main id="view"></main>
    <nav class="tabbar" style="--n:${tabs.length}">${tabs.map(([k, l, ic]) => `<a href="${k === '+' ? '#plus' : '#' + k}" data-t="${k}" class="${k === '+' ? 'plus' : ''}">${ICON[ic]}<span>${l}</span></a>`).join('')}</nav>`;
  $('#bell').onclick = () => go('notif');
}
export function go(h) { if (location.hash === '#' + h) route(); else location.hash = h; }
async function route() {
  let [k, ...rest] = location.hash.slice(1).split('/');
  if (k === 'plus') { const m = await import('./pages/plus.js'); history.replaceState(null, '', '#' + (CUR || home())); return m.run(); }
  if (k === 'hoc') { sessionStorage.setItem('dmx-hoc', '1'); history.replaceState(null, '', '#ql'); k = 'ql'; rest = []; }   // thông báo "Trợ lý tự học" → mở 🧠 Đã học
  if (k === 'duyet') { sessionStorage.setItem('dmx-duyet', rest[0] || ''); history.replaceState(null, '', '#ql'); k = 'ql'; rest = []; }   // bấm thông báo AI / quá hạn / xin bỏ trễ → mở thẳng màn duyệt
  if (k === 'td' || k === 'rank') { rest = [k === 'td' ? 'td' : 'hang', ...rest]; k = 'dt'; }   // thi đua + hạng nay nằm trong tab Doanh thu
  if (!PAGES[k]) k = home();
  if (['ql', 'giao', 'nv', 'caidat', 'bai'].includes(k) && !isQL()) k = home();
  if (['fanpage', 'bbhh'].includes(k) && !['nv', 'ql'].includes(S.me.role)) k = home();
  if (isTT() ? !['ttkh', 'tthoc', 'tthoi', 'more', 'notif', 'giatri', 'baogia'].includes(k) : k.startsWith('tt') && !isQL()) k = home();
  CUR = k;
  const tk = [...document.querySelectorAll('.tabbar a')].some(a => a.dataset.t === k) ? k : 'more';   // trang mở từ mục Thêm (Kinh doanh, In Popup…) thì sáng tab Thêm
  document.querySelectorAll('.tabbar a').forEach(a => a.classList.toggle('on', a.dataset.t === tk));
  $('#ttl').textContent = TITLES[k] || '';
  const cu = $('#view'), v = cu.cloneNode(false); cu.replaceWith(v); v.innerHTML = '<div class="loading"><i></i><i></i><i></i></div>'; window.scrollTo(0, 0);
  const dm = k === 'kd' && rest[0] ? 'kd/' + rest[0] : k; if (dm !== DEM) { DEM = dm; api.luotMo(dm); }   // đếm lượt mở theo trang + vai trò, không ghi tên người
  try { const m = await PAGES[k](); await loadAll(); if (CUR !== k) return; await m.render(v, rest); }
  catch (e) { console.error(e); v.innerHTML = `<div class="empty">Lỗi tải trang: ${esc(errMsg(e))}<br><button class="btn" onclick="location.reload()">Tải lại</button></div>`; }
  bell();
}
export const refresh = () => route();
const home = () => isQL() ? 'ql' : isTT() ? 'ttkh' : 'home';
async function bell() { if (['nv', 'ql'].includes(S.me.role) && CUR !== 'fanpage') import('./pages/fanpage.js').then(m => m.huyHieu()).catch(() => {}); try { const n = (await api.notifs()).filter(x => !x.read_at).length; const b = $('#bn'); if (b) { b.hidden = !n; b.textContent = n > 9 ? '9+' : n; } } catch (e) { } }

async function start() {
  if (S.me && ['nv', 'pg'].includes(S.me.role) && await api.canDoiMk().catch(() => false)) return datMk();
  shell();
  window.onhashchange = route;
  await loadAll(true).catch(e => toast(errMsg(e), 'err'));
  route();
  import('./push.js').then(m => m.registerSW()).catch(() => {});
  // quay lại app sau ≥ 60 giây thì tải lại số
  // đang gõ dở hoặc đang mở hộp thì không vẽ lại; vẽ lại xong giữ nguyên chỗ đang xem
  let hid = 0, ngay = vnDate(); const ban = () => document.querySelector('.sheet-wrap:not(.out)') || [...document.querySelectorAll('#view input:not([type=checkbox]):not([type=radio]):not([type=file]), #view textarea')].some(x => x.value !== x.defaultValue);
  const lai = () => { if (ban()) return; ngay = vnDate(); S.loadedAt = 0; const y = scrollY; route().then(() => scrollTo(0, y)); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) hid = Date.now(); else if (hid && Date.now() - hid > 60e3) lai(); });
  setInterval(() => { if (!document.hidden && vnDate() !== ngay) lai(); }, 60e3);   // qua ngày mới thì tải việc của ngày mới
}

(async () => {
  try { S.me = await api.session(); } catch (e) { S.me = null; }
  if (S.me) start(); else { await loadLogin(); loginView(new URLSearchParams(location.search).get('u') || null); }
})();
export { fold };

/* 🔑 29/12 (Kha): lần đầu dùng sau cập nhật – NV / PG đặt mật khẩu 4 số riêng, lưu dùng về sau */
function datMk() {
  const app = document.getElementById('app') || document.body;
  app.innerHTML = `<div class="dmk-full"><section class="card"><div class="cb">
    <h2>🔑 Đặt mật khẩu riêng</h2>
    <p class="mut">Chào ${esc(S.me.ngan || S.me.ten)} 👋 Bạn đặt <b>mật khẩu 4 số</b> để dùng từ lần sau (không dùng 4543 chung nữa). Nhớ kỹ, quên thì báo Quản lý.</p>
    <input id="m1" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password" placeholder="Mật khẩu mới – 4 số">
    <input id="m2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password" placeholder="Nhập lại 4 số">
    <div class="mut sm" id="me" style="color:#b52b2b;min-height:18px"></div>
    <button class="btn wide" id="ms">Lưu và vào app</button></div></section></div>`;
  const e1 = app.querySelector('#m1'), e2 = app.querySelector('#m2'), er = app.querySelector('#me'), b = app.querySelector('#ms');
  e1.focus();
  b.onclick = async () => { const a = e1.value.trim(), c = e2.value.trim();
    if (!/^\d{4}$/.test(a)) return er.textContent = 'Mật khẩu phải đúng 4 chữ số';
    if (a === '4543') return er.textContent = 'Không dùng lại mật khẩu chung 4543';
    if (/^(\d)\1{3}$/.test(a) || a === '1234') return er.textContent = 'Mật khẩu dễ đoán quá, bạn chọn 4 số khác';
    if (a !== c) return er.textContent = 'Hai lần nhập không khớp';
    b.disabled = true; b.textContent = 'Đang lưu…';
    try { await api.changePw(a); toast('Đã lưu mật khẩu mới', 'ok'); start(); }
    catch (x) { b.disabled = false; b.textContent = 'Lưu và vào app'; er.textContent = errMsg(x); } };
  e2.onkeydown = ev => { if (ev.key === 'Enter') b.click(); };
}
