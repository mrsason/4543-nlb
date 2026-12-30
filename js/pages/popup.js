/* 🏷️ In Popup giá: nhập từ ẢNH (AI đọc tên, giá chưa giảm, giá giảm) hoặc FILE EXCEL → in A5 / A6 trên giấy A4.
   Danh sách lưu trên máy (localStorage), không lưu lên máy chủ. */
import { api } from '../api.js';
import { esc, fmt, fold, seg, toast, errMsg, empty } from '../ui.js';
import { toB64 } from '../so-nhap.js';

const LS = 'dmx4543-popup';
const D = { title: 'GIÁ SỐC CUỐI TUẦN', time: '', store: 'Điện Máy Xanh 251 Nguyễn Lương Bằng', size: 'a5', mau: 'trang', items: [] };
let P = (() => { try { return { ...D, ...JSON.parse(localStorage.getItem(LS) || '{}') }; } catch (e) { return { ...D }; } })();
if (!P.bw) { P.mau = 'trang'; P.bw = 1; }   /* 30/12: mặc định in đen trắng */
let TAB = 'anh', uid = Date.now();
const CHU0 = '<div style="font-size:1.5em"><b>MUA 1 TẶNG 1</b></div><div>Áp dụng phụ kiện chính hãng</div><div style="color:#e30019"><b>Hỏi nhân viên để nhận quà</b></div>';
const save = () => { try { localStorage.setItem(LS, JSON.stringify(P)); } catch (e) { /* */ } };
const vnd = n => n ? Math.round(n).toLocaleString('vi-VN') + '<span class="d">₫</span>' : '';
const tien = v => { if (v == null || v === '') return 0; if (typeof v === 'number') return Math.round(v > 0 && v < 1000 ? v * 1e6 : v);
  const s = String(v).toLowerCase(); const m = s.match(/(\d+(?:[.,]\d+)?)\s*(tr|triệu|trieu)/); if (m) return Math.round(parseFloat(m[1].replace(',', '.')) * 1e6);
  const d = s.replace(/[.,]\d{1,2}\s*(đ|₫|vnd)?$/, '').replace(/\D/g, ''); return d ? +d : 0; };
const mk = o => { const it = { id: uid++, on: true, sl: 1, ten: '', goc: 0, giam: 0, qua: '', ...o }; it.goc = tien(it.goc); it.giam = tien(it.giam);
  if (!it.giam && it.goc) [it.giam, it.goc] = [it.goc, 0]; if (it.goc && it.goc < it.giam) [it.goc, it.giam] = [it.giam, it.goc]; return it; };
const SAMPLE = [{ ten: 'Smart Tivi Samsung 4K 55 inch UA55DU7000', goc: 16990000, giam: 11490000, qua: 'Tặng loa thanh' }];
/* 30/12: mỗi đợt in xong → xoá danh sách cũ, chỉ để 1 popup mẫu */
const donDep = () => { P.items = SAMPLE.map(mk); P.mau1 = true; P.daXem = false; P.xong = 0; P.chu = null; P.sua = null; save(); };
/* chữ tự nhập: chỉ giữ dòng, đậm, màu, cỡ chữ, căn lề */
function sach(html) {
  const t = document.createElement('div'); t.innerHTML = html || '';
  const walk = (n, out) => { for (const c of [...n.childNodes]) {
    if (c.nodeType === 3) { out.appendChild(document.createTextNode(c.textContent)); continue; } if (c.nodeType !== 1) continue;
    const tg = c.tagName.toLowerCase(); let e;
    if (tg === 'br') { out.appendChild(document.createElement('br')); continue; }
    if (tg === 'div' || tg === 'p') e = document.createElement('div'); else if (tg === 'b' || tg === 'strong') e = document.createElement('b'); else e = document.createElement('span');
    const st = c.style || {}; const col = c.getAttribute('color') || st.color; if (col) e.style.color = col;
    if (st.fontSize && /em$/.test(st.fontSize)) e.style.fontSize = st.fontSize; if (e.tagName === 'DIV' && st.textAlign) e.style.textAlign = st.textAlign;
    if (st.fontWeight && +st.fontWeight >= 600 || st.fontWeight === 'bold') e.style.fontWeight = '800';
    walk(c, e); out.appendChild(e); } return out; };
  return walk(t, document.createElement('div')).innerHTML;
}

