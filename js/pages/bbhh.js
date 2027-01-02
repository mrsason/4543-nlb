/* 📦 Biên bản tình trạng hàng hóa: nhân viên gõ tên hàng, số lượng, tình trạng → in tại quầy. Phần còn lại tự điền. Nháp lưu trên máy này. */
import { api } from '../api.js';
import { S, isQL } from '../state.js';
import { esc, toast, errMsg, confirmBox, sheet, vnDate } from '../ui.js';
import { theoDoi, tramChu } from '../inquay.js';
import { clean } from '../baogia.js';
import { SHOP } from '../config.js';
import * as G from '../bbhh.js';

const LS = () => 'dmx4543-bbhh|' + S.me.id;
const RONG = () => ({ items: [G.MON()], kho: null, sbh: { id: '', ten: '' }, xong: 0 });
const dmy = d => d.split('-').reverse().join('/');
const QL = () => { const t = S.staff.find(s => s.role === 'ql')?.ten; return { id: SHOP.sieuThi, ten: !t || /^quản lý/i.test(t) ? 'Nguyễn Quốc Kha' : t }; };
const TT = () => ({ ngay: dmy(vnDate()), ql: QL() });   // ngày lập luôn là ngày bấm in
let B = null, V = null, LAN = 0;
const q = s => V.querySelector(s);
const luu = () => { try { localStorage.setItem(LS(), JSON.stringify(B)); } catch (e) { /* đầy bộ nhớ: bỏ qua */ } };
const cao = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 3 + 'px'; };

export async function render(v) {
  v.innerHTML = ''; V = document.createElement('div'); V.className = 'bg'; v.append(V);
  try { B = JSON.parse(localStorage.getItem(LS())); } catch (e) { B = null; }
  if (!B?.items?.length || B.xong) B = RONG();   // in xong thì lần mở sau là biên bản mới
  B.items.forEach(i => { i.q ??= NaN; });
  if (!isQL()) B.kho = { id: S.me.id, ten: S.me.ten };   // người lập = tài khoản đang đăng nhập
  ve(); bind(); api.inTt(null).then(t => { const o = q('#bb-tram'); if (o) o.innerHTML = tramChu(t); }).catch(() => {});
}
const mon = (i, k) => { const sua = i.nn !== G.MAC_DINH.nn || i.xl !== G.MAC_DINH.xl || i.hd || i.nhd;
  return `<div class="bb-it" data-i="${k}"><div class="bb-h"><b>Món ${k + 1}</b>${B.items.length > 1 ? `<button class="x" data-a="xoa" aria-label="Xoá món ${k + 1}">×</button>` : ''}</div>
  <label class="fld">Tên hàng hóa<textarea data-k="n" rows="1" placeholder="VD: Nồi cơm Sunhouse 1.8 lít">${esc(i.n)}</textarea></label>
  <div class="bg-2 bb-2"><label class="fld">Số lượng<input data-k="q" inputmode="numeric" value="${Number.isFinite(i.q) ? i.q : ''}"></label><label class="fld">IMEI / mã sản phẩm (nếu có)<input data-k="ma" autocomplete="off" value="${esc(i.ma)}"></label></div>
  <label class="fld">Tình trạng hàng hóa<textarea data-k="mt" rows="1" placeholder="Bấm chọn bên dưới hoặc tự gõ">${esc(i.mt)}</textarea></label>
  <div class="chips">${G.MO_TA.map(t => `<button class="chip-b" data-mt="${t}">${t}</button>`).join('')}</div>
  <details class="bg-gc"${sua ? ' open' : ''}><summary><span>Mặc định: <b data-md>${esc(i.nn)}</b> · bấm để sửa</span></summary>
    <label class="fld">Nguyên nhân<textarea data-k="nn" rows="1">${esc(i.nn)}</textarea></label><label class="fld">Hướng đề nghị xử lý<textarea data-k="xl" rows="1">${esc(i.xl)}</textarea></label>
    <p class="mut sm">Hàng đã giao cho khách thì điền thêm:</p><div class="bg-2"><label class="fld">Số hóa đơn<input data-k="hd" autocomplete="off" value="${esc(i.hd)}"></label><label class="fld">Ngày hóa đơn<input data-k="nhd" autocomplete="off" placeholder="VD: 02/01/2027" value="${esc(i.nhd)}"></label></div></details></div>`; };
