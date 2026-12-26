/* 📥 Quản lý up hình dữ liệu → AI đọc → tự kiểm → xem trước → lưu
   Phần đọc + ghép số chép từ web Dữ Liệu 4543 (dec0: prompt / parseJ / buildDraft) để số khớp cách cũ.
   Lớp kiểm thêm (học tool anh Hùng): % HT = thực hiện ÷ target, tổng ngành = dòng Tổng, tổng NV ≤ siêu thị,
   ngày hợp lệ, số không giảm; ảnh nghi đọc sai → AI tự đọc lại 1 lần, chỉ rõ dòng nghi sai. */
import { E } from './engine.js';

export const N = v => { if (v == null || v === '') return null; if (typeof v === 'number') return v; const s = String(v).replace(/%/g, '').replace(/,/g, '').trim(); const n = parseFloat(s); return isNaN(n) ? null : n; };
export function parseCap(s) { const m = String(s || '').match(/(\d{1,2}):(\d{2})(?::\d{2})?\s+(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (!m) return null; return { gio: m[1].padStart(2, '0') + ':' + m[2], ngay: `${m[5]}-${m[4].padStart(2, '0')}-${m[3].padStart(2, '0')}` }; }
const vnNow = () => { const d = new Date(Date.now() + 7 * 3600e3); return { ngay: d.toISOString().slice(0, 10), gio: d.toISOString().slice(11, 16) }; };

export function prompt(hint) {
  const cf = E.cfg();
  return `Bạn đọc số liệu từ ảnh chụp màn hình app bán hàng Điện Máy Xanh, siêu thị ${cf.sieuThi}.
Đọc CHÍNH XÁC từng con số như hiển thị, không suy đoán, không làm tròn. Trong app dấu phẩy là phân cách hàng nghìn, dấu chấm là thập phân: "1,016.33" = 1016.33; "4,668%" = 4668. Số âm giữ dấu âm. Dòng bị cắt mất số thì bỏ qua.
Xác định loại và trả về DUY NHẤT một JSON object: {"loai": "...", "capNhat": "HH:MM DD/MM/YYYY" (theo dòng "Cập nhật lúc", không có thì null), ...các trường theo loại}.
Các loại:
1. "td_luyke": bảng CHƯƠNG TRÌNH | THỰC HIỆN | TARGET | % HT | % HT DỰ KIẾN. Trả "rows": [{"ten","donVi":"DT" hoặc "SL" (nhãn nhỏ cạnh tên),"th","tg","pct"}].
2. "td_ngay": bảng CHƯƠNG TRÌNH | THỰC HIỆN | TARGET NGÀY | % HT NGÀY. Trả "rows": [{"ten","donVi","th","tg","pct"}].
3. "nganh": bảng NGÀNH HÀNG BI | SỐ LƯỢNG | DOANH THU QĐ | % TỈ TRỌNG (có dòng Tổng). Trả "rows": [{"ten" (bỏ số thứ tự như "9 - "),"sl","dt"}], "tong": {"sl","dt"}.
4. "nv_ngay": bảng NHÂN VIÊN / NGÀNH HÀNG BI (tên nhân viên chữ xanh có "id: số", bên dưới có thể có các dòng ngành con). Trả "nv": [{"ten","ma","sl","dt" (DOANH THU QĐ),"vay" (DT QĐ KHOẢN VAY),"tt" (% TỈ TRỌNG),"nganh": [{"ten","sl","dt"}] chỉ gồm dòng ngành có số lượng hoặc doanh thu khác 0; không mở dòng con thì []}].
5. "nv_luyke": thẻ sức khỏe của MỘT nhân viên (tên to ở đầu, mã số, "Số tới hết ngày DD/MM", các mục DOANH THU, NĂNG SUẤT, HIỆU QUẢ KHAI THÁC, THI ĐUA...). Trả "ten","ma","den":"DD/MM","dt" (ô DOANH THU QĐ, triệu),"td": [{"ten","pct"}] gồm MỌI ô chương trình trong mục THI ĐUA (đọc hết các hàng). KHÔNG lấy mục HIỆU QUẢ KHAI THÁC, không lấy dòng "Chưa có số liệu".
6. "khac": không thuộc loại nào.
Tên chương trình chuẩn, dùng đúng tên này khi khớp: ${(cf.mon || []).map(m => m.n).join(' | ')}.
Nhân viên: ${(cf.nv || []).map(n => n.ten + ' (' + n.ma + ')').join(', ')}.
${hint ? 'LẦN ĐỌC TRƯỚC NGHI SAI, đọc lại thật kỹ từng chữ số ở các chỗ sau: ' + hint + '\n' : ''}Chỉ trả JSON viết liền, không xuống dòng, không giải thích.`;
}
export function parseJ(t) {
  t = String(t).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''); let j;
  // AI đôi khi viết dở mã \uXXXX (vd "\u1ecệ") hoặc dấu \ thừa → gỡ trước khi đọc JSON
  const sua = x => x.replace(/\\u(?![0-9a-fA-F]{4})[0-9a-fA-F]{0,3}/g, '').replace(/\\(?!["\\\/bfnrtu])/g, '');
  const doc = x => { try { return JSON.parse(x); } catch (e) { return JSON.parse(sua(x)); } };
  try { j = doc(t); } catch (e) { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('AI trả kết quả hỏng / bị cắt'); j = doc(t.slice(a, b + 1)); }
  if (j && !Array.isArray(j) && Array.isArray(j.items)) j = j.items;
  j = (Array.isArray(j) ? j : [j]).filter(x => x && typeof x === 'object' && x.loai);
  if (!j.length) throw new Error('AI không đọc ra bảng nào'); return j;
}
// Nén ảnh như web cũ: rộng tối đa 1100px, cao 7000px, JPEG 85%
export function toB64(file) {
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { let w = im.width, h = im.height; const k = Math.min(1, 1100 / w, 7000 / h); w = Math.round(w * k); h = Math.round(h * k);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); ok(cv.toDataURL('image/jpeg', 0.85).split(',')[1]); }; im.onerror = () => no(new Error('Không mở được ảnh')); im.src = r.result; }; r.onerror = no; r.readAsDataURL(file); });
}

