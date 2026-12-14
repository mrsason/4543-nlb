/* Đọc file "Cơ hội tháng" (mẫu công ty) → lịch cơ hội cho tab Kinh doanh. Chạy trên máy, không tốn AI.
   rows: mảng 2 chiều chữ (Google Sheet hoặc Excel). Trả { thang, ch, viec, bo } */
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
const p2 = n => String(n).padStart(2, '0');

// "7- 13/12" · "14–20/12; 21–27/12" · "15/12–04/02" · "08–31/12" · "28/12" → [[d,m],[d,m]] (đầu, cuối)
export function docNgay(s) {
  const t = String(s || '').replace(/[–—−]/g, '-'); let a = null, b = null;
  const re = /(\d{1,2})(?:\s*\/\s*(\d{1,2}))?\s*-\s*(\d{1,2})\s*\/\s*(\d{1,2})|(\d{1,2})\s*\/\s*(\d{1,2})/g; let m;
  while ((m = re.exec(t))) {
    const r = m[3] ? [[+m[1], +(m[2] || m[4])], [+m[3], +m[4]]] : [[+m[5], +m[6]], [+m[5], +m[6]]];
    if (r.some(([d, mo]) => d < 1 || d > 31 || mo < 1 || mo > 12)) continue;
    if (!a) { a = r[0]; b = r[1]; } else { b = r[1]; }   // nhiều đoạn: lấy từ đầu đoạn 1 đến cuối đoạn cuối
  }
  return a ? [a, b] : null;
}
const loaiOf = s => /lương/i.test(s) ? 'luong' : /mùa|vụ/i.test(s) ? 'mua' : 'km';
const gon = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; };
const buoc = (s, k = 2, n = 180) => gon(String(s || '').split(/\n+/).map(x => x.replace(/^\s*\d+\s*[.)]\s*/, '').trim()).filter(Boolean).slice(0, k).join('; '), n);

export function docCoHoi(sheets, thangChon = '') {
  // 1) bảng CHI TIẾT CƠ HỘI: dòng tiêu đề có "TÊN CƠ HỘI"
  let rows = null, H = null;
  for (const sh of sheets) { const i = sh.rows.findIndex(r => r.some(c => fold(c) === 'tencohoi')); if (i >= 0) { rows = sh.rows.slice(i + 1); H = sh.rows[i].map(fold); break; } }
  if (!rows) throw new Error('Không thấy bảng "CHI TIẾT CƠ HỘI" (cột TÊN CƠ HỘI) trong file');
  const col = f => H.findIndex(f), cTen = col(h => h === 'tencohoi'), cSp = col(h => h.startsWith('sp')), cHd = col(h => h.startsWith('hanhdong')),
    cTg = col(h => h.startsWith('thoigian')), cAi = col(h => h.startsWith('nguoikiemsoat') || h.startsWith('phutrach'));
  const raw = [], bo = [];
  for (const r of rows) {
    const ten = gon(r[cTen], 200); if (!ten) continue;
    const ng = docNgay(cTg >= 0 ? r[cTg] : '') || docNgay(ten);
    if (!ng) { bo.push(ten); continue; }
    raw.push({ ng, ten: gon(ten.replace(/\s*\([^)]*\d[^)]*\)/g, '').replace(/\s+\d{1,2}\s*[-–]\s*\d{1,2}\s*\/\s*\d{1,2}/g, '').replace(/[\s,:;–-]+$/, ''), 70), ban: gon(r[cSp], 150), lam: buoc(r[cHd]), ai: gon(r[cAi], 70), loai: loaiOf(ten) });
  }
  if (!raw.length) throw new Error('Bảng cơ hội không có dòng nào đọc được ngày (cột THỜI GIAN THỰC HIỆN)');
  // 2) tháng: QL chọn, hoặc tháng xuất hiện nhiều nhất ở ngày bắt đầu
  let Y, M; if (/^\d{4}-\d{2}$/.test(thangChon)) [Y, M] = thangChon.split('-').map(Number);
  else { const c = {}; raw.forEach(x => c[x.ng[0][1]] = (c[x.ng[0][1]] || 0) + 1); M = +Object.keys(c).sort((a, b) => c[b] - c[a])[0];
    const now = new Date(); Y = now.getFullYear() + (M < now.getMonth() + 1 - 6 ? 1 : 0); }
  const iso = ([d, m]) => `${m < M - 6 ? Y + 1 : m > M + 6 ? Y - 1 : Y}-${p2(m)}-${p2(d)}`;
  const ch = raw.map(x => { const o = { tu: iso(x.ng[0]), den: iso(x.ng[1]), loai: x.loai, ten: x.ten }; if (o.den < o.tu) o.den = o.tu;
    if (x.ban) o.ban = x.ban; if (x.lam) o.lam = x.lam; if (x.ai) o.ai = x.ai; return o; }).sort((a, b) => a.tu.localeCompare(b.tu));
  // 3) việc NV (sheet hành động lễ: cột "Công việc" + "Thời gian triển khai")
  const viec = [];
  for (const sh of sheets) {
    const i = sh.rows.findIndex(r => r.some(c => fold(c) === 'congviec') && r.some(c => fold(c).startsWith('thoigian'))); if (i < 0) continue;
    const h = sh.rows[i].map(fold), cv = h.indexOf('congviec'), tg = h.findIndex(x => x.startsWith('thoigian'));
    for (const r of sh.rows.slice(i + 1)) { const a = gon(r[tg], 50), b = gon(r[cv], 80); if (a && b) viec.push([a, b]); }
    break;
  }
  return { thang: `${Y}-${p2(M)}`, ch, viec: viec.slice(0, 10), bo };
}
