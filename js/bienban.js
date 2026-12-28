/* 📄 Biên bản đánh giá kết quả cam kết tuần — mỗi NV 1 biên bản (Word + PDF in), trắng đen để in máy thường */
import { api } from './api.js';
import { S, soldIn, workers } from './state.js';
import { esc, sheet, toast, errMsg, dm, fmt, empty } from './ui.js';
import { unitOf, tdIn } from './pages/commit.js';

const SHOP = 'ĐIỆN MÁY XANH 251 NGUYỄN LƯƠNG BẰNG', DIA = '(Ngã 3 Nguyễn Chánh), P. Liên Chiểu, Đà Nẵng · Siêu thị 23989';
const QL_TEN = () => (S.staff.find(s => s.role === 'ql')?.ten) || 'Nguyễn Quốc Kha';
const dmy = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
const so = v => { v = +v || 0; return Number.isInteger(v) ? String(v) : v.toLocaleString('vi-VN', { maximumFractionDigits: 1 }); };
const khongDau = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const xepLoai = (d, n) => !n ? '' : d === n ? 'Hoàn thành' : d / n >= 0.5 ? 'Hoàn thành một phần' : 'Chưa hoàn thành';
const LS = 'dmx4543-bb-';
const nho = (k, v) => { try { if (v === undefined) return localStorage.getItem(LS + k) || ''; localStorage.setItem(LS + k, v); } catch (e) { return ''; } };

/* ---- gom số liệu 1 NV trong kỳ (mọi kỳ cam kết cùng ngày bắt đầu/kết thúc) ---- */
function duLieu(s, ky, cs, jobs, sau, csSau) {
  const items = [];
  for (const r of ky) { const c = cs.find(x => x.round_id === r.id && x.staff_id === s.id); if (!c) continue;
    if (r.dt !== false && +c.target) items.push({ mon: 'Doanh thu quy đổi', dvt: 'Triệu đồng', so: +c.target, th: soldIn(s, r.from_d, r.to_d).sum, hd: c.plan || '' });
    for (const t of c.td || []) { const u = unitOf(t.mon), d = tdIn(s, t.mon, r.from_d, r.to_d); items.push({ mon: t.mon, dvt: '% dự kiến tháng', td: d, hd: t.hd || '' }); } }
  // 28/12: môn thi đua chấm theo % dự kiến hoàn thành tháng cuối kỳ ≥ 100%; cột Cam kết = dự kiến đầu kỳ, Thực hiện = cuối kỳ, cột % = tăng/giảm
  items.forEach(x => { if (x.td) { x.p = x.td.p1; x.ok = x.td.dat; x.c1 = Math.round(x.td.p0) + '%'; x.c2 = Math.round(x.td.p1) + '%'; x.c3 = (x.td.d >= 0 ? '+' : '') + Math.round(x.td.d) + ' điểm'; }
    else { x.p = x.so ? x.th / x.so * 100 : 0; x.ok = x.p >= 100 - 1e-9; x.c1 = so(x.so); x.c2 = so(x.th); x.c3 = Math.round(x.p) + '%'; } });
  const jj = jobs.filter(j => j.staff_id === s.id && j.status !== 'off');
  const moi = [];
  for (const r of sau) { const c = csSau.find(x => x.round_id === r.id && x.staff_id === s.id); if (!c) continue;
    if (r.dt !== false && +c.target) moi.push({ mon: 'Doanh thu quy đổi', so: so(c.target) + ' tr', hd: c.plan || '' });
    for (const t of c.td || []) moi.push({ mon: t.mon, so: so(t.so) + (unitOf(t.mon) === 'SL' ? '' : ' tr'), hd: t.hd || '' }); }
  const dat = items.filter(x => x.ok).length;
  return { s, items, dat, xl: xepLoai(dat, items.length), viec: jj.length, nop: jj.filter(j => j.status === 'done').length, tre: jj.filter(j => j.status === 'done' && j.late).length, moi };
}