/* ---- Kiểm 1 ảnh vừa đọc: trả danh sách chỗ nghi sai (để AI đọc lại) ---- */
export function kiemAnh(items) {
  const out = [];
  for (const it of items) {
    if (it.loai === 'td_luyke' || it.loai === 'td_ngay') (it.rows || []).forEach(r => {
      const th = N(r.th), tg = N(r.tg), p = N(r.pct); if (th == null || !tg || p == null) return;
      const sl = String(r.donVi || '').toUpperCase() === 'SL' || E.unit(E.matchMon(r.ten) || '') === 'SL';
      const tinh = th / tg * 100, lech = Math.abs(tinh - p);
      // môn SL target nhỏ app làm tròn target → cho lệch nhiều hơn
      if (lech > (sl && tg < 20 ? 15 : 1.5) && lech > Math.abs(p) * 0.02) out.push(`${r.ten}: thực hiện ${th} ÷ target ${tg} = ${tinh.toFixed(1)}% nhưng % HT đọc được ${p}%`);
    });
    if (it.loai === 'nganh' && it.tong && (it.rows || []).length >= 4) {
      const s = (it.rows || []).reduce((a, r) => a + (N(r.dt) || 0), 0), t = N(it.tong.dt);
      if (t != null && Math.abs(s - t) > Math.max(1, Math.abs(t) * 0.01)) out.push(`ngành hàng: cộng các dòng = ${s.toFixed(2)} khác dòng Tổng ${t}`);
    }
    if (it.loai === 'nv_luyke' && !(it.td || []).length) out.push(`thẻ ${it.ten || 'nhân viên'}: chưa đọc được mục THI ĐUA`);
    if (it.loai === 'nv_luyke' && N(it.dt) == null) out.push(`thẻ ${it.ten || 'nhân viên'}: chưa đọc được ô DOANH THU QĐ`);
  }
  return out;
}

/* ---- Đoán loại báo cáo từ các bảng đọc được ---- */
export function doanLoai(items) {
  const has = l => items.some(i => i.loai === l);
  if (has('nv_luyke') || (has('td_luyke') && !has('td_ngay') && !has('nv_ngay'))) return 'lk';
  const caps = items.map(i => parseCap(i.capNhat)).filter(Boolean);
  if (caps.length && caps.every(c => c.gio >= '21:00') && has('td_ngay')) return 'bccn';
  return 'rt';
}