export async function render(v) {
  if (P.xong) donDep();
  if (!P.items.length && !P.daXem) { P.items = SAMPLE.map(mk); P.mau1 = true; }
  const n = P.items.filter(i => i.on).reduce((a, i) => a + i.sl, 0), per = P.size === 'a6' ? 4 : 2;
  let h = `<section class="card"><div class="band b"><span>1 · Nhập sản phẩm</span></div><div class="cb">
    ${seg('pp', [['anh', '📷 Từ ảnh'], ['xl', '📄 Excel'], ['chu', '✍️ Tự nhập chữ']], TAB)}
    ${TAB === 'chu' ? chuEd() : TAB === 'anh' ? `<label class="pick">📷 Chụp / chọn ảnh bảng giá, tờ khuyến mãi<small>AI đọc tên sản phẩm, giá chưa giảm, giá giảm · chọn được nhiều ảnh</small><input type="file" id="pa" accept="image/*" multiple hidden></label>`
      : `<label class="pick">📄 Chọn file Excel / CSV<small>Cần cột Tên sản phẩm, Giá chưa giảm (giá gốc), Giá giảm · app tự nhận cột</small><input type="file" id="px" accept=".xlsx,.xls,.csv" hidden></label>`}
    <div id="pst" class="mut sm"></div></div></section>
  <section class="card"><div class="band b"><span>2 · Thiết lập</span></div><div class="cb pp-set">
    <label class="fld">Tiêu đề <small class="mut">(gõ tay hoặc chọn mẫu)</small><div class="pp-tit"><input id="pt" maxlength="40" value="${esc(P.title)}" placeholder="Gõ tiêu đề…"><select id="pts" aria-label="Chọn tiêu đề mẫu"><option value="">Mẫu ▾</option>${['GIÁ SỐC CUỐI TUẦN', 'GIỜ VÀNG GIÁ SỐC', 'XẢ KHO GIÁ TỐT', 'NGÀY ĐÔI 12.12', 'MỪNG GIÁNG SINH', 'ĐÓN TẾT GIÁ TỐT'].map(t => `<option>${t}</option>`).join('')}</select></div></label>
    <label class="fld">Ghi chú in trên popup <small class="mut">(gõ tay, để trống nếu không in)</small><input id="pgc" maxlength="60" value="${esc(P.gc || '')}" placeholder="VD: Số lượng có hạn · Trả chậm 0%"></label>
    <label class="fld">Thời gian áp dụng <small class="mut">(để trống nếu không in)</small><input id="ptm" maxlength="60" value="${esc(P.time)}" placeholder="VD: 19/12 – 21/12/2026"></label>
    <div class="pp-row"><div><b>Khổ in</b>${seg('ps', [['a5', 'A5 · 2/A4'], ['a6', 'A6 · 4/A4']], P.size)}</div>
      <div><b>Màu</b>${seg('pm', [['trang', '⚫ Đen trắng'], ['xanh', '🔵 Xanh'], ['do', '🔴 Đỏ']], P.mau)}</div></div></div></section>
  <section class="card"><div class="band p"><span>3 · Danh sách · ${P.items.length} SP · in ${n} popup</span><small>${Math.ceil(n / per)} tờ A4</small></div>
    ${P.mau1 ? '<p class="mut sm cb" style="margin:0">Đang hiện 2 sản phẩm mẫu, sẽ thay khi bạn nhập ảnh hoặc file.</p>' : ''}
    <div class="pp-ls">${P.items.map(it => it.kieu === 'chu' ? `<div class="pp-it pp-ic${it.on ? '' : ' off'}" data-id="${it.id}">
      <input type="checkbox" data-k="on" ${it.on ? 'checked' : ''} aria-label="In">
      <div class="pp-f"><div class="pp-cx">✍️ ${esc(chuTxt(it.html))}</div>
        <div class="pp-2"><button class="btn ghost sm" data-sua>✏️ Sửa chữ</button><label>Số tờ<span class="pp-q"><button data-q="-1">−</button><b>${it.sl}</b><button data-q="1">+</button></span></label></div></div>
      <button class="x" data-del aria-label="Xoá">×</button></div>` : `<div class="pp-it${it.on ? '' : ' off'}" data-id="${it.id}">
      <input type="checkbox" data-k="on" ${it.on ? 'checked' : ''} aria-label="In">
      <div class="pp-f"><input data-k="ten" value="${esc(it.ten)}" placeholder="Tên sản phẩm">
        <div class="pp-2"><label>Giá chưa giảm<input data-k="goc" inputmode="numeric" value="${it.goc ? fmt(it.goc) : ''}"></label><label>Giá giảm<input data-k="giam" inputmode="numeric" class="${it.goc && it.goc <= it.giam ? 'warn' : ''}" value="${it.giam ? fmt(it.giam) : ''}"></label></div>
        <div class="pp-2"><label>Quà / ghi chú<input data-k="qua" value="${esc(it.qua || '')}" placeholder="—"></label><label>Số tờ<span class="pp-q"><button data-q="-1">−</button><b>${it.sl}</b><button data-q="1">+</button></span></label></div></div>
      <button class="x" data-del aria-label="Xoá">×</button></div>`).join('') || empty('Chưa có sản phẩm')}</div>
    <div class="cb pp-act"><button class="btn ghost" id="padd">+ Thêm dòng</button><button class="btn ghost danger" id="pclr">Xoá hết</button></div></section>
  <section class="card pp-proof"><div class="band g"><span>4 · Bản in thử</span><small>${P.size === 'a6' ? 'A6 ngang 148×105 mm · 4 tờ/A4' : 'A5 ngang 210×148 mm · 2 tờ/A4'}</small></div>
    <div class="pp-pv">${thumbs()}</div>
    <div class="cb"><div class="pp-out"><div id="ptram" class="pp-tram">⏳ Đang kiểm trạm in…</div>
      <button class="btn wide pp-quay" id="pquay" ${n ? '' : 'disabled'}>🖨️ In tại quầy thu ngân · ${n} popup · ${Math.ceil(n / per)} tờ A4</button>
      <button class="btn ghost wide" id="ppdf" ${n ? '' : 'disabled'}>📄 Xuất file PDF · ${n} popup · ${Math.ceil(n / per)} tờ A4</button>
      <button class="btn ghost wide" id="pprint" ${n ? '' : 'disabled'}>🖨️ In trực tiếp từ web (máy tính có máy in)</button></div>
    <p class="mut sm"><b>In tại quầy</b>: bấm là máy in thu ngân tự in đen trắng, không cần ra laptop. Điện thoại báo khi in xong.<br><b>PDF</b>: nét 300 dpi, đúng khổ A4, gửi Zalo / lưu máy / in ở máy nào cũng được.<br><b>In trực tiếp</b> (laptop shop): khổ A4 ${P.size === 'a6' ? 'ngang' : 'dọc'}, lề "Không có", bật "Đồ hoạ nền". Cắt theo viền nét đứt.<br>In / xuất PDF xong, lần mở sau danh sách tự dọn, chỉ để lại 1 popup mẫu.</p></div></section>`;
  v.innerHTML = h; fitAll(v); bind(v); tramTT(v);
}