/* ---- HTML biên bản (dùng để xem và in PDF), trắng đen ---- */
function html(d, k) {
  const tick = t => (d.xl === t ? '☒' : '☐') + ' ' + t;
  const dong = n => [...Array(n)].map(() => '<div class="bb-dl"></div>').join('');
  const moi = d.moi.length ? d.moi : [{}, {}, {}];
  return `<div class="bb">
  <div class="bb-h"><div><b>${SHOP}</b><i>${DIA}</i></div><div class="r"><span>Số: ……/BBCK-23989</span><i>Đà Nẵng, ngày …… tháng …… năm ${k.to.slice(0, 4)}</i></div></div>
  <h1>BIÊN BẢN ĐÁNH GIÁ KẾT QUẢ CAM KẾT TUẦN</h1><p class="c i">Kỳ cam kết: ${dmy(k.from)} – ${dmy(k.to)}</p>
  <div class="bb-if"><span>Họ và tên: <b>${esc(d.s.ten)}</b></span><span>Mã nhân viên: <b>${esc(/^pg-/.test(d.s.id) ? 'PG' : d.s.id)}</b></span>
    <span>Người đánh giá: <b>${esc(QL_TEN())} – Quản lý siêu thị</b></span><span>Ngày đánh giá: ……/……/${k.to.slice(0, 4)}</span></div>
  <h2>I. KẾT QUẢ CÁC CHỈ SỐ CAM KẾT</h2>
  <table><thead><tr><th>TT</th><th>Chỉ số cam kết</th><th>Đơn vị</th><th>Cam kết</th><th>Thực hiện</th><th>% đạt</th><th>Kết quả</th></tr></thead><tbody>
  ${d.items.map((x, i) => `<tr><td class="c">${i + 1}</td><td><b>${esc(x.mon)}</b>${x.hd ? `<small>Hành động: ${esc(x.hd).replace(/\n/g, '; ')}</small>` : ''}</td><td class="c sm">${x.dvt}</td><td class="c">${x.c1}</td><td class="c"><b>${x.c2}</b></td><td class="c">${x.c3}</td><td class="c"><b>${x.ok ? 'Đạt' : 'CHƯA ĐẠT'}</b></td></tr>`).join('')}
  <tr><td colspan="6"><b>Tổng: đạt ${d.dat}/${d.items.length} chỉ số (${d.items.length ? Math.round(d.dat / d.items.length * 100) : 0}%)</b></td><td class="c sm"><b>${d.xl}</b></td></tr></tbody></table>
  ${d.items.some(x => x.td) ? '<p class="sm i">Môn thi đua: cột Cam kết = % dự kiến hoàn thành tháng đầu kỳ, Thực hiện = cuối kỳ, cột % đạt = tăng / giảm. Đạt khi dự kiến cuối kỳ từ 100%.</p>' : ''}
  <h2>II. HÀNH ĐỘNG HẰNG NGÀY &amp; XẾP LOẠI</h2>
  <p>Việc báo cáo hành động trong kỳ: <b>${d.nop}/${d.viec}</b> việc đã nộp · trễ hạn <b>${d.tre}</b>.</p>
  <p><b>Xếp loại:</b> ${tick('Hoàn thành')} &nbsp;&nbsp; ${tick('Hoàn thành một phần')} &nbsp;&nbsp; ${tick('Chưa hoàn thành')}</p>
  <h2>III. ĐÁNH GIÁ CỦA QUẢN LÝ</h2>${k.dg ? `<p class="bb-tx">${esc(k.dg).replace(/\n/g, '<br>')}</p>${dong(1)}` : dong(3)}
  <h2>IV. CAM KẾT MỚI VÀ HÌNH THỨC ÁP DỤNG${k.ky2 ? ` (kỳ ${k.ky2})` : ''}</h2>
  <table><thead><tr><th>TT</th><th>Chỉ số cam kết mới</th><th>Số cam kết</th><th>Hành động mỗi ngày</th><th>Hình thức áp dụng</th></tr></thead><tbody>
  ${moi.map((x, i) => `<tr class="h"><td class="c">${i + 1}</td><td>${esc(x.mon || '')}</td><td class="c">${esc(x.so || '')}</td><td class="sm">${esc(x.hd || '').replace(/\n/g, '; ')}</td><td class="sm">${esc(k.ht || '')}</td></tr>`).join('')}</tbody></table>
  <p><b>Hình thức áp dụng nếu không đạt cam kết mới:</b> ${k.ht ? esc(k.ht) : '……………………………………………………………………………'}</p>
  <p class="i">Hai bên đã thống nhất kết quả trên. Biên bản lập thành 02 bản, mỗi bên giữ 01 bản.</p>
  <div class="bb-ky"><div><b>NHÂN VIÊN</b><i>(Ký, ghi rõ họ tên)</i><b>${esc(d.s.ten)}</b></div><div><b>QUẢN LÝ SIÊU THỊ</b><i>(Ký, ghi rõ họ tên)</i><b>${esc(QL_TEN())}</b></div></div></div>`;
}
const CSS = `.bb{width:794px;box-sizing:border-box;padding:46px 52px;background:#fff;color:#000;font:14.5px/1.4 'Times New Roman',Times,serif}
.bb-h{display:flex;justify-content:space-between;gap:10px;font-size:13px}.bb-h i{display:block;font-size:12px}.bb-h .r{text-align:right}
.bb h1{font-size:20px;text-align:center;margin:14px 0 2px}.bb h2{font-size:15px;margin:12px 0 5px}.bb .c{text-align:center}.bb .i{font-style:italic}.bb p{margin:3px 0}
.bb-if{display:grid;grid-template-columns:1.15fr .85fr;gap:3px 10px;margin:8px 0}
.bb table{width:100%;border-collapse:collapse}.bb th,.bb td{border:1px solid #000;padding:4px 6px;vertical-align:middle}.bb th{font-weight:700}
.bb td small{display:block;font-size:11.5px;font-style:italic}.bb .sm{font-size:12.5px}.bb tr.h td{height:30px}
.bb-dl{border-bottom:1px dotted #000;height:24px}.bb-tx{white-space:normal}
.bb-ky{display:grid;grid-template-columns:1fr 1fr;text-align:center;margin-top:10px}.bb-ky b{display:block}.bb-ky i{display:block;font-size:12.5px;margin-bottom:62px}`;

