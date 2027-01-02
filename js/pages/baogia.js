/* 🧾 Báo giá: file / chữ dán → kiểm lại → PDF + Excel theo mẫu của shop. Nháp và danh sách khách lưu trên máy này. */
import { api, isDemo } from '../api.js';
import { S, isQL } from '../state.js';
import { esc, seg, toast, errMsg, confirmBox, sheet } from '../ui.js';
import * as G from '../baogia.js';

const LS = 'dmx4543-baogia', LK = 'dmx4543-baogia-kh';
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* đầy bộ nhớ: bỏ qua */ } };
const RONG = () => ({ items: [], mode: null, vat: 'gom', cust: { n: '', t: '', a: '' }, warn: [], notes: [] });
const MAU = () => ({ mau: true, mode: 'total', vat: 'gom', warn: [], notes: [], cust: { n: 'CÔNG TY TNHH KHÁCH HÀNG MẪU', t: '0100000000', a: 'Khu công nghiệp Hòa Khánh, Phường Liên Chiểu, TP Đà Nẵng' },
  items: [{ n: 'Google Tivi 4K 55 inch (mẫu)', q: 1, p: 8500000, g: 'Máy hút bụi' }, { n: 'Nồi cơm điện tử 1.5 lít (mẫu)', q: 2, p: 3900000, g: 'Bếp điện từ đơn (2 cái)' }, { n: 'Tai nghe Bluetooth chụp tai (mẫu)', q: 3, p: 1650000, g: '' }] });
/* Thông tin bên bán: phần riêng (điện thoại, tài khoản, người liên hệ) lấy từ Cài đặt máy chủ settings.BAO_GIA, không để trong mã nguồn */
const CFG = () => ({ ten: 'CHI NHÁNH CÔNG TY CỔ PHẦN ĐẦU TƯ ĐIỆN MÁY XANH', dt: '', mst: '0303217354', lh: 'BP Quản lý', tk: '', nh: '',
  dk1: 'Giá trên đã bao gồm VAT, chưa bao gồm vật tư phát sinh (nếu có)', dk2: 'Thanh toán bằng chuyển khoản khi nhận hàng', dk3: 'Hàng hóa được bảo hành theo tiêu chuẩn nhà sản xuất và phân phối',
  dk4: 'Hàng hóa được giao tại 34 tỉnh thành, thời gian sau khi khách hàng thanh toán 8h làm việc của Điện Máy Xanh', ...(S.settings.BAO_GIA || {}) });

const O = [['dt', 'Điện thoại'], ['lh', 'Người liên hệ'], ['mst', 'Mã số thuế bên bán'], ['tk', 'Số tài khoản'], ['nh', 'Ngân hàng'], ['dk1', 'Điều khoản 1'], ['dk2', 'Điều khoản 2'], ['dk3', 'Điều khoản 3'], ['dk4', 'Điều khoản 4']];
let B = null, TAB = 'tay', HIST = [], KQ = null, V = null;
const luu = () => { if (!B.mau) put(LS + '|' + S.me.id, B); };
const nho = () => { HIST.push(structuredClone(B)); if (HIST.length > 20) HIST.shift(); KQ = null; };
const q = s => V.querySelector(s);

export async function render(v) {
  v.innerHTML = ''; V = document.createElement('div'); V.className = 'bg'; v.append(V);   // khung riêng: nút bấm không dính sang trang khác
  if (!B) { B = get(LS + '|' + S.me.id) || (isDemo ? MAU() : RONG()); B.items.forEach(i => { i.q ??= NaN; i.p ??= NaN; }); }
  ve(); bind(V);
}