const thumbs = () => P.items.filter(i => i.on).map(it => `<div class="pp-th ${P.size}"><div class="pp-sc">${sheet(it)}</div></div>`).join('') || empty('Chọn ít nhất 1 sản phẩm để in');
/* ---- 1 popup (thiết kế ở A5 ngang 210×148 mm; A6 thu nhỏ bằng zoom) ---- */
const chuTxt = h => { const d = document.createElement('div'); d.innerHTML = (h || '').replace(/<\/div>|<br>/g, ' · '); return d.textContent.replace(/( · )+$/, '').slice(0, 90) || '(trống)'; };
function sheet(it, ed) {
  if (it.kieu === 'chu') return `<div class="pp-s ${P.mau}"><div class="pp-top"><div class="pp-tt">${esc(P.title || 'KHUYẾN MÃI')}</div></div><div class="pp-strip"></div>
    <div class="pp-body pp-free"><div class="pp-txt"${ed ? ' contenteditable="true" spellcheck="false" id="pce"' : ''} style="font-size:${it.fs || 14}mm">${it.html || ''}</div></div>
    <div class="pp-bot">${P.time ? `<span class="pp-tl">Áp dụng</span><span class="pp-tv">${esc(P.time)}</span>` : '<span class="pp-tv"></span>'}<span class="pp-st">${esc(P.store)}</span></div></div>`;
  const co = it.goc > it.giam && it.giam > 0, pct = co ? Math.round((it.goc - it.giam) / it.goc * 100) : 0;
  return `<div class="pp-s ${P.mau}"><div class="pp-top"><div class="pp-tt">${esc(P.title || 'KHUYẾN MÃI')}</div></div><div class="pp-strip"></div>
    <div class="pp-body"><div class="pp-name">${esc(it.ten || 'Tên sản phẩm')}</div>
      <div class="pp-mid${co ? '' : ' solo'}"><div class="pp-pr">${co ? `<div class="pp-old"><em>Giá chưa giảm</em><s>${vnd(it.goc)}</s></div>` : ''}
        <div class="pp-lb">${co ? 'Giá khuyến mãi' : 'Giá bán'}</div><div class="pp-new">${it.giam ? vnd(it.giam) : 'Liên hệ'}</div></div>
        ${co ? `<div class="pp-bd"><div class="pp-pct"><small>GIẢM</small><b>${pct}%</b></div><div class="pp-sv">Tiết kiệm<b>${vnd(it.goc - it.giam)}</b></div></div>` : ''}</div>
      ${it.qua || P.gc ? `<div class="pp-gift">${[it.qua ? '🎁 ' + esc(it.qua) : '', esc(P.gc || '')].filter(Boolean).join(' · ')}</div>` : ''}</div>
    <div class="pp-bot">${P.time ? `<span class="pp-tl">Áp dụng</span><span class="pp-tv">${esc(P.time)}</span>` : '<span class="pp-tv"></span>'}<span class="pp-st">${esc(P.store)}</span></div></div>`;
}
const MM = 96 / 25.4;
function fit(el, max, min) { if (!el) return; let s = max * MM; el.style.fontSize = s + 'px'; let n = 0;
  while ((el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && s > min * MM && n++ < 80) { s = Math.max(min * MM, s * .95); el.style.fontSize = s + 'px'; } }
function fitAll(root) {
  root.querySelectorAll('.pp-s').forEach(s => { const q = c => s.querySelector(c); fit(q('.pp-tt'), 17, 7); fit(q('.pp-name'), 11, 5); fit(q('.pp-old s'), 10, 5); fit(q('.pp-new'), 40, 12); fit(q('.pp-pct b'), 19, 9); fit(q('.pp-sv b'), 7, 4); fit(q('.pp-gift'), 5.5, 3.5); fit(q('.pp-tv'), 6, 3.5); const t = q('.pp-txt:not([contenteditable])'); if (t) fit(t, parseFloat(t.style.fontSize) || 14, 4); });
  const e = root.querySelector('.pp-ed'); if (e) e.style.setProperty('--k', e.clientWidth / (210 * MM));
  const k = root.querySelector('.pp-pv .pp-th'); if (k) root.querySelector('.pp-pv').style.setProperty('--k', k.clientWidth / (210 * MM));
}

/* ---- ✍️ tự nhập chữ trực tiếp trên popup (căn giữa mặc định) ---- */
const nhap = () => P.chu || (P.chu = { kieu: 'chu', html: CHU0, fs: 14 });
function chuEd() {
  const c = nhap();
  return `<p class="mut sm" style="margin:8px 0">Bấm vào khung trắng và gõ thẳng lên popup. Mỗi dòng tự căn giữa; chữ dài tự xuống dòng.</p>
    <div class="pp-tb" role="toolbar">
      <button data-f="big" title="Chữ to hơn (dòng đang chọn)">A+</button><button data-f="small" title="Chữ nhỏ hơn">A−</button><button data-f="bold"><b>B</b></button>
      <button data-f="red" class="cr" title="Chữ đỏ">●</button><button data-f="blue" class="cb2" title="Chữ xanh">●</button><button data-f="black" class="ck" title="Chữ đen">●</button>
      <button data-f="left" title="Căn trái">⇤</button><button data-f="center" class="on" title="Căn giữa">≡</button><button data-f="right" title="Căn phải">⇥</button></div>
    <div class="pp-th pp-ed a5"><div class="pp-sc">${sheet(c, true)}</div></div>
    <div class="pp-act" style="margin-top:10px">${P.sua ? '<button class="btn" id="pcs">💾 Lưu thay đổi</button><button class="btn ghost" id="pcn">Huỷ sửa</button>' : '<button class="btn" id="pca">➕ Thêm vào danh sách in</button><button class="btn ghost" id="pcr">↺ Viết lại</button>'}</div>`;
}
function dongDangChon(ed) {
  const sel = getSelection(); let n = sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
  if (!n || !ed.contains(n)) return [];
  const r = sel.getRangeAt(0), out = new Set();
  [...ed.children].forEach(d => { if (r.intersectsNode(d)) out.add(d); });
  if (!out.size) { if (!ed.children.length) { ed.innerHTML = `<div>${ed.innerHTML || '<br>'}</div>`; } while (n && n.parentNode !== ed) n = n.parentNode; if (n && n.nodeType === 1) out.add(n); }
  return [...out];
}
function lenh(f, v) {
  const ed = v.querySelector('#pce'); if (!ed) return;
  if (f === 'bold') document.execCommand('bold');
  else if (['red', 'blue', 'black'].includes(f)) { const col = { red: '#e30019', blue: '#0a55cf', black: '#0d1b3e' }[f];
    if (getSelection().isCollapsed) dongDangChon(ed).forEach(d => d.style.color = col); else document.execCommand('foreColor', false, col); }
  else if (f === 'big' || f === 'small') { const ds = dongDangChon(ed);
    if (!ds.length) { nhap().fs = Math.max(6, Math.min(30, (nhap().fs || 14) + (f === 'big' ? 1.5 : -1.5))); ed.style.fontSize = nhap().fs + 'mm'; }
    ds.forEach(d => { const k = parseFloat(d.style.fontSize) || 1; d.style.fontSize = Math.max(.5, Math.min(3, k * (f === 'big' ? 1.15 : 1 / 1.15))).toFixed(2) + 'em'; }); }
  else dongDangChon(ed).forEach(d => d.style.textAlign = f === 'center' ? '' : f);
  luuChu(v);
}
function luuChu(v) { const ed = v.querySelector('#pce'); if (!ed) return; const c = nhap(); c.html = sach(ed.innerHTML); save();
  const ov = ed.scrollHeight > ed.parentElement.clientHeight + 2; v.querySelector('.pp-ed')?.classList.toggle('tran', ov); }

/* ---- nhập ảnh: AI đọc (máy chủ app, khoá Gemini của shop) ---- */
async function docAnh(files, v) {
  const st = v.querySelector('#pst'), out = [];
  for (let i = 0; i < files.length; i++) {
    st.textContent = `⏳ AI đang đọc ảnh ${i + 1}/${files.length}… (10–30 giây/ảnh)`;
    try { (await api.popupAnh(await toB64(files[i]))).forEach(x => out.push(mk({ ten: x.ten, goc: x.gia_goc, giam: x.gia_giam, qua: x.qua || '' }))); }
    catch (e) { toast(`Ảnh ${i + 1}: ${errMsg(e)}`, 'err'); }
  }
  them(out, 'ảnh', v);
}
/* ---- nhập Excel: tự nhận cột ---- */
let XP = null;
const xlsx = () => window.XLSX ? Promise.resolve(window.XLSX) : XP || (XP = new Promise((ok, no) => { const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = () => ok(window.XLSX); s.onerror = () => { XP = null; s.remove(); no(new Error('Không tải được bộ đọc Excel')); }; document.head.appendChild(s); }));
const KW = { ten: ['tensanpham', 'sanpham', 'tenhang', 'model', 'tensp', 'mathang', 'ten'], goc: ['giachuagiam', 'giagoc', 'niemyet', 'giacu', 'giatruocgiam', 'gianiemyet'],
  giam: ['giagiam', 'giakhuyenmai', 'giakm', 'giasaugiam', 'giasoc', 'giaban', 'giauudai', 'gia'], qua: ['quatang', 'qua', 'ghichu', 'tangkem'], sl: ['soluong', 'soto', 'sl'] };
export function docBang(rows) {
  let hr = -1, best = 0, C = {};
  rows.slice(0, 15).forEach((r, i) => { const c = {}; r.forEach((x, j) => { const f = fold(x); for (const k in KW) if (!(k in c) && KW[k].some(w => f.includes(w)) && !(k === 'giam' && f.includes('chuagiam'))) { c[k] = j; break; } });
    if (Object.keys(c).length > best) { best = Object.keys(c).length; hr = i; C = c; } });
  if (hr < 0 || !('ten' in C) || !('giam' in C || 'goc' in C)) throw new Error('Không thấy cột Tên sản phẩm và Giá trong file');
  return rows.slice(hr + 1).map(r => mk({ ten: String(r[C.ten] ?? '').trim(), goc: r[C.goc], giam: r[C.giam], qua: C.qua != null ? String(r[C.qua] ?? '').trim() : '', sl: Math.max(1, Math.min(20, +r[C.sl] || 1)) }))
    .filter(x => x.ten && x.giam && !/^(tong|cong)/.test(fold(x.ten)));
}
async function docExcel(f, v) {
  try { const X = await xlsx(), wb = X.read(await f.arrayBuffer(), { type: 'array' });
    for (const n of wb.SheetNames) { try { return them(docBang(X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' })), 'file ' + f.name, v); } catch (e) { /* thử sheet kế */ } }
    throw new Error('Không thấy cột Tên sản phẩm và Giá trong file'); } catch (e) { toast(errMsg(e), 'err'); }
}
function them(list, src, v) {
  if (!list.length) { toast('Không đọc được sản phẩm nào từ ' + src, 'err'); render(v); return; }
  if (P.mau1) { P.items = []; P.mau1 = false; } P.daXem = true; P.items.push(...list); save(); render(v);
  toast(`Đã thêm ${list.length} sản phẩm từ ${src} — kiểm tra lại giá trước khi in`, 'ok');
}

async function dungAnh(H, list, a6, onStep, out) {
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:-3000px;top:0;width:900px;pointer-events:none'; document.body.appendChild(box);
  const img = new Map();
  try {
    const uniq = [...new Set(list)];
    for (let i = 0; i < uniq.length; i++) { onStep && onStep(`Đang dựng ${i + 1}/${uniq.length}…`);
      box.innerHTML = sheet(uniq[i]); fitAll(box);
      const cv = await H(box.firstElementChild, { scale: a6 ? 2.2 : 3, backgroundColor: '#ffffff', useCORS: true, logging: false, scrollX: 0, scrollY: 0 });
      img.set(uniq[i], out(cv)); }
  } finally { box.remove(); }
  return img;
}
/* ---- 🖨️ in tại quầy: ghép trang A4 200 dpi đen trắng → gửi máy chủ → trạm in (máy thu ngân) tự in ---- */
async function taoTrang(onStep) {
  const list = P.items.filter(i => i.on).flatMap(i => Array(i.sl).fill(i)), a6 = P.size === 'a6';
  const H = await h2c(); if (document.fonts?.ready) await document.fonts.ready;
  const img = await dungAnh(H, list, a6, onStep, cv => cv);
  const DPI = 200, mm = x => Math.round(x * DPI / 25.4), W = a6 ? 297 : 210, Hh = a6 ? 210 : 297, per = a6 ? 4 : 2;
  const cw = a6 ? W / 2 : W, ch = Hh / 2, k = a6 ? 0.67 : 0.95, pw = 210 * k, ph = 148 * k, pages = [];
  for (let i = 0; i < list.length; i += per) { onStep && onStep(`Đang ghép trang ${i / per + 1}/${Math.ceil(list.length / per)}…`);
    const c = document.createElement('canvas'); c.width = mm(W); c.height = mm(Hh); const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    list.slice(i, i + per).forEach((it, j) => { const cx = a6 ? (j % 2) * cw : 0, cy = a6 ? Math.floor(j / 2) * ch : j * ch, x = cx + (cw - pw) / 2, y = cy + (ch - ph) / 2;
      g.drawImage(img.get(it), mm(x), mm(y), mm(pw), mm(ph)); g.setLineDash([mm(1.2), mm(1)]); g.lineWidth = Math.max(1, mm(.3)); g.strokeStyle = '#333'; g.strokeRect(mm(x), mm(y), mm(pw), mm(ph)); });
    const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
    for (let p = 0; p < a.length; p += 4) { const L = a[p] * .299 + a[p + 1] * .587 + a[p + 2] * .114; a[p] = a[p + 1] = a[p + 2] = L; }
    g.putImageData(d, 0, 0); pages.push(c.toDataURL('image/jpeg', 0.82).split(',')[1]); }
  return { pages, n: list.length, a6 };
}
const tramChu = t => { const on = (t?.tram || []).filter(x => x.tt === 'ok'), loi = (t?.tram || []).filter(x => x.tt !== 'ok');
  return on.length ? `🟢 Trạm in sẵn sàng: <b>${esc(on.map(x => x.ten).join(', '))}</b> · ${esc(on[0].may || '')}`
    : loi.length ? `🟠 Trạm in <b>${esc(loi[0].ten)}</b> đang báo: ${esc(loi[0].tt || 'lỗi')}` : '🔴 Chưa có trạm in nào bật – lệnh sẽ chờ đến khi máy thu ngân mở, hoặc bấm Xuất PDF'; };
async function tramTT(v) { const el = v.querySelector('#ptram'); if (!el) return; try { el.innerHTML = tramChu(await api.inTt(null)); } catch (e) { el.textContent = ''; } }
async function inQuay(v, btn) {
  const out = btn.parentElement, goc = btn.textContent; btn.disabled = true;
  try {
    const { pages, n } = await taoTrang(t => btn.textContent = '⏳ ' + t);
    btn.textContent = '⏳ Đang gửi lệnh in…';
    const ten = (P.items.find(i => i.on)?.ten || 'Popup').slice(0, 50);
    const r = await api.inGui(`${n} popup ${P.size.toUpperCase()} · ${ten}`, pages);
    btn.textContent = goc; btn.disabled = false;
    out.querySelector('.pp-ok')?.remove(); const box = document.createElement('div'); box.className = 'pp-ok pp-stt'; out.appendChild(box);
    const ve = s => { const st = s.status, tr = tramChu(s);
      box.innerHTML = st === 'xong' ? `<b>✅ Đã in xong ${s.so_trang || pages.length} tờ A4</b> tại ${esc(s.tram_in || '')} · ${esc(s.may_in || '')}<br><span class="mut sm">Ra máy in thu ngân lấy giấy, cắt theo nét đứt.</span>`
        : st === 'loi' ? `<b>❌ Máy in báo lỗi:</b> ${esc(s.loi || '')}<br><span class="mut sm">Kiểm giấy / máy in rồi bấm "In tại quầy" lại, hoặc Xuất PDF.</span>`
        : st === 'dang' ? `<b>🖨️ Đang in…</b> ${esc(s.tram_in || '')}` : `<b>⏳ Đang chờ in</b>${s.truoc ? ` · còn ${s.truoc} lệnh trước` : ''}<br><span class="mut sm">${tr}</span>`;
      box.classList.toggle('err', st === 'loi'); };
    ve(r); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const t0 = Date.now(); let s = r;
    while (!['xong', 'loi', 'mat'].includes(s.status) && Date.now() - t0 < 6 * 60e3 && document.body.contains(box)) {
      await new Promise(ok => setTimeout(ok, 3000)); try { s = await api.inTt(r.id); ve(s); } catch (e) { /* mạng chập chờn: thử lại */ } }
    if (s.status === 'xong') { P.xong = Date.now(); save(); toast('Đã in xong', 'ok'); }
  } catch (e) { toast(errMsg(e), 'err'); btn.textContent = goc; btn.disabled = false; }
}

/* ---- xuất PDF nét 300 dpi: dựng từng popup thành ảnh rồi xếp lên A4 (A5: 2 tờ dọc · A6: 4 tờ ngang) ---- */
let H2C, JPDF;
const lib = (src, get) => new Promise((ok, no) => { const g = get(); if (g) return ok(g); const sc = document.createElement('script'); sc.src = src;
  sc.onload = () => ok(get()); sc.onerror = () => { sc.remove(); no(new Error('Không tải được bộ tạo PDF, kiểm tra mạng rồi thử lại')); }; document.head.appendChild(sc); });
const h2c = () => H2C || (H2C = lib('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', () => window.html2canvas).catch(e => { H2C = null; throw e; }));
const jpdf = () => JPDF || (JPDF = lib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', () => window.jspdf?.jsPDF).catch(e => { JPDF = null; throw e; }));
async function taoPDF(onStep) {
  const list = P.items.filter(i => i.on).flatMap(i => Array(i.sl).fill(i)), a6 = P.size === 'a6';
  const [H, PDF] = await Promise.all([h2c(), jpdf()]); if (document.fonts?.ready) await document.fonts.ready;
  const img = await dungAnh(H, list, a6, onStep, cv => cv.toDataURL('image/jpeg', 0.93));
  onStep && onStep('Đang ghép PDF…');
  const doc = new PDF({ orientation: a6 ? 'landscape' : 'portrait', unit: 'mm', format: 'a4', compress: true });
  const W = a6 ? 297 : 210, Hh = a6 ? 210 : 297, per = a6 ? 4 : 2, cw = a6 ? W / 2 : W, ch = a6 ? Hh / 2 : Hh / 2, k = a6 ? 0.67 : 0.95, pw = 210 * k, ph = 148 * k;
  doc.setLineDashPattern([1.2, 1], 0); doc.setLineWidth(0.3); doc.setDrawColor(60);
  for (let i = 0; i < list.length; i += per) { if (i) doc.addPage();
    list.slice(i, i + per).forEach((it, j) => { const cx = a6 ? (j % 2) * cw : 0, cy = a6 ? Math.floor(j / 2) * ch : j * ch, x = cx + (cw - pw) / 2, y = cy + (ch - ph) / 2;
      doc.addImage(img.get(it), 'JPEG', x, y, pw, ph, undefined, 'FAST'); doc.rect(x, y, pw, ph); }); }
  const d = new Date(), ten = `Popup ${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')} ${list.length} to ${a6 ? 'A6' : 'A5'}.pdf`;
  return new File([doc.output('blob')], ten, { type: 'application/pdf' });
}
async function xuatPDF(v, btn) {
  const out = btn.parentElement, goc = btn.textContent; btn.disabled = true;
  try {
    const f = await taoPDF(t => btn.textContent = '⏳ ' + t); const url = URL.createObjectURL(f);
    P.xong = Date.now(); save();
    btn.textContent = goc; btn.disabled = false;
    out.querySelector('.pp-ok')?.remove(); const ok = document.createElement('div'); ok.className = 'pp-ok';
    const coShare = navigator.canShare && navigator.canShare({ files: [f] });
    ok.innerHTML = `<b>✅ ${esc(f.name)}</b> · ${(f.size / 1048576).toFixed(1)} MB
      <div class="pp-2b">${coShare ? '<button class="btn" data-o="share">📤 Gửi / In / Lưu</button>' : ''}<a class="btn ${coShare ? 'ghost' : ''}" href="${url}" download="${esc(f.name)}">⬇️ Tải PDF</a><a class="btn ghost" href="${url}" target="_blank" rel="noopener">👁️ Mở xem</a></div>
      ${coShare ? '<p class="mut sm">"Gửi / In / Lưu": chọn Zalo, Lưu vào Tệp hoặc In.</p>' : ''}`;
    out.appendChild(ok);
    ok.onclick = e => { if (e.target.closest('[data-o="share"]')) navigator.share({ files: [f], title: f.name }).catch(() => {}); };
    ok.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  } catch (e) { toast(errMsg(e), 'err'); btn.textContent = goc; btn.disabled = false; }
}

/* ---- in trực tiếp: 2 (A5) hoặc 4 (A6) popup / tờ A4 ---- */
function inNgay(v) {
  const list = P.items.filter(i => i.on).flatMap(i => Array(i.sl).fill(i)), per = P.size === 'a6' ? 4 : 2;
  const pa = document.createElement('div'); pa.id = 'ppPrint';
  let h = ''; for (let i = 0; i < list.length; i += per) h += `<div class="ppg ${P.size}">${list.slice(i, i + per).map(it => `<div class="ppc"><div class="ppz">${sheet(it)}</div></div>`).join('')}</div>`;
  pa.style.cssText = 'display:block;position:absolute;left:-99999px;top:0';
  pa.innerHTML = `<style>@page{size:A4 ${P.size === 'a6' ? 'landscape' : 'portrait'};margin:0}</style>` + h; document.body.append(pa); fitAll(pa); pa.style.cssText = ''; document.body.classList.add('pp-printing');
  const end = () => { document.body.classList.remove('pp-printing'); pa.remove(); window.removeEventListener('afterprint', end); };
  window.addEventListener('afterprint', end); P.xong = Date.now(); save(); setTimeout(() => window.print(), 300); setTimeout(() => { if (document.body.classList.contains('pp-printing') && !matchMedia('print').matches) end(); }, 90000);
}

function bind(v) {
  const it = e => P.items.find(x => x.id == e.target.closest('[data-id]')?.dataset.id);
  v.onclick = e => {
    const s = e.target.closest('[data-seg] button'); if (s) { const g = s.parentElement.dataset.seg; if (g === 'pp') TAB = s.dataset.v; if (g === 'ps') P.size = s.dataset.v; if (g === 'pm') P.mau = s.dataset.v; save(); return render(v); }
    const q = e.target.closest('[data-q]'); if (q) { const x = it(e); x.sl = Math.max(1, Math.min(20, x.sl + +q.dataset.q)); save(); return render(v); }
    if (e.target.closest('[data-del]')) { const x = it(e); P.items = P.items.filter(y => y !== x); P.daXem = true; P.mau1 = false; save(); return render(v); }
    if (e.target.id === 'padd') { if (P.mau1) { P.items = []; P.mau1 = false; } P.daXem = true; P.items.push(mk({})); save(); return render(v); }
    if (e.target.id === 'pclr') { if (!confirm('Xoá hết danh sách popup?')) return; P.items = []; P.daXem = true; P.mau1 = false; save(); return render(v); }
    if (e.target.id === 'pprint') return inNgay(v);
    if (e.target.id === 'ppdf') return xuatPDF(v, e.target);
    if (e.target.id === 'pquay') return inQuay(v, e.target);
    const fb = e.target.closest('[data-f]'); if (fb) { e.preventDefault(); return lenh(fb.dataset.f, v); }
    if (e.target.id === 'pca' || e.target.id === 'pcs') { luuChu(v); const c = nhap(); const tmp = document.createElement('div'); tmp.innerHTML = c.html; if (!tmp.textContent.trim()) return toast('Chưa có chữ trên popup', 'err');
      if (P.mau1) { P.items = []; P.mau1 = false; } P.daXem = true;
      if (P.sua) { const x = P.items.find(y => y.id === P.sua); if (x) Object.assign(x, { html: c.html, fs: c.fs }); P.sua = null; toast('Đã lưu popup', 'ok'); }
      else { P.items.push(mk({ kieu: 'chu', ten: chuTxt(c.html), html: c.html, fs: c.fs, giam: 1 })); toast('Đã thêm vào danh sách in', 'ok'); }
      P.chu = null; save(); return render(v); }
    if (e.target.id === 'pcr' || e.target.id === 'pcn') { P.chu = null; P.sua = null; save(); return render(v); }
    if (e.target.closest('[data-sua]')) { const x = it(e); P.chu = { kieu: 'chu', html: x.html, fs: x.fs }; P.sua = x.id; TAB = 'chu'; save(); render(v); return v.querySelector('#pce')?.focus(); }
    if (e.target.closest('.pick')) return;
  };
  v.onmousedown = e => { if (e.target.closest('[data-f]')) e.preventDefault(); };
  v.onchange = e => {
    if (e.target.id === 'pts') { if (e.target.value) { P.title = e.target.value; save(); } return render(v); }
    if (e.target.id === 'pa' && e.target.files.length) return docAnh([...e.target.files], v);
    if (e.target.id === 'px' && e.target.files[0]) return docExcel(e.target.files[0], v);
    const k = e.target.dataset.k; if (!k) return; const x = it(e); if (!x) return;
    if (k === 'on') x.on = e.target.checked; else x[k] = k === 'goc' || k === 'giam' ? tien(e.target.value) : e.target.value;
    P.mau1 = false; P.daXem = true; save(); render(v);
  };
  v.oninput = e => { if (e.target.id === 'pce') { clearTimeout(v.__pc); v.__pc = setTimeout(() => luuChu(v), 300); return; }
    if (e.target.id === 'pt') P.title = e.target.value; else if (e.target.id === 'ptm') P.time = e.target.value; else if (e.target.id === 'pgc') P.gc = e.target.value; else return; save();
    clearTimeout(v.__pt); v.__pt = setTimeout(() => { v.querySelector('.pp-pv').innerHTML = thumbs(); fitAll(v); }, 250); };
}