/* ---- Word ---- */
let DOCX = null;
const docxLib = () => window.docx ? Promise.resolve(window.docx) : DOCX || (DOCX = new Promise((ok, no) => { const sc = document.createElement('script');
  sc.src = new URL('./vendor/docx.iife.js', import.meta.url).href; sc.onload = () => ok(window.docx); sc.onerror = () => { DOCX = null; sc.remove(); no(new Error('Không tải được bộ tạo file Word')); }; document.head.append(sc); }));
async function word(d, k) {
  const X = await docxLib(); const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, VerticalAlign } = X;
  const F = 'Times New Roman', SZ = 22, W = 10206;
  const t = (s, o = {}) => new TextRun({ text: String(s), font: F, size: o.size || SZ, bold: o.b, italics: o.i });
  const p = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [t(runs, o)], alignment: o.al, spacing: { before: o.before ?? 0, after: o.after ?? 60, line: 276 }, keepNext: o.keepNext });
  const B = { style: BorderStyle.SINGLE, size: 4, color: '000000' }, NB = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, DB = { style: BorderStyle.DOTTED, size: 6, color: '000000' };
  const C = AlignmentType.CENTER, R = AlignmentType.RIGHT;
  const cell = (kids, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, columnSpan: o.span, verticalAlign: VerticalAlign.CENTER,
    borders: o.nb ? { top: NB, bottom: NB, left: NB, right: NB } : { top: B, bottom: B, left: B, right: B }, margins: { top: 50, bottom: 50, left: 90, right: 90 },
    children: (Array.isArray(kids) ? kids : [kids]).map(x => x instanceof Paragraph ? x : p([t(x, o)], { al: o.al, after: 0 })) });
  const tbl = (cols, rows) => new Table({ width: { size: cols.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: cols, rows });
  const head = (cols, L) => new TableRow({ tableHeader: true, children: L.map((l, i) => cell(l, cols[i], { b: true, al: C, size: 21 })) });
  const sec = s => p([t(s, { b: true, size: 24 })], { before: 90, after: 50, keepNext: true });
  const lines = n => tbl([W], [...Array(n)].map(() => new TableRow({ height: { value: 400, rule: 'exact' }, children: [new TableCell({ width: { size: W, type: WidthType.DXA }, borders: { top: NB, left: NB, right: NB, bottom: DB }, children: [p(' ')] })] })));
  const tick = s => t((d.xl === s ? '☒ ' : '☐ ') + s + '     ', { b: d.xl === s });
  const c2 = [560, 4300, 1150, 1000, 1050, 850, 1296], c4 = [500, 2700, 1200, 3406, 2400], h2 = [5103, 5103];
  const moi = d.moi.length ? d.moi : [{}, {}, {}], nam = k.to.slice(0, 4);
  const kids = [
    tbl([6200, 4006], [new TableRow({ children: [cell([p([t(SHOP, { b: true })], { after: 0 }), p([t(DIA, { size: 19, i: true })], { after: 0 })], 6200, { nb: true }),
      cell([p([t('Số: ……/BBCK-23989', { size: 20 })], { al: R, after: 0 }), p([t(`Đà Nẵng, ngày …… tháng …… năm ${nam}`, { size: 20, i: true })], { al: R, after: 0 })], 4006, { nb: true })] })]),
    p([t('BIÊN BẢN ĐÁNH GIÁ KẾT QUẢ CAM KẾT TUẦN', { b: true, size: 30 })], { al: C, before: 100, after: 20 }),
    p([t(`Kỳ cam kết: ${dmy(k.from)} – ${dmy(k.to)}`, { i: true })], { al: C, after: 80 }),
    tbl(h2, [new TableRow({ children: [cell([p([t('Họ và tên: '), t(d.s.ten, { b: true })], { after: 0 })], h2[0], { nb: true }), cell([p([t('Mã nhân viên: '), t(/^pg-/.test(d.s.id) ? 'PG' : d.s.id, { b: true })], { after: 0 })], h2[1], { nb: true })] }),
      new TableRow({ children: [cell([p([t('Người đánh giá: '), t(QL_TEN() + ' – Quản lý siêu thị', { b: true })], { after: 0 })], h2[0], { nb: true }), cell([p([t(`Ngày đánh giá: ……/……/${nam}`)], { after: 0 })], h2[1], { nb: true })] })]),
    sec('I. KẾT QUẢ CÁC CHỈ SỐ CAM KẾT'),
    tbl(c2, [head(c2, ['TT', 'Chỉ số cam kết', 'Đơn vị', 'Cam kết', 'Thực hiện', '% đạt', 'Kết quả']),
      ...d.items.map((x, i) => new TableRow({ children: [cell(i + 1, c2[0], { al: C }),
        cell([p([t(x.mon, { b: true })], { after: 0 }), ...(x.hd ? [p([t('Hành động: ' + x.hd.replace(/\n/g, '; '), { size: 18, i: true })], { after: 0 })] : [])], c2[1]),
        cell(x.dvt, c2[2], { al: C, size: 20 }), cell(x.c1, c2[3], { al: C }), cell(x.c2, c2[4], { al: C, b: true }), cell(x.c3, c2[5], { al: C }),
        cell(x.ok ? 'Đạt' : 'CHƯA ĐẠT', c2[6], { al: C, b: true })] })),
      new TableRow({ children: [cell(`Tổng: đạt ${d.dat}/${d.items.length} chỉ số (${d.items.length ? Math.round(d.dat / d.items.length * 100) : 0}%)`, c2.slice(0, 6).reduce((a, b) => a + b), { span: 6, b: true }), cell(d.xl, c2[6], { al: C, b: true, size: 19 })] })]),
    sec('II. HÀNH ĐỘNG HẰNG NGÀY & XẾP LOẠI'),
    p([t('Việc báo cáo hành động trong kỳ: '), t(`${d.nop}/${d.viec}`, { b: true }), t(' việc đã nộp · trễ hạn '), t(String(d.tre), { b: true }), t('.')]),
    p([t('Xếp loại: ', { b: true }), tick('Hoàn thành'), tick('Hoàn thành một phần'), tick('Chưa hoàn thành')]),
    sec('III. ĐÁNH GIÁ CỦA QUẢN LÝ'), ...(k.dg ? k.dg.split('\n').map(l => p(l)) : []), lines(k.dg ? 1 : 3),
    sec('IV. CAM KẾT MỚI VÀ HÌNH THỨC ÁP DỤNG' + (k.ky2 ? ` (kỳ ${k.ky2})` : '')),
    tbl(c4, [head(c4, ['TT', 'Chỉ số cam kết mới', 'Số cam kết', 'Hành động mỗi ngày', 'Hình thức áp dụng']),
      ...moi.map((x, i) => new TableRow({ height: { value: 520, rule: 'atLeast' }, children: [cell(i + 1, c4[0], { al: C }), cell(x.mon || '', c4[1]), cell(x.so || '', c4[2], { al: C }),
        cell((x.hd || '').replace(/\n/g, '; '), c4[3], { size: 20 }), cell(k.ht || '', c4[4], { size: 20 })] }))]),
    p([t('Hình thức áp dụng nếu không đạt cam kết mới: ', { b: true, size: 21 }), t(k.ht || '……………………………………………………………………………', { size: 21 })], { before: 100, after: 40 }),
    p([t('Hai bên đã thống nhất kết quả trên. Biên bản lập thành 02 bản, mỗi bên giữ 01 bản.', { i: true, size: 21 })], { before: 60, after: 80 }),
    tbl(h2, [new TableRow({ children: [['NHÂN VIÊN', d.s.ten], ['QUẢN LÝ SIÊU THỊ', QL_TEN()]].map(([a, b], i) => cell([p([t(a, { b: true })], { al: C, after: 0 }),
      p([t('(Ký, ghi rõ họ tên)', { i: true, size: 20 })], { al: C, after: 620 }), p([t(b, { b: true })], { al: C, after: 0 })], h2[i], { nb: true })) })]),
  ];
  const doc = new Document({ styles: { default: { document: { run: { font: F, size: SZ } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 851, bottom: 851, left: 850, right: 850 } } }, children: kids }] });
  const blob = await Packer.toBlob(doc);
  return new File([blob], tenFile(d, k) + '.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
const tenFile = (d, k) => `Bien ban cam ket ${khongDau(d.s.ten)} ${k.from.slice(8, 10)}-${k.to.slice(8, 10)}.${k.to.slice(5, 7)}`;

/* ---- PDF in (A4, tự chia trang) ---- */
let H2C, JP;
const sc = (src, get) => new Promise((ok, no) => { const g = get(); if (g) return ok(g); const e = document.createElement('script'); e.src = src; e.onload = () => ok(get()); e.onerror = () => { e.remove(); no(new Error('Không tải được bộ tạo PDF')); }; document.head.append(e); });
async function pdf(d, k) {
  const [H, P] = await Promise.all([H2C || (H2C = sc('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', () => window.html2canvas).catch(e => { H2C = null; throw e; })),
    JP || (JP = sc('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', () => window.jspdf?.jsPDF).catch(e => { JP = null; throw e; }))]);
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:-3000px;top:0'; box.innerHTML = `<style>${CSS}</style>` + html(d, k); document.body.append(box);
  try {
    const el = box.querySelector('.bb'), pageH = 1123; // 794 × 1123 px = A4
    // chèn khoảng trống để hàng bảng / mục không bị cắt ngang giữa 2 trang
    const y0 = () => el.getBoundingClientRect().top;
    for (const n of el.querySelectorAll(':scope > h2, :scope > p, :scope > .bb-dl, :scope > .bb-ky, tr')) {
      const r = n.getBoundingClientRect(), top = r.top - y0(), bot = top + r.height, ps = Math.floor(top / pageH), pe = Math.floor((bot - 1) / pageH);
      if (pe === ps || r.height > pageH * .5) continue; const gap = pe * pageH - top + 46;
      if (n.tagName === 'TR') { const sp = document.createElement('tr'); sp.innerHTML = `<td colspan="9" style="border:none;padding:0;height:${gap}px"></td>`; n.before(sp); }
      else n.style.marginTop = (parseFloat(getComputedStyle(n).marginTop) + gap) + 'px';
    }
    const cv = await H(el, { scale: 2.4, backgroundColor: '#ffffff', logging: false });
    const doc = new P({ unit: 'mm', format: 'a4', orientation: 'portrait' }), pxH = Math.round(pageH * 2.4), n = Math.ceil(cv.height / pxH);
    for (let i = 0; i < n; i++) { if (i) doc.addPage(); const c = document.createElement('canvas'); c.width = cv.width; c.height = Math.min(pxH, cv.height - i * pxH);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(cv, 0, -i * pxH);
      doc.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 210 * c.height / c.width, undefined, 'FAST'); }
    return new File([doc.output('blob')], tenFile(d, k) + '.pdf', { type: 'application/pdf' });
  } finally { box.remove(); }
}