/* ---------------- vẽ ---------------- */
function ve() {
  const co = B.items.length;
  V.innerHTML = `<div class="bg-b" id="bg-b"></div>
  <section class="card" id="bg-nhap"><div class="band b"><span>Bước 1 · Nhập món hàng</span>${co ? '<button class="bg-ht" data-xem>👀 Xem mẫu</button>' : ''}</div><div class="cb">
    ${co ? '' : '<p class="mut sm bg-c">Chọn 1 cách nhập. Chưa quen thì để nguyên <b>Gõ tay</b>.</p>'}${seg('bg', [['tay', 'Gõ tay'], ['file', 'File Excel'], ['chu', 'Dán chữ']], TAB)}
    ${co ? '' : huongDan(TAB)}
    ${TAB === 'tay' ? `<button class="btn wide" data-them>${co ? '+ Thêm món' : '✍️ Nhập món đầu tiên'}</button>` : TAB === 'file' ? `<label class="pick" id="bg-drop">📄 Chọn file Excel<small>Tự nhận tên, số lượng, giá, khuyến mãi và hình · .xlsx .xls .csv</small><input type="file" id="bg-f" accept=".xlsx,.xls,.xlsm,.csv" hidden></label>
      <button class="link-btn" id="bg-tai">Chưa có file? Tải file mẫu về điền</button>`
    : `<textarea id="bg-t" rows="4" placeholder="Mỗi dòng 1 món:&#10;Nồi cơm Sunhouse SHD8823 | 2 | 1955000 | Bếp từ"></textarea><p class="mut sm bg-h">Thứ tự: tên | số lượng | giá | quà tặng. Chép thẳng từ bảng Excel cũng được.</p><button class="btn wide" id="bg-dua">Đưa vào danh sách</button>`}
  </div></section>
  ${co ? `<section class="card"><div class="band p"><span>Bước 1 · ${co} món đã nhập</span><button class="bg-ht" id="bg-ht" hidden>↶ Hoàn tác</button></div><div class="cb">
    ${B.mau ? '<p class="bg-note">Đang hiện 3 món mẫu, tự thay khi nhập file.</p>' : ''}
    <div id="bg-mode"></div><div id="bg-vat"></div>
    ${B.notes.length ? `<details class="bg-gc"><summary>💬 File có ${B.notes.length} ghi chú của khách / shop</summary>${B.notes.map(n => `<div><b>${esc(n.sp || 'Ô ' + n.o)}</b>${esc(n.t)}</div>`).join('')}</details>` : ''}
    <div id="bg-w"></div></div>
    <div class="bg-ls">${B.items.map(mon).join('')}</div>
    <div class="cb pp-act"><button class="btn ghost" data-them>+ Thêm món</button><button class="btn ghost danger" id="bg-moi">Làm mới</button></div></section>` : ''}
  <section class="card" id="bg-k"><div class="band g"><span>Bước 2 · Công ty khách</span></div><div class="cb">
    ${(get(LK) || []).length ? `<div class="chips bg-kh">${get(LK).slice(0, 6).map((c, i) => `<button class="chip-b" data-kh="${i}">${esc(gon(c.n))}</button>`).join('')}</div>` : ''}
    <label class="fld">Dán cả khối vào đây, app tự tách xuống 3 ô dưới<textarea id="bg-kd" rows="3" placeholder="VD: CÔNG TY TNHH ABC&#10;MST: 0400000000&#10;Địa chỉ: 12 Nguyễn Văn Linh, Đà Nẵng"></textarea></label>
    <label class="fld">Tên công ty<textarea id="bg-cn" data-c="n" rows="1">${esc(B.cust.n)}</textarea></label>
    <label class="fld">Mã số thuế<input id="bg-ct" data-c="t" inputmode="numeric" autocomplete="off" value="${esc(B.cust.t)}"></label>
    <label class="fld">Địa chỉ<textarea id="bg-ca" data-c="a" rows="1">${esc(B.cust.a)}</textarea></label></div></section>
  ${co ? `<section class="card pp-proof" id="bg-x"><div class="band g"><span>Bước 3 · Xem lại rồi xuất</span><small>Bấm để phóng to</small></div><button class="bg-pv" id="bg-pv" aria-label="Phóng to báo giá"><span class="bg-a4"></span></button></section>` : ''}
  ${isQL() ? `<details class="card bg-cf"${CFG().dt ? '' : ' open'}><summary>⚙️ Thông tin in trên báo giá</summary><div class="cb"><p class="mut sm">Chỉ quản lý sửa được. Lưu xong áp dụng cho mọi tài khoản. Chữ về VAT ở Điều khoản 1 tự đổi theo lựa chọn khi lập báo giá.</p>
    ${O.map(([k, l]) => `<label class="fld">${l}<input data-cf="${k}" value="${esc(CFG()[k])}"></label>`).join('')}<button class="btn wide" id="bg-cfl">Lưu thông tin</button></div></details>` : ''}
  <div id="bg-kq"></div>
  ${co ? '<div class="bg-bar" id="bg-bar"></div>' : ''}
  <input type="file" id="bg-img" accept="image/*" hidden>`;
  V.querySelectorAll('textarea[rows="1"]').forEach(cao); capNhat();
}
const gon = n => n.replace(/^công ty\s*(tnhh|cổ phần|cp)?\s*(mtv|một thành viên)?\s*/i, '') || n;
const cao = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 3 + 'px'; };
const mon = (i, k) => `<div class="bg-it" data-i="${k}"><button class="bg-im" data-a="img" aria-label="Hình món ${k + 1}"${i.img ? ` style="background-image:url(${i.img.d})"` : ''}>${i.img ? '' : '+ Hình'}</button>
  <div class="bg-m"><textarea data-k="n" rows="1" aria-label="Tên món ${k + 1}" placeholder="VD: Nồi cơm Sunhouse 1.5 lít">${esc(i.n)}</textarea></div><button class="x" data-a="xoa" aria-label="Xoá món ${k + 1}">×</button>
  <div class="bg-2"><label>Số lượng<input data-k="q" inputmode="numeric" placeholder="VD: 2" value="${Number.isFinite(i.q) ? i.q : ''}"></label><label><span class="bg-lb"></span><input data-k="p" inputmode="numeric" placeholder="VD: 1.950.000" value="${G.tien(i.p)}"></label></div>
  <label class="bg-g">Quà tặng<textarea data-k="g" rows="1" placeholder="Không có thì để trống">${esc(i.g)}</textarea></label><div class="bg-tt"></div></div>`;