/* ---- Ghép số (giữ nguyên quy tắc web cũ) + kiểm ---- */
export function buildDraft(kind, items) {
  const { fmt, dm, dmy } = E; const warn = []; const now = vnNow();
  const caps = items.map(i => parseCap(i.capNhat)).filter(Boolean).sort((a, b) => (a.ngay + a.gio).localeCompare(b.ngay + b.gio));
  const cap = caps[caps.length - 1] || now;
  E.useM(kind === 'lk' ? E.addDay(cap.ngay, -1) : cap.ngay);
  const bad = new Set(), gy = new Map(); const mm = n => { const m = E.matchMon(n); if (!m) { const g = E.goiY(n); if (g) gy.set(n, g); else bad.add(n); } return m; };
  const rac = t => /^\s*(n\/?a|-+|không|khong|none|null|tổng|tong)?\s*$/i.test(String(t ?? ''));   // AI trả "N/A", ô trống → bỏ qua
  const goiYDraft = r => { r.goiY = [...gy].map(([doc, mon]) => ({ doc, mon })); const mg = new Set(gy.values());
    r.warn = r.warn.filter(w => !(w[1] === 'Thiếu môn' && mg.has(String(w[2]).split(' – ')[0])) && !(w[1] === 'Không khớp nhân viên' && rac(w[2])));
    gy.forEach((mon, doc) => r.warn.unshift(['CẢNH BÁO', 'Đoán tên môn', `AI đọc "${doc}" – có phải ${mon}? Bấm xác nhận ở khung 🤔 bên trên`])); return r; };
  if (kind === 'lk') {
    const d = { den: null, ngayQua: null, soNgay: null, stDT: null, mon: {}, tg: {}, nv: {}, luc: cap.gio + ' ' + dmy(cap.ngay) };
    items.forEach(it => {
      if (it.loai === 'td_luyke') (it.rows || []).forEach(r => { const m = mm(r.ten); if (m) { d.mon[m] = N(r.th); if (N(r.tg)) d.tg[m] = N(r.tg); } });
      if (it.loai === 'nganh' && it.tong) d.stDT = N(it.tong.dt);
      if (it.loai === 'nv_luyke') {
        const t = E.matchNV(it.ten, it.ma); if (!t) { if (!E.isHidden(it.ten)) warn.push(['CẢNH BÁO', 'Không khớp nhân viên', it.ten]); return; }
        const td = {}; (it.td || []).forEach(r => { const m = mm(r.ten); if (m && N(r.pct) != null) td[m] = N(r.pct); });
        d.nv[t] = { ma: (E.cfg().nv.find(x => x.ten === t) || {}).ma, dt: N(it.dt), td };
        if (it.den) { const [dd, mo] = String(it.den).split('/').map(Number); if (dd && mo) { const y = +cap.ngay.slice(0, 4) - (mo > +cap.ngay.slice(5, 7) ? 1 : 0);
          const den = `${y}-${String(mo).padStart(2, '0')}-${String(dd).padStart(2, '0')}`; if (d.den && d.den !== den) warn.push(['LỖI', 'Thẻ nhân viên khác ngày', `${t}: số tới hết ${dm(den)}, thẻ khác hết ${dm(d.den)}`]); d.den = d.den && d.den > den ? d.den : den; } }
      }
    });
    if (!d.den) d.den = E.addDay(cap.ngay, -1);
    d.ngayQua = E.ymd(d.den).d; d.soNgay = E.daysIn(d.den);
    const prev = E.lkMonth(d.den);
    if (prev) { E.mons().forEach(o => { if (d.mon[o.n] == null && prev.mon && prev.mon[o.n] != null) { d.mon[o.n] = prev.mon[o.n]; warn.push(['CẢNH BÁO', 'Thiếu môn – tạm giữ số cũ', `${o.n}: ${prev.mon[o.n]} (hết ${dm(prev.den)})`]); } if (d.tg[o.n] == null && prev.tg) d.tg[o.n] = prev.tg[o.n]; }); }
    if (d.stDT == null) {
      if (prev) { let inc = 0, ok = 0; for (const t in d.nv) { if (prev.nv && prev.nv[t]) { inc += d.nv[t].dt - prev.nv[t].dt; ok++; } } d.stDT = Math.round(prev.stDT + inc); d.ghiChu = `DT lũy kế siêu thị tạm tính = ${prev.stDT} (hết ${dm(prev.den)}) + phần tăng của ${ok} NV. Up thêm ảnh tab Ngành hàng để có số chính xác.`; warn.push(['CẢNH BÁO', 'Thiếu ảnh ngành hàng', d.ghiChu]); }
      else warn.push(['LỖI', 'Thiếu DT siêu thị', 'Up thêm ảnh tab Doanh thu theo ngành hàng (dòng Tổng).']);
    }
    E.check(d).forEach(w => warn.push(w));
    // kiểm thêm
    if (d.den >= now.ngay) warn.push(['LỖI', 'Ngày số liệu chưa qua', `Lũy kế tới hết ${dm(d.den)} nhưng hôm nay mới ${dm(now.ngay)}`]);
    if (d.den < E.addDay(cap.ngay, -1)) warn.push(['CẢNH BÁO', 'Thiếu ngày – số chưa tới hôm qua', `Ảnh chụp lúc ${cap.gio} ${dm(cap.ngay)} nhưng thẻ ghi số tới hết ${dm(d.den)} (thiếu ngày ${dm(E.addDay(cap.ngay, -1))}). App công ty chưa cập nhật lúc chụp – anh chụp lại ảnh mới rồi đọc lại.`]);
    const last = E.lastLK(); if (last && d.den < last.den) warn.push(['CẢNH BÁO', 'Cũ hơn số đang có', `Đang có lũy kế hết ${dm(last.den)}, ảnh này hết ${dm(d.den)}`]);
    { const tr = E.lkList().filter(x => x.den < d.den && x.den.slice(0, 7) === d.den.slice(0, 7)).pop();   // phần tăng của 7 NV không thể lớn hơn phần tăng của siêu thị
      if (tr && tr.stDT != null && d.stDT != null && !d.ghiChu) { let inc = 0; for (const t in d.nv) if (tr.nv?.[t]) inc += d.nv[t].dt - tr.nv[t].dt; const st = d.stDT - tr.stDT;
        if (inc > st + Math.max(3, st * 0.05)) warn.push(['CẢNH BÁO', 'Lệch tổng siêu thị', `Từ ${dm(tr.den)} → ${dm(d.den)}: 7 NV tăng ${fmt(inc, 1)} tr nhưng siêu thị chỉ tăng ${fmt(st, 1)} tr – dòng Tổng doanh thu có thể là của ngày khác. Chụp lại ảnh ngành hàng cùng lúc với thẻ NV.`]); } }
    const s7 = Object.values(d.nv).reduce((a, x) => a + (x.dt || 0), 0); if (d.stDT != null && s7 > d.stDT + 0.5) warn.push(['LỖI', 'Tổng 7 NV > siêu thị', `7 NV ${fmt(s7, 1)} tr > siêu thị ${fmt(d.stDT, 1)} tr`]);
    Object.entries(d.nv).forEach(([t, x]) => { if (x.dt == null) warn.push(['LỖI', 'Thiếu doanh thu NV', t]); if (!Object.keys(x.td || {}).length) warn.push(['CẢNH BÁO', 'Thiếu thi đua NV', t + ': chưa có % thi đua nào']); });
    bad.forEach(n => warn.push(['CẢNH BÁO', 'Tên môn không khớp', n + ' – bỏ qua']));
    return goiYDraft({ kind, key: 'lk|' + d.den, value: d, warn });
  }
  const d = { ngay: cap.ngay, gio: cap.gio, stDT: null, nganh: [], nv: {}, mon: {} };
  items.forEach(it => {
    if (it.loai === 'td_ngay' || it.loai === 'td_luyke') (it.rows || []).forEach(r => { const m = mm(r.ten); if (!m) return; const th = N(r.th) || 0; let tg = N(r.tg); const p = N(r.pct);
      if (p && th && E.unit(m) === 'SL') tg = Math.round(th / (p / 100) * 1000) / 1000; d.mon[m] = [th, tg]; });
    if (it.loai === 'nganh') { (it.rows || []).forEach(r => { const t = String(r.ten).replace(/^-?\d+\s*-\s*/, '').trim(); const i = d.nganh.findIndex(a => a[0] === t); const v = [t, N(r.sl), N(r.dt)]; if (i >= 0) d.nganh[i] = v; else d.nganh.push(v); }); if (it.tong) d.stDT = N(it.tong.dt); }
    if (it.loai === 'nv_ngay') (it.nv || []).forEach(x => { const t = E.matchNV(x.ten, x.ma); if (!t) { if (!E.isHidden(x.ten)) warn.push(['CẢNH BÁO', 'Không khớp nhân viên', x.ten]); return; }
      const ng = (x.nganh || []).map(g => [String(g.ten).replace(/^-?\d+\s*-\s*/, '').trim(), N(g.sl), N(g.dt)]).filter(g => g[2] || (kind === 'rt' && g[1]));   // realtime giữ cả ngành có SL mà DT < 0,5 tr (app làm tròn 0)
      const old = d.nv[t]; d.nv[t] = { dt: N(x.dt), tt: N(x.tt), sl: N(x.sl), vay: N(x.vay), ng: ng.length ? ng : (old ? old.ng : []) }; });
  });
  E.cfg().nv.forEach(({ ten }) => { if (!d.nv[ten]) { d.nv[ten] = { dt: 0, tt: 0, sl: 0, vay: 0, ng: [] }; warn.push(['CẢNH BÁO', 'Không thấy nhân viên', ten + ' – tạm tính 0 đồng']); } });
  E.mons().forEach(o => { if (!d.mon[o.n]) warn.push(['CẢNH BÁO', 'Thiếu môn', o.n + ' – chưa đọc được (tính 0)']); });
  if (d.stDT == null) { d.stDT = Object.values(d.nv).reduce((s, x) => s + (x.dt || 0), 0); warn.push(['CẢNH BÁO', 'Thiếu tổng siêu thị', 'Tạm lấy tổng 7 nhân viên = ' + fmt(d.stDT, 0) + ' tr']); }
  // kiểm thêm
  if (!caps.length) warn.push(['CẢNH BÁO', 'Không thấy giờ cập nhật', `Ảnh không có dòng "Cập nhật lúc", tạm lấy giờ hiện tại ${d.gio} ${dm(d.ngay)}`]);
  if (d.ngay > now.ngay) warn.push(['LỖI', 'Ngày ở tương lai', dm(d.ngay)]);
  if (d.ngay < now.ngay) warn.push(['CẢNH BÁO', 'Ảnh của ngày trước', `Số ngày ${dm(d.ngay)}, hôm nay ${dm(now.ngay)}`]);
  if (new Set(caps.map(c => c.ngay)).size > 1) warn.push(['LỖI', 'Ảnh khác ngày nhau', caps.map(c => c.gio + ' ' + dm(c.ngay)).join(', ')]);
  const s7 = Object.values(d.nv).reduce((a, x) => a + (x.dt || 0), 0); if (s7 > d.stDT + 0.5) warn.push(['LỖI', 'Tổng NV > siêu thị', `7 NV ${fmt(s7, 1)} tr > siêu thị ${fmt(d.stDT, 1)} tr`]);
  const truoc = E.keys('rt').filter(k => k.startsWith('rt|' + d.ngay + '|') && k < `rt|${d.ngay}|${d.gio.replace(':', '')}`).pop();
  if (truoc) { const p = E.KV[truoc]; if (p.stDT > d.stDT + 0.05) warn.push(['LỖI', 'DT siêu thị giảm trong ngày', `${p.gio}: ${fmt(p.stDT, 1)} → ${d.gio}: ${fmt(d.stDT, 1)} tr`]);
    E.mons().forEach(o => { const a = p.mon && p.mon[o.n], b = d.mon[o.n]; if (a && b && b[0] < a[0] - 0.005) warn.push(['CẢNH BÁO', 'Môn giảm trong ngày', `${o.n}: ${a[0]} → ${b[0]} (trả hàng hoặc đọc nhầm)`]); }); }
  if (kind === 'rt' && (d.gio < '08:00' || d.gio > '22:30')) warn.push(['CẢNH BÁO', 'Giờ lạ', `Giờ cập nhật ${d.gio}`]);
  bad.forEach(n => warn.push(['CẢNH BÁO', 'Tên môn không khớp', n + ' – bỏ qua']));
  const key = kind === 'rt' ? `rt|${d.ngay}|${d.gio.replace(':', '')}` : `bccn|${d.ngay}`;
  return goiYDraft({ kind, key, value: d, warn });
}