/* ---- giao file: iPhone cần bấm "Gửi" ngay sau khi tạo xong ---- */
function giao(f, box) {
  const url = URL.createObjectURL(f), share = navigator.canShare && navigator.canShare({ files: [f] });
  box.innerHTML = `<div class="pp-ok"><b>✅ ${esc(f.name)}</b><div class="pp-2b">${share ? '<button class="btn" data-o="s">📤 Gửi / In / Lưu</button>' : ''}<a class="btn ${share ? 'ghost' : ''}" href="${url}" download="${esc(f.name)}">⬇️ Tải về</a>${f.type === 'application/pdf' ? `<a class="btn ghost" href="${url}" target="_blank" rel="noopener">👁️ Mở xem</a>` : ''}</div></div>`;
  box.onclick = e => { if (e.target.closest('[data-o="s"]')) navigator.share({ files: [f], title: f.name }).catch(() => {}); };
}

/* ---- màn chọn NV · nhập đánh giá · xuất file ---- */
export async function bienBan(r0, rounds, cs) {
  const ky = rounds.filter(r => r.from_d === r0.from_d && r.to_d === r0.to_d), k0 = { from: r0.from_d, to: r0.to_d };
  const sauL = rounds.filter(r => r.from_d > r0.to_d).sort((a, b) => a.from_d < b.from_d ? -1 : 1), s1 = sauL[0];
  const sau = s1 ? sauL.filter(r => r.from_d === s1.from_d && r.to_d === s1.to_d) : [];
  const sh = sheet('<div class="loading"><i></i><i></i><i></i></div>', { title: `📄 Biên bản đánh giá · ${dm(k0.from)} → ${dm(k0.to)}` });
  try {
    const ids = ky.map(r => r.id);
    const jobs = (await api.jobsBy({ from: k0.from, cat: 'camket' })).filter(j => j.day <= k0.to && (j.cm_round == null || ids.includes(j.cm_round)));
    const csSau = sau.length ? await api.commitments(sau.map(r => r.id)) : [];
    let luu = await api.bbList(k0.from).catch(() => []);
    const ds = workers().filter(s => cs.some(c => ids.includes(c.round_id) && c.staff_id === s.id)).map(s => duLieu(s, ky, cs, jobs, sau, csSau)).filter(d => d.items.length);
    if (!ds.length) { sh.el.innerHTML = empty('Kỳ này chưa có nhân viên nhập cam kết.'); return; }
    const ky2 = s1 ? `${dmy(s1.from_d)} – ${dmy(s1.to_d)}` : '';
    sh.el.innerHTML = `<p class="mut sm">Mỗi nhân viên 1 biên bản (trắng đen, khổ A4). Đánh giá & hình thức áp dụng không bắt buộc – để trống thì in ra viết tay.${s1 ? '' : ' Chưa mở kỳ cam kết mới nên mục IV để trống.'}</p>` +
      ds.map((d, i) => { const kk = `${k0.from}|${d.s.id}`;
        return `<div class="bb-nv" data-i="${i}"><div class="bb-nv-h"><b>${esc(d.s.ten)}</b><span class="chip ${d.dat === d.items.length ? 'ok' : d.dat / d.items.length >= .5 ? 'mid' : 'low'}">Đạt ${d.dat}/${d.items.length} · ${d.xl}</span></div>
        <small class="mut">${d.items.map(x => `${esc(x.mon)} ${Math.round(x.p)}%`).join(' · ')}</small>
        <textarea rows="2" data-dg placeholder="III. Đánh giá của quản lý (không bắt buộc)">${esc(nho('dg|' + kk))}</textarea>
        <input data-ht placeholder="Hình thức áp dụng nếu không đạt (không bắt buộc)" value="${esc(nho('ht|' + kk))}">
        <div class="row2"><button class="btn ghost" data-x="w">⬇️ File Word</button><button class="btn" data-x="p">🖨️ PDF để in</button></div><div class="bb-out"></div>
        <label class="btn ghost wide bb-up">📸 Up biên bản đã ký (ảnh / PDF)<input type="file" accept="image/*,application/pdf" multiple hidden data-up></label><div class="bb-luu">${daLuu(d.s.id)}</div></div>`; }).join('');
    function daLuu(id) { const L = luu.filter(x => x.staff_id === id); if (!L.length) return '';
      const dir = L.find(x => x.dir && x.dir !== 'demo')?.dir;
      return `<div class="bb-ok">✅ Đã lưu ${L.length} file biên bản ký${dir ? ` · <a href="https://drive.google.com/drive/folders/${esc(dir)}" target="_blank" rel="noopener">📁 Mở thư mục Drive của bạn này</a>` : ''}
        <div class="bb-th">${L.map((x, i) => x.mt === 'pdf' ? `<a href="https://drive.google.com/file/d/${esc(x.f)}/view" target="_blank" rel="noopener" class="bb-pdf">📄 PDF ${i + 1}</a>` : `<a href="${esc(x.f && !String(x.f).startsWith('demo') ? 'https://drive.google.com/file/d/' + x.f + '/view' : x.u)}" target="_blank" rel="noopener"><img src="${esc(x.u)}" alt="ảnh ${i + 1}"></a>`).join('')}</div></div>`; }
    sh.el.addEventListener('change', async e => { if (!e.target.matches('[data-up]')) return; const b = e.target.closest('.bb-nv'), d = ds[+b.dataset.i], files = [...e.target.files]; e.target.value = '';
      if (!files.length) return; const lb = b.querySelector('.bb-up'), goc = lb.firstChild.textContent; lb.classList.add('dis');
      try { const out = await api.bbLuu(d.s.id, k0.from, k0.to, files, (n, t) => lb.firstChild.textContent = `⏳ Đang lưu ${n}/${t}…`);
        luu = luu.concat(out); b.querySelector('.bb-luu').innerHTML = daLuu(d.s.id); toast(`Đã lưu ${out.length} file vào Drive · thư mục ${d.s.ten}`, 'ok');
      } catch (err) { toast(errMsg(err), 'err'); } finally { lb.firstChild.textContent = goc; lb.classList.remove('dis'); } });
    sh.el.addEventListener('input', e => { const b = e.target.closest('.bb-nv'); if (!b) return; const kk = `${k0.from}|${ds[+b.dataset.i].s.id}`;
      if (e.target.matches('[data-dg]')) nho('dg|' + kk, e.target.value); if (e.target.matches('[data-ht]')) nho('ht|' + kk, e.target.value); });
    sh.el.addEventListener('click', async e => { const x = e.target.closest('[data-x]'); if (!x) return; const b = x.closest('.bb-nv'), d = ds[+b.dataset.i];
      const k = { ...k0, ky2, dg: b.querySelector('[data-dg]').value.trim(), ht: b.querySelector('[data-ht]').value.trim() };
      const out = b.querySelector('.bb-out'), goc = x.textContent; x.disabled = true; x.textContent = '⏳ Đang tạo…';
      try { giao(x.dataset.x === 'w' ? await word(d, k) : await pdf(d, k), out); } catch (err) { toast(errMsg(err), 'err'); } finally { x.disabled = false; x.textContent = goc; } });
  } catch (e) { sh.el.innerHTML = empty('Lỗi: ' + esc(errMsg(e))); }
}