/* thanh 3 bước: xong thì ✓, bước đang làm thì tô đậm kèm 1 câu chỉ việc */
function buoc() {
  const loi = G.kiem(B).e, mon = !B.items.length || loi.some(x => x.s !== '#bg-cn' && x.s !== '#bg-ct'), nay = mon ? 1 : loi.length ? 2 : 3;
  const viec = { 1: B.items.length ? 'Gõ cho đủ các ô màu vàng của từng món.' : TAB === 'tay' ? 'Nhìn hình mẫu, rồi bấm nút xanh <b>Nhập món đầu tiên</b> bên dưới.' : TAB === 'file' ? 'Nhìn hình mẫu, rồi bấm <b>Chọn file Excel</b>.' : 'Nhìn hình mẫu, dán chữ vào ô, rồi bấm <b>Đưa vào danh sách</b>.',
    2: 'Dán hoặc gõ tên công ty khách, mã số thuế, địa chỉ.', 3: 'Xem lại tờ báo giá, đúng rồi thì bấm <b>Xuất PDF</b>.' }[nay];
  q('#bg-b').innerHTML = `<div>${[['Món hàng', '#bg-nhap'], ['Công ty khách', '#bg-k'], ['Xuất file', '#bg-x']].map(([t, s], i) => `<button data-toi="${s}" class="${i + 1 < nay ? 'xong' : i + 1 === nay ? 'nay' : ''}"${i + 1 === nay ? ' aria-current="step"' : ''}><i>${i + 1 < nay ? '✓' : i + 1}</i>${t}</button>`).join('')}</div><p>👉 ${viec}</p>`;
}
/* cập nhật phần tính toán, không vẽ lại ô đang gõ */
function capNhat() {
  luu(); buoc(); if (!B.items.length || !q('#bg-mode')) return; q('#bg-ht').hidden = !HIST.length;
  const { e, w } = G.kiem(B); if (!CFG().dt || !CFG().tk) e.push({ t: isQL() ? 'Điền thông tin cửa hàng' : 'Quản lý chưa điền thông tin cửa hàng', s: isQL() ? '.bg-cf' : '#bg-bar' });
  const nhieu = B.items.some(i => i.q > 1), biet = B.mode || !nhieu;
  const x = B.items.find(i => i.q > 1 && G.dung.p(i));
  q('#bg-mode').innerHTML = !nhieu ? '' : `<div class="bg-md${B.mode ? '' : ' can'}"><b>Giá đã gõ là giá 1 cái hay giá tất cả?</b><div class="bg-2">
    <button data-md="unit" aria-pressed="${B.mode === 'unit'}"><b>Giá 1 cái</b>${x ? `<small>${x.q} cái thành ${G.tien(x.p * x.q)}đ</small>` : ''}</button>
    <button data-md="total" aria-pressed="${B.mode === 'total'}"><b>Giá tất cả</b>${x ? `<small>mỗi cái ${G.tien(x.p / x.q)}đ</small>` : ''}</button></div>
    ${x ? `<small class="mut">Ví dụ: ${esc(x.n)}, số lượng ${x.q}, giá ghi ${G.tien(x.p)}đ</small>` : ''}</div>`;
  const vat = (k, t, n) => `<button data-vat="${k}" aria-pressed="${G.chuaVat(B) === (k === 'chua')}"><b>${t}</b><small>${n}</small></button>`;
  q('#bg-vat').innerHTML = `<div class="bg-md"><b>Giá đã gõ có thuế VAT ${G.VAT}% chưa?</b><div class="bg-2">${vat('gom', 'Đã gồm VAT', 'Báo giá ghi "đã gồm VAT"')}${vat('chua', 'Chưa gồm VAT', 'Báo giá ghi "chưa gồm VAT"')}</div><small class="mut">Không rõ thì hỏi Quản lý trước khi gửi khách.</small></div>`;
  q('#bg-w').innerHTML = [...(B.warn || []), ...w].map(t => `<p class="bg-wn">${esc(t)}</p>`).join('');
  V.querySelectorAll('.bg-it').forEach((d, k) => { const i = B.items[k], ok = G.dung.q(i) && G.dung.p(i);
    d.querySelector('.bg-lb').textContent = B.mode === 'total' && i.q > 1 ? `Giá của cả ${i.q} cái` : !biet && i.q > 1 ? 'Giá' : 'Giá 1 cái';
    for (const [k, dung] of [['n', G.clean(i.n)], ['q', G.dung.q(i)], ['p', G.dung.p(i)]]) { const o = d.querySelector(`[data-k=${k}]`), trong = !o.value.trim(); o.classList.toggle('trong', trong); o.classList.toggle('loi', !dung && !trong); }   // ô còn trống: vàng, gõ sai: đỏ
    d.querySelector('.bg-tt').textContent = ok && biet && i.q > 1 ? `${i.q} × ${G.tien(G.donGia(B, i))}đ = ${G.tien(G.thanhTien(B, i))}đ` : ''; });
  q('#bg-pv .bg-a4').innerHTML = to(biet); tiLe(q('#bg-pv'));
  q('#bg-bar').innerHTML = `<div><small>${biet && !e.length ? `SL ${B.items.reduce((a, i) => a + i.q, 0)} · ${G.chuaVat(B) ? 'chưa' : 'đã'} gồm VAT` : biet ? 'Tạm tính' : 'Tổng cộng'}</small><b>${biet && Number.isFinite(G.tong(B)) ? G.tien(G.tong(B)) + 'đ' : '…'}</b></div>
    ${e.length ? `<button class="btn bg-loi" data-toi="${esc(e[0].s)}"><span>👉 ${esc(e[0].t)}</span>${e.length > 1 ? `<small>còn ${e.length} chỗ</small>` : ''}</button>` : `<button class="btn ghost" data-x="xlsx">Excel</button><button class="btn" data-x="pdf">Xuất PDF</button>`}`;
  if (!KQ) q('#bg-kq').innerHTML = '';
}
/* hình minh họa: cùng số, cùng màu = nhập ở đâu thì ra chỗ đó trên báo giá */
function huongDan(tab) {
  const s = n => `<i class="s${n}">${n}</i>`, TEN = 'Nồi cơm 1.5 lít', GIA = '1.950.000', QUA = 'Bếp từ đơn';
  const nhap = { tay: `<div class="hd-f"><span class="c1"><small>${s(1)} Tên sản phẩm</small>${TEN}</span><span class="c2"><small>${s(2)} Số lượng</small>2<em>mua mấy cái</em></span><span class="c3"><small>${s(3)} Giá 1 cái</small>${GIA}<em>đừng nhân số lượng</em></span><span class="c4"><small>${s(4)} Quà tặng</small>${QUA}<em>không có thì bỏ trống</em></span></div>`,
    file: `<div class="hd-x">${[['Tên sản phẩm', TEN], ['Số lượng', 2], ['Đơn giá', GIA], ['Khuyến mãi', QUA]].map(([h, x], n) => `<span class="c${n + 1}"><b>${s(n + 1)} ${h}</b>${x}</span>`).join('')}</div>`,
    chu: `<div class="hd-d">${[TEN, 2, GIA, QUA].map((x, n) => `<span class="c${n + 1}">${s(n + 1)} ${x}</span>`).join('<b>|</b>')}</div>` }[tab];
  const noi = { tay: 'Mỗi món gõ 4 ô như hình này', file: 'File Excel có 4 cột, dòng đầu là tiêu đề', chu: 'Mỗi món 1 dòng, cách nhau bằng dấu |' }[tab];
  return `<div class="bg-hd" role="img" aria-label="Minh họa: tên, số lượng, giá, quà tặng nhập vào sẽ ra đúng chỗ trên báo giá"><p>${noi}</p>${nhap}<p>⬇️ Khách sẽ thấy như vầy</p>
    <div class="hd-o"><b>Tên sản phẩm</b><b>SL</b><b>Đơn giá</b><b>Thành tiền</b><span>${s(1)} <b>${TEN}</b><br>${s(4)} <em>Quà tặng: ${QUA}</em></span><span>${s(2)}<br>2</span><span>${s(3)}<br>${GIA}</span><span class="tu"><small>app tự tính</small>3.900.000</span></div>
    <p class="nh">Giá gõ <b>1950000</b>, <b>1950k</b> hay <b>1tr95</b> đều được.</p></div>`;
}
/* tờ báo giá, dựng ở bề rộng A4 thật rồi thu nhỏ */
function to(biet) {
  const c = CFG(), k = B.cust, pic = B.items.some(i => i.img), m = v => biet && Number.isFinite(v) ? G.tien(v) : '';
  return `<span class="t"><span class="h"><span><b class="l">${esc(c.ten)}</b>Điện thoại: ${esc(c.dt)}<br>Mã số thuế: ${esc(c.mst)}</span><img src="${G.LOGO_URL}" alt=""></span>
  <span class="bgb w">Kính gửi Quý khách:</span><span class="kh"><i>Đơn vị:</i><b>${esc(k.n)}</b><i>Ngày báo giá:</i><i>Địa chỉ:</i><b>${esc(k.a)}</b><i>Hiệu lực đến:</i><i>Mã số thuế:</i><b>${esc(k.t)}</b></span>
  <span class="r bgh"><b>STT</b><b>TÊN SẢN PHẨM</b><b>SỐ LƯỢNG</b><b>ĐƠN GIÁ (VNĐ)</b><b>THÀNH TIỀN (VNĐ)</b></span>
  ${B.items.map((i, n) => `<span class="r${pic ? ' p' : ''}"><b>${n + 1}</b><b class="n">${pic ? `<span class="im">${i.img ? `<img src="${i.img.d}" alt="">` : ''}</span>` : ''}<span>${esc(i.n)}${i.g ? `<em>Quà tặng: ${esc(i.g)}</em>` : ''}</span></b><b>${Number.isFinite(i.q) ? i.q : ''}</b><b>${m(G.donGia(B, i))}</b><b class="e">${m(G.thanhTien(B, i))}</b></span>`).join('')}
  <span class="r tg"><b>${G.nhanTong(B)}</b><b class="e">${m(G.tong(B))}</b></span><span class="bgb">Các điều khoản lưu ý:</span><span class="dk">${G.dieuKhoan(B, c).map((d, n) => `${n + 1}. ${esc(d)}`).join('<br>')}</span>
  <span class="lh">Nếu quý khách cần hỗ trợ thêm thông tin, vui lòng liên hệ với ${esc(c.lh)}<br>Số điện thoại: ${esc(c.dt)}<br>Số tài khoản Công Ty Cổ Phần Đầu Tư Điện Máy Xanh: ${esc(c.tk)}<br>Ngân hàng: ${esc(c.nh)}</span>
  <span class="lh"><b><em>Cảm ơn Quý Khách đã cộng tác với Điện Máy Xanh.</em></b><br>Đại diện cửa hàng ký đóng dấu:</span></span>`;
}
function tiLe(o) { const a = o?.querySelector('.bg-a4'); if (!a) return; const s = getComputedStyle(o), k = (o.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)) / 794; a.style.transform = `scale(${k})`; a.style.marginBottom = `${a.offsetHeight * (k - 1)}px`; }
addEventListener('resize', () => V?.isConnected && tiLe(V.querySelector('#bg-pv')));

