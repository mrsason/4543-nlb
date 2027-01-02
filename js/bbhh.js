/* 📦 Biên bản ghi nhận tình trạng hàng hóa (A4 ngang). Một bố cục duy nhất tính bằng mm → vẽ ra canvas (xem trước, in tại quầy) hoặc PDF,
   nên bản xem, bản in và PDF luôn giống nhau. B = { items:[{n,ma,q,mt,nn,xl,hd,nhd}], kho:{id,ten}, sbh:{id,ten} } */
import { lib, clean } from './baogia.js';

export const SIEU_THI = '4543 - ĐMX Hòa Khánh Bắc';
export const MAC_DINH = { nn: 'Lỗi do nhà sản xuất', xl: 'Chuyển trạng thái từ Mới sang Lỗi (Mới)' };
export const MO_TA = ['Không lên nguồn', 'Sọc màn hình', 'Không hoạt động', 'Móp méo', 'Trầy xước', 'Bể vỡ', 'Thiếu phụ kiện'];
export const MON = () => ({ n: '', ma: '', q: 1, mt: '', ...MAC_DINH, hd: '', nhd: '' });
const W = 297, H = 210, L = 15, R = W - 15, DAY = H - 12, PT = 25.4 / 72, KY = 44;   // mm; KY: chiều cao khối ký
const LOGO_URL = new URL('../icons/bbhh-logo.png', import.meta.url).href, LOGO_TL = 722 / 143;
const COT = [10, 66, 16, 46, 40, 43, 22, 24].reduce((a, w) => [...a, a[a.length - 1] + w], [L]);

/* chữ: dùng đúng bộ chữ của Báo giá cho cả màn hình lẫn PDF, để ngắt dòng giống nhau */
let CHU = null, IMG = null, G2 = null;
const tai = () => CHU ||= (async () => {
  const { FONTS } = await import('./vendor/baogia-font.js');
  await Promise.all([['normal', 'normal', 'Regular'], ['bold', 'normal', 'Bold'], ['normal', 'italic', 'Italic']].map(async ([weight, style, k]) =>
    document.fonts.add(await new FontFace('BBHH', `url(data:font/ttf;base64,${FONTS[k]})`, { weight, style }).load())));
  IMG = new Image(); IMG.src = LOGO_URL; await IMG.decode(); G2 = document.createElement('canvas').getContext('2d'); return FONTS;
})().catch(e => { CHU = null; throw e; });
const font = (f, z, k = 1) => `${f === 'italic' ? 'italic ' : f === 'bold' ? 'bold ' : ''}${z * k}px BBHH, "Times New Roman", serif`;
const rong = (s, f, z) => { G2.font = font(f, 100); return G2.measureText(s).width / 100 * z * PT; };
function ngat(s, w, f, z) { // ngắt dòng theo từ; từ dài quá ô (IMEI, mã) thì cắt giữa từ
  const out = []; for (const doan of String(s ?? '').split('\n')) { let d = '';
    for (let t of clean(doan).split(' ')) { if (d && rong(d + ' ' + t, f, z) <= w) { d += ' ' + t; continue; }
      if (d) out.push(d); while (rong(t, f, z) > w) { let n = t.length - 1; while (n > 1 && rong(t.slice(0, n), f, z) > w) n--; out.push(t.slice(0, n)); t = t.slice(n); } d = t; }
    if (d) out.push(d); }
  return out;
}