function ve() {
  const nv = S.staff.filter(s => s.role === 'nv');
  V.innerHTML = `<section class="card"><div class="band b"><span>1 · Hàng hóa bị lỗi</span></div>${B.items.map(mon).join('')}
    <div class="cb pp-act"><button class="btn ghost" data-them>+ Thêm món</button><button class="btn ghost danger" id="bb-moi">Làm mới</button></div></section>
  <section class="card"><div class="band g"><span>2 · Tự điền sẵn</span></div><div class="cb">
    <p class="bb-td">Ngày lập <b>${TT().ngay}</b><br>Nhân viên kho ${isQL() ? '' : `<b>${esc(B.kho.ten)}</b> · ${esc(B.kho.id)}`}</p>
    ${isQL() ? `<select id="bb-kho" aria-label="Nhân viên kho"><option value="">Chọn nhân viên kho</option>${nv.map(s => `<option value="${esc(s.id)}"${B.kho?.id === s.id ? ' selected' : ''}>${esc(s.ten)}</option>`).join('')}</select>` : ''}
    <details class="bg-gc bb-sb"${B.sbh.ten || B.sbh.id ? ' open' : ''}><summary>Hàng giao tại nhà? Thêm nhân viên giao hàng</summary><div class="bg-2"><label class="fld">Mã nhân viên<input data-s="id" inputmode="numeric" autocomplete="off" value="${esc(B.sbh.id)}"></label><label class="fld">Họ và tên<input data-s="ten" autocomplete="off" value="${esc(B.sbh.ten)}"></label></div></details></div></section>
  <section class="card pp-proof"><div class="band g"><span>3 · Bản in</span><small>Bấm để phóng to</small></div><button class="bb-pv" id="bb-pv" aria-label="Phóng to biên bản"></button>
    <div class="cb"><div id="bb-tram" class="pp-tram"></div><div id="bb-kq"></div></div></section>
  <div class="bg-bar" id="bb-bar"></div>`;
  V.querySelectorAll('textarea[rows="1"]').forEach(cao); capNhat();
}
let HEN = 0;
function capNhat() {
  luu(); const e = G.kiem(B);
  V.querySelectorAll('[data-i]').forEach(d => d.querySelectorAll('[data-k=n],[data-k=q],[data-k=mt],[data-k=nn],[data-k=xl]').forEach(o => { const i = B.items[d.dataset.i], k = o.dataset.k, trong = !o.value.trim(); o.classList.toggle('trong', trong); o.classList.toggle('loi', !trong && k === 'q' && !(i.q > 0)); }));
  q('#bb-bar').innerHTML = e.length ? `<button class="btn bg-loi bb-full" data-toi="${esc(e[0].s)}"><span>👉 ${esc(e[0].t[0].toUpperCase() + e[0].t.slice(1))}</span>${e.length > 1 ? `<small>còn ${e.length} chỗ</small>` : ''}</button>`
    : `<button class="btn bb-full" data-x="quay">🖨️ In tại quầy</button><button class="btn ghost" data-x="pdf">PDF</button>`;
  clearTimeout(HEN); HEN = setTimeout(xem, 250);
}
async function xem() { const lan = ++LAN, v = V;
  try { const t = await G.taoTrang(B, TT(), 130); if (lan !== LAN || !v.isConnected) return; q('#bb-pv').replaceChildren(...t); } catch (e) { console.error(e); if (v.isConnected) q('#bb-pv').textContent = errMsg(e); } }