/* ---------------- nhập ---------------- */
function nhan(r, tu) { nho(); const kh = B.mau ? RONG().cust : B.cust;
  B = { items: r.items.map(({ row, ...x }) => x), mode: r.mode, vat: B.vat, cust: kh, warn: r.warn, notes: r.notes }; ve(); toast(`Đã đọc ${B.items.length} món từ ${tu}`, 'ok');
  q('#bg-mode').closest('.card').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
async function docF(f) { if (!f) return; const p = q('#bg-drop'); if (p) p.firstChild.textContent = '⏳ Đang đọc file…';
  try { nhan(await G.docFile(f), 'file'); } catch (e) { toast(errMsg(e), 'err'); if (p?.isConnected) p.firstChild.textContent = '📄 Chọn file Excel'; } }

/* ---------------- xuất ---------------- */
function ketQua(f) {
  if (KQ?.url) URL.revokeObjectURL(KQ.url); const url = URL.createObjectURL(f); KQ = { f, url };
  const share = navigator.canShare && navigator.canShare({ files: [f] }), o = q('#bg-kq');
  o.innerHTML = `<div class="pp-ok bg-ok"><b>✅ ${esc(f.name)}</b><p class="mut sm">👉 ${share ? 'Bấm <b>Gửi</b>, rồi chọn Zalo hoặc nơi muốn gửi.' : 'Bấm <b>Tải về</b>, rồi gửi file cho khách.'}</p><div class="pp-2b">${share ? '<button class="btn" data-share>📤 Gửi / In / Lưu</button>' : ''}<a class="btn ${share ? 'ghost' : ''}" href="${url}" download="${esc(f.name)}">⬇️ Tải về</a>${f.type.includes('pdf') ? `<a class="btn ghost bg-mo" href="${url}" target="_blank" rel="noopener">👁️ Mở xem</a>` : ''}</div></div>`;
  o.scrollIntoView({ block: 'center' });
}
async function xuat(kieu, b) {
  const t = b.textContent; b.disabled = true; b.textContent = 'Đang tạo…';
  try {
    const bl = await (kieu === 'pdf' ? G.taoPdf : G.taoExcel)(B, CFG());
    if (!B.mau) put(LK, [{ ...B.cust }, ...(get(LK) || []).filter(c => G.plain(c.n) !== G.plain(B.cust.n))].slice(0, 60));
    ketQua(new File([bl], G.tenFile(B) + '.' + kieu, { type: bl.type || 'application/pdf' }));
  } catch (e) { console.error(e); toast(errMsg(e), 'err'); }
  b.disabled = false; b.textContent = t;
}

function tachKhach(t, them) { // them: chỉ điền ô tìm thấy, giữ nguyên ô khác
  const c = G.parseCust(t.value); B.cust = them ? { n: c.n || B.cust.n, t: c.t || B.cust.t, a: c.a || B.cust.a } : c;
  ['n', 't', 'a'].forEach(k => { const o = q(`[data-c=${k}]`); o.value = B.cust[k]; if (k !== 't') cao(o); }); t.value = ''; toast('Đã tách thông tin công ty', 'ok');
}
let anhCho = 0;
function bind(v) {
  v.onclick = async e => { const T = s => e.target.closest(s); let t;
    if (t = T('[data-seg] button')) { TAB = t.dataset.v; return ve(); }
    if (T('#bg-dua')) { try { return nhan(G.docChu(q('#bg-t').value), 'chữ dán'); } catch (x) { return toast(q('#bg-t').value.trim() ? errMsg(x) : 'Chưa dán nội dung', 'err'); } }
    if (T('#bg-tai')) { try { return ketQua(new File([await G.fileMau()], 'Mau_nhap_san_pham.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); } catch (x) { return toast(errMsg(x), 'err'); } }
    if (t = T('[data-md]')) { nho(); B.mode = t.dataset.md; return capNhat(); }
    if (t = T('[data-vat]')) { nho(); B.vat = t.dataset.vat; return capNhat(); }
    if (T('#bg-ht')) { B = HIST.pop(); KQ = null; ve(); return toast('Đã hoàn tác'); }
    if (T('[data-xem]')) return sheet(`<div class="scroll">${huongDan(TAB)}</div>`, { title: 'Nhập sao cho đúng' });
    if (T('[data-them]')) { nho(); B.mau = false; if (!B.items.length) B.mode = 'unit'; B.items.push({ n: '', q: 1, p: NaN, g: '' }); ve(); return q('.bg-it:last-child [data-k=n]').focus(); }
    if (T('#bg-moi')) { if (await confirmBox('Xoá danh sách và khách đang nhập để làm báo giá mới?', 'Làm mới')) { nho(); B = RONG(); put(LS + '|' + S.me.id, B); ve(); scrollTo(0, 0); } return; }
    if (t = T('[data-a=xoa]')) { nho(); B.mau = false; B.items.splice(+t.closest('[data-i]').dataset.i, 1); ve(); return toast('Đã xoá 1 món. Bấm Hoàn tác nếu lỡ tay'); }
    if (t = T('[data-a=img]')) { anhCho = +t.closest('[data-i]').dataset.i; return q('#bg-img').click(); }
    if (t = T('[data-kh]')) { B.cust = { ...get(LK)[+t.dataset.kh] }; KQ = null; return ve(); }
    if (t = T('#bg-cfl')) { const c = { ...(S.settings.BAO_GIA || {}) }; V.querySelectorAll('[data-cf]').forEach(i => c[i.dataset.cf] = G.clean(i.value)); t.disabled = true;
      try { await api.setSetting('BAO_GIA', c); S.settings.BAO_GIA = c; KQ = null; ve(); toast('Đã lưu thông tin báo giá', 'ok'); } catch (x) { toast(errMsg(x), 'err'); t.disabled = false; } return; }
    if (t = T('[data-toi]')) { const o = q(t.dataset.toi); if (!o) return; if (o.matches('details')) o.open = true; o.scrollIntoView({ block: 'center' }); if (o.matches('input,textarea')) o.focus({ preventScroll: true }); o.classList.remove('nhay'); void o.offsetWidth; o.classList.add('nhay'); return; }
    if (t = T('[data-x]')) return xuat(t.dataset.x, t);
    if (T('[data-share]')) return navigator.share({ files: [KQ.f], title: KQ.f.name }).catch(() => {});
    if (T('#bg-pv')) { const s = sheet(`<div class="scroll bg-to"><span class="bg-a4">${q('#bg-pv .bg-a4').innerHTML}</span></div>`, { title: 'Báo giá' }); return s; }
  };
  v.oninput = e => { const t = e.target, i = B.items[t.closest('[data-i]')?.dataset.i]; if (t.matches('textarea[rows="1"]')) cao(t); KQ = null;
    if (t.id === 'bg-kd') { if (!/\n/.test(t.value.trim())) return; tachKhach(t); }
    else if (t.dataset.c) B.cust[t.dataset.c] = t.dataset.c === 't' ? t.value.trim() : t.value.replace(/\n/g, ' ');
    else if (i && t.dataset.k) i[t.dataset.k] = /[qp]/.test(t.dataset.k) ? G.num(t.value) : t.value.replace(/\n/g, ' '); else return;
    if (B.mau && i) B.mau = false; capNhat(); };
  v.onfocusin = e => { if (e.target.dataset?.k && e.target.dataset.moc !== '1') { e.target.dataset.moc = '1'; nho(); } };
  v.addEventListener('focusin', v.onfocusin);
  v.onchange = async e => { const t = e.target;
    if (t.id === 'bg-kd' && t.value.trim()) { KQ = null; tachKhach(t, true); return capNhat(); }   // dán 1 dòng: tách khi rời ô
    if (t.id === 'bg-f') { const f = t.files[0]; t.value = ''; return docF(f); }
    if (t.id === 'bg-img') { const f = t.files[0]; t.value = ''; if (!f) return; const im = await G.shrink(f); if (!im) return toast('Không đọc được hình này', 'err'); nho(); B.items[anhCho].img = im; return ve(); }
    if (t.dataset.k === 'p') { const i = B.items[t.closest('[data-i]').dataset.i]; if (G.dung.p(i)) t.value = G.tien(i.p); } };
  v.ondragover = e => { if (q('#bg-nhap')) e.preventDefault(); }; v.ondrop = e => { if (!q('#bg-nhap') || !e.dataTransfer.files[0]) return; e.preventDefault(); docF(e.dataTransfer.files[0]); };
}