/* ---------- bố cục: trả về các trang, mỗi trang là danh sách nét vẽ ---------- */
function boCuc(B, { ngay, ql }) {
  const P = [[]]; let y = 15; const cur = () => P[P.length - 1];
  const chu = (s, x, yy, o = {}) => cur().push({ k: 't', s: String(s ?? ''), x, y: yy, f: o.f || 'normal', z: o.z || 12, a: o.a || 'left' });
  const o = (x, yy, w, h, nen) => cur().push({ k: 'r', x, y: yy, w, h, nen });
  const khoi = (ds, x, w, yy, h, a) => { const cao = ds.reduce((s, d) => s + d.z * .43, 0); let t = yy + (h - cao) / 2;   // nhiều dòng, canh giữa theo chiều cao ô
    for (const d of ds) { t += d.z * .43; chu(d.s, a === 'left' ? x + 2 : x + w / 2, t - d.z * .1, { ...d, a }); } };
  const dong = (s, w, f = 'normal', z = 11) => ngat(s, w - 4, f, z).map(t => ({ s: t, f, z }));

  cur().push({ k: 'i', x: L, y: y - 5, w: 48, h: 48 / LOGO_TL });
  chu(`Ngày lập: ${ngay}`, R, y + 1.2, { a: 'right' });
  chu('BIÊN BẢN GHI NHẬN TÌNH TRẠNG HÀNG HÓA', W / 2, y + 13, { f: 'bold', z: 17, a: 'center' }); y += 23;
  const X = [L, 104, 120, 152, 174];
  chu('Siêu thị:', X[0], y, { f: 'bold' }); chu(SIEU_THI, X[1], y, { f: 'bold' });
  for (const [l, nho, p] of [['Quản lý siêu thị:', '', ql], ['Nhân viên kho:', '', B.kho], ['Nhân viên sau bán hàng/Nhân viên giao hàng:', '(Nếu hàng giao tại nhà)', B.sbh]]) { y += 6.8;
    chu(l, X[0], y, { f: 'bold' }); if (nho) chu(nho, X[0], y + 4.8, { f: 'italic', z: 11 });
    chu('MSNV:', X[1], y); chu(p?.id || '………………', X[2], y); chu('Họ và tên:', X[3], y); chu(p?.ten || '………………………………………', X[4], y); }
  y += 13; chu('Chúng tôi cùng thống nhất ghi nhận tình trạng hàng hóa như sau:', L, y); y += 3.5;

  const dau = () => { const h1 = 11, h2 = 7, h = h1 + h2, c = (i, n = 1) => [COT[i], COT[i + n] - COT[i]];
    ['STT', 'Tên hàng hóa', 'Số lượng', 'Mô tả tình trạng hàng hóa', 'Nguyên nhân', 'Hướng đề nghị xử lý'].forEach((t, i) => { const [x, w] = c(i); o(x, y, w, h, 1); khoi(dong(t, w + 2, 'bold'), x, w, y, h, 'center'); });
    const [x, w] = c(6, 2); o(x, y, w, h1, 1); khoi([...dong('Hóa đơn xuất bán', w, 'bold', 10.5), ...dong('(nếu đã giao cho khách)', w + 3, 'italic', 9.5)], x, w, y, h1, 'center');
    ['Số', 'Ngày'].forEach((t, i) => { const [a, b] = c(6 + i); o(a, y + h1, b, h2, 1); khoi(dong(t, b, 'bold', 10.5), a, b, y + h1, h2, 'center'); }); y += h; };
  const sang = () => { P.push([]); y = 15; };
  dau();
  B.items.forEach((i, k) => { const c = [k + 1, null, i.q, i.mt, i.nn, i.xl, i.hd, i.nhd].map((s, n) => dong(Number.isNaN(s) ? '' : s, COT[n + 1] - COT[n]));
    c[1] = [...dong(i.n, COT[2] - COT[1], 'bold'), ...(clean(i.ma) ? dong('IMEI/Mã SP: ' + clean(i.ma), COT[2] - COT[1], 'normal', 10.5) : [])];
    const h = Math.max(13, ...c.map(d => d.reduce((s, x) => s + x.z * .43, 0) + 4));
    if (y + h + (k === B.items.length - 1 ? KY : 0) > DAY) { sang(); dau(); }   // món cuối luôn nằm cùng tờ với khối ký
    c.forEach((d, n) => { const x = COT[n], w = COT[n + 1] - x; o(x, y, w, h); khoi(d, x, w, y, h, n === 1 ? 'left' : 'center'); }); y += h; });

  const ky = [['NHÂN VIÊN KHO', B.kho?.ten], ['QUẢN LÝ SIÊU THỊ', ql.ten], ...(clean(B.sbh?.ten) ? [['NHÂN VIÊN SAU BÁN HÀNG/GIAO HÀNG', B.sbh.ten]] : [])];
  if (y + KY > DAY) sang(); y += 10;
  ky.forEach(([t, ten], i) => { const x = L + (R - L) * (2 * i + 1) / (2 * ky.length); chu(t, x, y, { f: 'bold', a: 'center' }); chu('(Ký, ghi rõ họ tên)', x, y + 5.2, { f: 'italic', z: 11, a: 'center' }); chu(ten || '', x, y + 33, { f: 'bold', a: 'center' }); });
  if (P.length > 1) P.forEach((p, i) => p.push({ k: 't', s: `Trang ${i + 1}/${P.length}`, x: R, y: H - 7, f: 'italic', z: 10, a: 'right' }));
  return P;
}