async function inQuay(b) {
  b.disabled = true; const kq = q('#bb-kq'), luc = JSON.stringify(B); let ok = false;
  try { b.textContent = '⏳ Đang gửi…'; const t = (await G.taoTrang(B, TT())).map(c => c.toDataURL('image/jpeg', .85).split(',')[1]);
    const r = await api.inGui(`Biên bản hàng hóa · ${clean(B.items[0].n)}`.slice(0, 70), t);
    b.textContent = '⏳ Đang in…'; ok = await theoDoi(kq, r, t.length, 'Ra máy in thu ngân lấy giấy, ký tên rồi đưa Quản lý ký.') === 'xong';
    if (ok) { toast('Đã in xong', 'ok'); if (JSON.stringify(B) === luc) { B.xong = Date.now(); luu(); } }   // sửa trong lúc chờ in thì giữ nháp
  } catch (e) { toast(errMsg(e), 'err'); }
  if (b.isConnected) { b.disabled = false; b.textContent = ok ? '🖨️ In lại' : '🖨️ In tại quầy'; }
}
let URLC = null;
async function xuatPdf(b) {
  b.disabled = true; b.textContent = '⏳';
  try { const f = new File([await G.taoPdf(B, TT())], `Bien ban hang hoa ${TT().ngay.replaceAll('/', '-')}.pdf`, { type: 'application/pdf' }), o = q('#bb-kq'), share = navigator.canShare?.({ files: [f] });
    if (URLC) URL.revokeObjectURL(URLC); URLC = URL.createObjectURL(f);
    o.innerHTML = `<div class="pp-ok"><b>✅ ${esc(f.name)}</b><div class="pp-2b">${share ? '<button class="btn" data-share>📤 Gửi / In / Lưu</button>' : ''}<a class="btn ${share ? 'ghost' : ''}" href="${URLC}" download="${esc(f.name)}">⬇️ Tải PDF</a><a class="btn ghost" href="${URLC}" target="_blank" rel="noopener">👁️ Mở xem</a></div></div>`;
    o.querySelector('[data-share]')?.addEventListener('click', () => navigator.share({ files: [f], title: f.name }).catch(() => {})); o.scrollIntoView({ block: 'center' });
  } catch (e) { console.error(e); toast(errMsg(e), 'err'); }
  if (b.isConnected) { b.disabled = false; b.textContent = 'PDF'; }
}
function bind() {
  V.onclick = async e => { const T = s => e.target.closest(s); let t; const i = B.items[T('[data-i]')?.dataset.i];
    if (t = T('[data-mt]')) { const s = t.dataset.mt, c = clean(i.mt); if (!c.toLowerCase().includes(s.toLowerCase())) i.mt = c ? `${c}, ${s.toLowerCase()}` : s; const o = t.closest('[data-i]').querySelector('[data-k=mt]'); o.value = i.mt; cao(o); B.xong = 0; return capNhat(); }
    if (T('[data-them]')) { B.items.push(G.MON()); B.xong = 0; ve(); return [...V.querySelectorAll('[data-k=n]')].at(-1).focus(); }
    if (T('[data-a=xoa]')) { if (!clean(i.n) || await confirmBox(`Xoá ${esc(clean(i.n))}?`, 'Xoá')) { B.items.splice(B.items.indexOf(i), 1); B.xong = 0; ve(); } return; }
    if (T('#bb-moi')) { if (await confirmBox('Xoá hết để làm biên bản mới?', 'Làm mới')) { const k = B.kho; B = RONG(); B.kho = k; ve(); scrollTo(0, 0); } return; }
    if (t = T('[data-toi]')) { const o = q(t.dataset.toi); const d = o.closest('details'); if (d) d.open = true; o.scrollIntoView({ block: 'center' }); return o.focus({ preventScroll: true }); }
    if (t = T('[data-x]')) return t.dataset.x === 'pdf' ? xuatPdf(t) : inQuay(t);
    if (T('#bb-pv')) { const s = sheet('<div class="scroll bb-to"></div>', { title: 'Biên bản' }); s.el.firstChild.append(...await G.taoTrang(B, TT(), 130)); } };
  V.oninput = e => { const t = e.target, i = B.items[t.closest('[data-i]')?.dataset.i]; if (t.matches('textarea[rows="1"]')) cao(t);
    if (t.id === 'bb-kho') { const s = S.staff.find(x => x.id === t.value); B.kho = s ? { id: s.id, ten: s.ten } : null; }
    else if (t.dataset.s) B.sbh[t.dataset.s] = t.value.trim();
    else if (i && t.dataset.k) { i[t.dataset.k] = t.dataset.k === 'q' ? (/^\s*\d+\s*$/.test(t.value) ? +t.value : NaN) : t.value.replace(/\n/g, ' '); if (t.dataset.k === 'nn') t.closest('details').querySelector('[data-md]').textContent = t.value; }
    else return; B.xong = 0; capNhat(); };
  V.addEventListener('toggle', e => e.target.querySelectorAll?.('textarea').forEach(cao), true);
}