/* ---------- vẽ ---------- */
export async function taoTrang(B, tt, dpi = 200) { // → danh sách canvas, mỗi canvas 1 tờ A4 ngang
  await tai(); const m = dpi / 25.4;
  return boCuc(B, tt).map(p => { const c = document.createElement('canvas'); c.width = Math.round(W * m); c.height = Math.round(H * m); const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.lineWidth = .25 * m; g.strokeStyle = '#000';
    for (const e of p) { if (e.k === 'i') g.drawImage(IMG, e.x * m, e.y * m, e.w * m, e.h * m);
      else if (e.k === 'r') { if (e.nen) { g.fillStyle = '#ececec'; g.fillRect(e.x * m, e.y * m, e.w * m, e.h * m); } g.strokeRect(e.x * m, e.y * m, e.w * m, e.h * m); }
      else { g.fillStyle = '#000'; g.font = font(e.f, e.z * PT, m); g.textAlign = e.a; g.fillText(e.s, e.x * m, e.y * m); } }
    return c; });
}
export async function taoPdf(B, tt) {
  const [FONTS] = await Promise.all([tai(), lib('jspdf')]), d = new jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
  for (const [s, k] of [['normal', 'Regular'], ['bold', 'Bold'], ['italic', 'Italic']]) { d.addFileToVFS(k + '.ttf', FONTS[k]); d.addFont(k + '.ttf', 'S', s); }
  d.setProperties({ title: 'Biên bản ghi nhận tình trạng hàng hóa' }); d.setLineWidth(.25);
  boCuc(B, tt).forEach((p, n) => { if (n) d.addPage();
    for (const e of p) { if (e.k === 'i') d.addImage(IMG, 'PNG', e.x, e.y, e.w, e.h);
      else if (e.k === 'r') { d.setFillColor(236); d.rect(e.x, e.y, e.w, e.h, e.nen ? 'FD' : 'S'); }
      else { d.setFont('S', e.f); d.setFontSize(e.z); d.text(e.s, e.x, e.y, { align: e.a }); } } });
  return d.output('blob');
}
export function kiem(B) { // chỗ còn thiếu, kèm ô cần sửa
  const e = [], E = (t, s) => e.push({ t, s });
  if (!B.kho?.id) E('Chọn nhân viên kho', '#bb-kho');
  B.items.forEach((i, k) => { const n = B.items.length > 1 ? `Món ${k + 1}: ` : '', s = c => `[data-i="${k}"] [data-k=${c}]`;
    if (!clean(i.n)) E(n + 'gõ tên hàng hóa', s('n')); if (!(Number.isInteger(i.q) && i.q > 0)) E(n + 'gõ số lượng', s('q')); if (!clean(i.mt)) E(n + 'mô tả tình trạng', s('mt'));
    if (!clean(i.nn)) E(n + 'gõ nguyên nhân', s('nn')); if (!clean(i.xl)) E(n + 'gõ hướng xử lý', s('xl')); });
  return e;
}
