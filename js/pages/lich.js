/* 🗓️ Lịch làm việc tuần: nhân viên (6 ca HRM) + PG. Quản lý: nút cập nhật lịch (phân ca HRM · sheet PG · ảnh cho AI đọc) */
import { api } from '../api.js';
import { S, loadAll, isQL, lichOf, pgCa } from '../state.js';
import { esc, card, empty, fold, seg, sheet, toast, errMsg, confirmBox, vnDate, addDays, mondayOf, dm } from '../ui.js';
import { SLOTS } from '../config.js';

const H = { 1: 1.5, 2: 3, 3: 3, 4: 3, 5: 3, 6: 1 };
const hrs = a => (a || []).reduce((s, i) => s + (H[i] || 0), 0);
const lab = a => { if (!a || !a.length) return ['OFF', 'o']; const k = [...a].sort().join(''); if (k === '123') return ['Sáng', 's']; if (k === '456' || k === '45') return ['Chiều', 'c']; if (a.length >= 5) return ['Cả ngày', 'g']; return ['Ca ' + a.join(','), 'g']; };
const PGC = { 'Sáng': 's', 'Chiều': 'c', 'Gãy': 'g', 'Off': 'o' };
const NGUON = { office: 'phân ca HRM', cvql: 'phân ca HRM (tự động)', sheet: 'sheet lịch PG', anh: 'ảnh (AI đọc, quản lý duyệt)' };
const OFFICE = 'https://office.thegioididong.com/quan-ly-phan-ca';
const num = x => String(x).replace('.', ',');
let WK = 'nay';
const THU = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const o = (x, c) => `<td><span class="lc ${c}">${x}</span></td>`;
/* 1 bảng tuần: nhân viên trên, PG dưới — vừa màn hình, không cần kéo ngang */
function bangTuan(N, L, m, me) {
  const t = vnDate();
  const head = THU.map((d, i) => { const dd = addDays(m, i); return `<th class="${dd === t ? 'td' : ''}">${d}<small>${dm(dd)}</small></th>`; }).join('');
  const nv = N ? N.nv.map(([tn, g, d]) => `<tr class="${fold(tn) === fold(me.ten) ? 'me' : ''}"><td class="ln"><div>${esc(tn.split(' ').pop())}</div><small>${num(g)}h</small></td>${d.map(a => { const [x, c] = lab(a); return o(esc(x).replace(/^(Ca|Cả) /, '$1<br>'), c); }).join('')}</tr>`).join('')
    : `<tr><td colspan="8" class="lt-e">Chưa có lịch nhân viên tuần này</td></tr>`;
  const PGT = { 'Sáng': ['Sáng', 's'], 'Chiều': ['Chiều', 'c'], 'Gãy': ['Ca<br>gãy', 'g'], 'Off': ['OFF', 'o'] };
  const pg = L ? L.pg.map(([tn, a]) => `<tr class="${fold(tn) === fold(me.ngan) && me.role === 'pg' ? 'me' : ''}"><td class="ln"><div>${esc(tn)}</div></td>${a.map(x => { const k = pgCa(x), [lb, c] = PGT[k] || [esc(k || '–'), 'o']; return o(lb, c); }).join('')}</tr>`).join('') : '';
  return `<section class="lt"><div class="lt-h"><b>LỊCH LÀM VIỆC</b><span>${dm(m)} – ${dm(addDays(m, 6))}/${addDays(m, 6).slice(0, 4)}</span></div>
    <div class="lt-lg"><span class="lc s">Sáng 7:30–15:00</span><span class="lc c">Chiều 15:00–22:00</span><span class="lc g">Ca gãy</span><span class="lc o">Nghỉ</span></div>
    <table class="lt-t"><colgroup><col class="cn">${'<col>'.repeat(7)}</colgroup><thead><tr><th class="ln">Tên</th>${head}</tr></thead><tbody>${nv}${pg ? `<tr class="lt-sep"><td colspan="8">PG</td></tr>${pg}` : ''}</tbody></table></section>`;
}

export async function render(v) {
  const me = S.me, t = vnDate(), mon = mondayOf(t), m = WK === 'sau' ? addDays(mon, 7) : mon;
  const N = lichOf('lichNV', m), L = lichOf('lichPG', m);
  const dayHead = arr => arr.map(n => `<th>${esc(n).replace(/ (\S+)$/, '<br>$1').replace('Thứ ', 'T')}</th>`).join('');
  const src = x => x ? `<div class="mut sm">Cập nhật ${esc(x.capNhat || '')}${x.nguon ? ' · từ ' + esc(NGUON[x.nguon] || x.nguon) : ''}</div>` : '';
  let h = seg('wk', [['nay', `Tuần này ${dm(mon)}`], ['sau', `Tuần sau ${dm(addDays(mon, 7))}`]], WK);
  const cap = !isQL() ? '' : `<details class="tdct"><summary>🔄 Cập nhật lịch <small>phân ca HRM · sheet PG · Excel · ảnh</small></summary>` + card('Cập nhật lịch', `
    <button class="btn wide" id="lnv">🔄 Lấy lịch nhân viên tuần sau (phân ca HRM)</button>
    <p class="mut sm"><b>Tự động:</b> script CVQL trên máy quản lý gửi lịch tuần này + tuần sau mỗi lần lấy phân ca (08:00, 15:30), có thay đổi mới gửi. Nút này để lấy ngay tuần ${dm(addDays(mon, 7))} – ${dm(addDays(mon, 13))} (lần đầu cần <a href="#" id="cai">cài tiện ích</a>).</p>
    <button class="btn wide ghost" id="lpg">🔄 Lấy lịch PG từ sheet</button>
    <p class="mut sm">Máy chủ tự lấy lúc 8h sáng thứ 2 cho tuần mới. Bấm khi PG sửa lịch giữa tuần.</p>
    <button class="btn wide ghost" id="lxl">📄 Nhập lịch từ file Excel</button>
    <p class="mut sm">Đọc ngay trên máy, không dùng AI. Có file mẫu để điền: tên + 7 ngày (S / C / G / OFF, mã ca 1–6 hoặc giờ 7h30-15h).</p>
    <button class="btn wide ghost" id="lanh">📷 Nhập lịch bằng ảnh phân ca (AI)</button>
    <p class="mut sm">Chụp hoặc chọn 1–3 ảnh, AI đọc ra bảng, anh xem lại rồi mới lưu.</p>`, 'g') + '</details>';
  h += bangTuan(N, L, m, me) + cap;
  if (N) h += `<div class="mut sm lt-note">Ca 1 ${SLOTS[1].join('–')} · 2 ${SLOTS[2].join('–')} · 3 ${SLOTS[3].join('–')} · 4 ${SLOTS[4].join('–')} · 5 ${SLOTS[5].join('–')} · 6 ${SLOTS[6].join('–')}</div>${src(N)}`;
  if (L) h += `<details class="lt-pg"><summary>Giờ ca PG</summary><table class="tb sm"><thead><tr><th class="l">PG</th><th>Sáng</th><th>Chiều</th><th>Gãy</th></tr></thead><tbody>${L.pg.map(([tn, , a, b, g]) => `<tr><td class="l">${esc(tn)}</td><td>${esc(a || '–')}</td><td>${esc(b || '–')}</td><td>${esc(g || '–')}</td></tr>`).join('')}</tbody></table>${src(L)}</details>`;
  else h += `<div class="mut sm lt-note">${WK === 'sau' ? `Lịch PG tuần ${dm(m)} – ${dm(addDays(m, 6))} tự lấy lúc 8h sáng thứ 2 ${dm(m)}.` : `Chưa có lịch PG tuần ${dm(m)} – ${dm(addDays(m, 6))}.`}</div>`;
  if (me.role === 'pg') h += `<button class="btn wide" id="lpg">🔄 Cập nhật lịch PG từ sheet</button><p class="mut sm c">Điền sheet xong bấm nút này để lịch PG trong app cập nhật ngay.</p>`;
  if (S.kv.lienKet?.lichPG && me.role !== 'nv') h += `<a class="btn ghost wide" href="${esc(S.kv.lienKet.lichPG)}" target="_blank" rel="noopener">✎ PG điền lịch tuần sau ↗</a>`;
  v.innerHTML = h;
  v.querySelector('[data-seg="wk"]').onclick = e => { const b = e.target.closest('button'); if (b) { WK = b.dataset.v; render(v); } };
  const lpg = async e => {
    const b = e.currentTarget, goc = b.textContent; b.disabled = true; b.textContent = 'Đang lấy lịch PG…';
    try {
      let r = await api.lichPG(!isQL());   // PG: luôn lấy lại từ sheet
      if (r.da_co) {
        if (!await confirmBox(`Lịch PG tuần ${esc(r.tuan)} đã có. Lấy lại từ sheet để cập nhật chỗ PG vừa sửa?<br><small>${esc(r.tiep || '')}</small>`, 'Lấy lại')) return;
        r = await api.lichPG(true);
      }
      await loadAll(true); WK = 'nay'; render(v);
      toast(`Đã lấy lịch PG tuần ${r.tuan}: ${r.giu} PG${r.bo?.length ? ' · bỏ ' + r.bo.join(', ') : ''}`, 'ok');
    } catch (err) { toast(errMsg(err), 'err'); } finally { b.disabled = false; b.textContent = goc; }
  };
  if (me.role === 'pg') { v.querySelector('#lpg').onclick = lpg; return; }
  if (!isQL()) return;
  v.querySelector('#cai').onclick = e => { e.preventDefault(); caiTienIch(); };
  v.querySelector('#lnv').onclick = async e => {
    const b = e.currentTarget; b.disabled = true;
    const w = window.open('', '_blank');   // mở ngay khi bấm để trình duyệt không chặn cửa sổ
    try {
      const ve = await api.lichVe(), next = addDays(mon, 7), url = `${OFFICE}#lich4543=${ve}&tuan=${next}`;
      if (w) { w.opener = null; w.location.href = url; } else location.href = url;
      toast('Đã mở trang phân ca. Gửi xong quay lại đây, lịch tự cập nhật', 'ok');
      // chờ tiện ích gửi lịch về (tối đa 10 phút)
      const key = 'lichNV|' + next, old = JSON.stringify(S.kv[key] || null), t0 = Date.now();
      const poll = async () => { if (Date.now() - t0 > 600e3) return; await loadAll(true);
        if (JSON.stringify(S.kv[key] || null) !== old) { toast(`Đã nhận lịch nhân viên tuần ${dm(next)}`, 'ok'); WK = 'sau'; if (document.body.contains(v)) render(v); return; }
        setTimeout(poll, 10000); };
      setTimeout(poll, 10000);
    } catch (err) { if (w) w.close(); toast(errMsg(err), 'err'); } finally { b.disabled = false; }
  };
  v.querySelector('#lpg').onclick = lpg;
  v.querySelector('#lanh').onclick = () => nhapAnh(v, addDays(mon, 7), mon);
  v.querySelector('#lxl').onclick = () => nhapAnh(v, addDays(mon, 7), mon, 'xl');
}

/* ---- Nhập lịch bằng ảnh: AI đọc → quản lý sửa ô sai → lưu ---- */
const NV_CA = [[], [1, 2, 3], [4, 5, 6], [2, 3, 4, 5], [1, 2, 3, 4, 5]];   // bấm ô để đổi: OFF → Sáng → Chiều → 9h–21h → 7h30–21h
const PG_CA = ['Sáng', 'Chiều', 'Gãy', 'Off'];
function nhapAnh(v, next, mon, cach) {
  let kind = 'nv', wk = next, rows = null, files = [], info = null;
  const XL = cach === 'xl';
  const sh = sheet('', { title: XL ? 'Nhập lịch từ Excel' : 'Nhập lịch bằng ảnh' });
  const match = n => S.staff.find(s => s.active !== false && (kind === 'pg' ? s.role === 'pg' && (fold(s.ngan) === fold(n) || fold(s.ten) === fold(n))
    : s.role === 'nv' && (fold(s.ten) === fold(n) || fold(s.ngan) === fold(n) || fold(s.ten.split(' ').pop()) === fold(n))));
  const draw = () => {
    let h = seg('k', [['nv', 'Nhân viên'], ['pg', 'PG']], kind) + seg('w', [[mon, `Tuần này ${dm(mon)}`], [next, `Tuần sau ${dm(next)}`]], wk);
    if (!rows && XL) {
      h += `<label class="pick">📄 Chọn file Excel lịch tuần <small>File xuất từ trang phân ca (Ca 1–6) hoặc file mẫu · .xlsx .xls .csv</small><input type="file" id="xlf" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv" hidden></label>
        <button class="btn wide ghost" id="mau">⬇️ Tải file mẫu ${kind === 'pg' ? 'PG' : 'nhân viên'} tuần ${dm(wk)}</button>
        <p class="mut sm">${kind === 'pg' ? 'Ô ghi: Sáng / Chiều / Gãy / Off (giờ riêng ghi trong ngoặc, vd "Sáng (8h-15h)").' : 'Ô ghi: <b>S</b> = sáng 7h30–15h · <b>C</b> = chiều 15h–22h · <b>G</b> = cả ngày · <b>OFF</b> = nghỉ · hoặc mã ca "1,2,3" · hoặc giờ "9h-21h".'} Đọc xong anh xem lại, bấm ô để sửa, rồi mới lưu.</p>`;
    } else if (!rows) {
      h += `<label class="pick">📷 Chụp hoặc chọn ảnh phân ca <small>Từ 1 đến 3 ảnh${files.length ? ' · đã chọn ' + files.length : ''}</small><input type="file" accept="image/*" multiple hidden></label>
        <button class="btn wide" id="doc" ${files.length ? '' : 'disabled'}>🤖 AI đọc lịch</button>
        <p class="mut sm">Ảnh rõ, thấy đủ tên và 7 ngày. AI chỉ đọc, chưa lưu gì cho tới khi anh bấm Lưu.</p>`;
    } else {
      const ng = [0, 1, 2, 3, 4, 5, 6].map(i => ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][i] + '<br>' + dm(addDays(wk, i)));
      h += `<p class="mut sm">Bấm vào ô để sửa ${XL ? 'nếu cần' : 'nếu AI đọc sai'}. Tên tô đỏ là không khớp tài khoản trong app, sẽ không được lưu.</p>`;
      if (info.thu2 && info.thu2 !== wk) h += `<div class="note">⚠️ Ảnh ghi tuần bắt đầu ${dm(info.thu2)}, khác tuần đang chọn ${dm(wk)}. Kiểm tra lại tuần trước khi lưu.</div>`;
      if (info.khong_ro) h += `<div class="note">AI chưa chắc: ${esc(info.khong_ro)}</div>`;
      h += `<div class="scroll"><table class="lich"><thead><tr><th class="l">${kind === 'pg' ? 'PG' : 'NV'}</th>${ng.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => {
        const s = match(r[0]); return `<tr><td class="l"><b style="${s ? '' : 'color:var(--low)'}">${esc(s ? (kind === 'pg' ? s.ngan : s.ten.split(' ').pop()) : r[0])}</b>${s ? '' : '<small>Không khớp</small>'}</td>${r[1].map((c, j) => {
          if (kind === 'pg') { const k = pgCa(c), g = (String(c).match(/\((.*)\)/) || [])[1]; return `<td data-c="${i},${j}"><span class="ca ${PGC[k] || ''}">${esc(k || '–')}</span>${g ? `<small>${esc(g)}</small>` : ''}</td>`; }
          const [x, cl] = lab(c); return `<td data-c="${i},${j}"><span class="ca ${cl}">${x}</span>${hrs(c) ? `<small>${num(hrs(c))}h</small>` : ''}</td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div>`;
      if (kind === 'pg') h += `<table class="tb sm"><thead><tr><th class="l">Giờ ca</th><th>Sáng</th><th>Chiều</th><th>Gãy</th></tr></thead><tbody>${rows.map(r => `<tr><td class="l">${esc(r[0])}</td><td>${esc(r[2] || '–')}</td><td>${esc(r[3] || '–')}</td><td>${esc(r[4] || '–')}</td></tr>`).join('')}</tbody></table>`;
      h += `<div class="row2"><button class="btn ghost" id="lai">${XL ? 'Chọn file khác' : 'Chọn ảnh khác'}</button><button class="btn" id="luu">💾 Lưu lịch</button></div>`;
    }
    sh.el.innerHTML = h;
  };
  draw();
  sh.el.addEventListener('change', async e => {
    if (e.target.id === 'xlf') { const f = e.target.files[0]; if (!f) return;
      try { info = await docExcel(f, kind, wk); rows = info.rows; draw(); toast(`Đọc được ${rows.length} ${kind === 'pg' ? 'PG' : 'nhân viên'}`, 'ok'); }
      catch (err) { toast(errMsg(err), 'err'); e.target.value = ''; } return; }
    if (e.target.type !== 'file') return; files = [...e.target.files].slice(0, 3); if (e.target.files.length > 3) toast('Tối đa 3 ảnh', 'err'); draw(); });
  sh.el.addEventListener('click', async e => {
    const sb = e.target.closest('[data-seg] button');
    if (sb) { const g = sb.closest('[data-seg]').dataset.seg; if (g === 'k' && sb.dataset.v !== kind) { kind = sb.dataset.v; rows = null; } if (g === 'w') wk = sb.dataset.v; return draw(); }
    const c = e.target.closest('[data-c]');
    if (c) { const [i, j] = c.dataset.c.split(',').map(Number), cur = rows[i][1][j];
      if (kind === 'pg') rows[i][1][j] = PG_CA[(PG_CA.indexOf(pgCa(cur)) + 1) % PG_CA.length];
      else { const k = NV_CA.findIndex(a => a.join() === [...cur].sort().join()); rows[i][1][j] = [...NV_CA[(k + 1) % NV_CA.length]]; }
      return draw(); }
    if (e.target.id === 'lai') { rows = null; files = []; return draw(); }
    if (e.target.id === 'mau') { try { await fileMau(kind, wk); } catch (err) { toast(errMsg(err), 'err'); } return; }
    if (e.target.id === 'doc') { const b = e.target; b.disabled = true; b.textContent = '🤖 AI đang đọc ảnh… (10–30 giây)';
      try { info = await api.lichAnh(kind, files); rows = info.rows; if (!rows.length) throw new Error('AI không đọc được dòng nào, thử ảnh rõ hơn'); draw(); }
      catch (err) { toast(errMsg(err), 'err'); b.disabled = false; b.textContent = '🤖 AI đọc lịch'; } return; }
    if (e.target.id === 'luu') { const b = e.target; b.disabled = true;
      try { const r = await api.lichLuu(kind, wk, kind === 'pg' ? { pg: rows } : { nv: rows });
        await loadAll(true); WK = wk === mon ? 'nay' : 'sau'; sh.close(); render(v);
        toast(`Đã lưu lịch ${kind === 'pg' ? 'PG' : 'nhân viên'} tuần ${dm(wk)}: ${r.giu} người${r.bo?.length ? ' · bỏ ' + r.bo.join(', ') : ''}`, 'ok');
      } catch (err) { toast(errMsg(err), 'err'); b.disabled = false; } }
  });
}

/* ---- Excel: đọc ngay trên máy (SheetJS), không tốn AI ---- */
let XLSX_P = null;
const xlsx = () => window.XLSX ? Promise.resolve(window.XLSX) : XLSX_P || (XLSX_P = new Promise((ok, no) => { const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = () => ok(window.XLSX); s.onerror = () => { XLSX_P = null; s.remove(); no(new Error('Không tải được bộ đọc Excel, kiểm tra mạng')); }; document.head.appendChild(s); }));
const fd = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();   // bỏ dấu, giữ khoảng trắng / dấu câu
const NGAY = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const laNgay = t => { t = fd(String(t)).replace(/\s+/g, ' ').trim(); if (!t) return -1;
  let m = t.match(/^(?:t|thu)\s*([2-7])\b/); if (m) return +m[1] - 2;
  if (/^(cn|chu nhat)\b/.test(t)) return 6;
  m = t.match(/(\d{1,2})[\/\-.](\d{1,2})/); return m ? 100 + +m[1] * 100 + +m[2] : -1; };   // ngày dd/mm → mã để sắp
// 1 ô → mảng mã ca HRM (1..6)
function oNV(x) {
  const t = fd(String(x ?? '')).replace(/\s+/g, '').trim();
  if (!t || /^(off|o|n|nghi|x|-|0|p|phep|le)$/.test(t)) return [];
  if (/^(s|sang)$/.test(t)) return [1, 2, 3];
  if (/^(c|chieu|toi)$/.test(t)) return [4, 5, 6];
  if (/^(g|gay|cangay|full|f)$/.test(t)) return [1, 2, 3, 4, 5, 6];
  if (/^[1-6](?:[,;+/]?[1-6])*$/.test(t)) return [...new Set(t.match(/[1-6]/g).map(Number))].sort();
  const m = t.match(/(\d{1,2})(?:[h:](\d{2})?)?h?-(\d{1,2})(?:[h:](\d{2})?)?h?/);
  if (m) { const a = +m[1] * 60 + (+m[2] || 0), b = +m[3] * 60 + (+m[4] || 0), mm = s => +s.split(':')[0] * 60 + +s.split(':')[1];
    return Object.entries(SLOTS).filter(([, [x, y]]) => a <= mm(x) + 10 && b >= mm(y) - 10).map(([k]) => +k); }
  return null;   // không hiểu
}
async function docExcel(f, kind, wk) {
  const X = await xlsx(), wb = X.read(await f.arrayBuffer(), { type: 'array', cellDates: false });
  for (const sn of wb.SheetNames) {
    const A = X.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: false, defval: '' });
    for (let r = 0; r < Math.min(A.length, 30); r++) {
      const seen = new Set(), cols = A[r].map((c, i) => [i, laNgay(c)]).filter(([, d]) => d >= 0 && !seen.has(d) && seen.add(d));   // ô gộp: lấy cột đầu của mỗi ngày
      if (cols.length < 7) continue;
      let ds = cols.slice(0, 7); if (ds[0][1] >= 100) ds = [...ds].sort((a, b) => a[1] - b[1]);
      // file xuất từ trang phân ca HRM: dòng ngày "T2 (30/11)" gộp 6 ô, dòng dưới "Ca 1 … Ca 6", ô có số giờ = có làm ca đó
      const H2 = A[r + 1] || [];
      if (/^ca\s*1$/.test(fd(H2[ds[0][0]]).trim())) {
        let nc = H2.findIndex(c => /ho ten/.test(fd(c))); if (nc < 0) nc = H2.findIndex(c => /ten/.test(fd(c)));
        if (nc < 0) throw new Error('Không thấy cột Họ tên');
        const rows = [];
        for (const row of A.slice(r + 2)) {
          const ten = String(row[nc] || '').trim(); if (!ten) continue;
          rows.push([ten, ds.map(([c]) => { const ca = [];
            for (let k = 0; k < 6; k++) { const m = fd(H2[c + k]).match(/ca\s*([1-6])/), v = String(row[c + k] ?? '').trim(); if (m && v && v !== '0') ca.push(+m[1]); }
            return ca; })]);
        }
        if (kind === 'pg') throw new Error('File phân ca HRM là lịch nhân viên, chọn mục Nhân viên');
        let thu2 = ''; const d0 = String(A[r][ds[0][0]]).match(/(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?/);
        if (d0) { const y = d0[3] ? (d0[3].length === 2 ? '20' + d0[3] : d0[3]) : (+d0[2] === 12 && wk.slice(5, 7) === '01' ? +wk.slice(0, 4) - 1 : wk.slice(0, 4)); thu2 = `${y}-${d0[2].padStart(2, '0')}-${d0[1].padStart(2, '0')}`; }
        return { rows, thu2, khong_ro: '' };
      }
      const first = Math.min(...ds.map(d => d[0]));
      let nc = A[r].findIndex((c, i) => i < first && /ten|nhan vien|nv|pg|ho/.test(fd(String(c))));
      if (nc < 0) nc = first - 1; if (nc < 0) throw new Error('Không thấy cột tên bên trái các cột ngày');
      const gc = k => A[r].findIndex(c => fd(String(c)).includes(k));
      const [gs, gch, gg] = ['gio sang', 'gio chieu', 'gio gay'].map(gc);
      const rows = [], la = [];
      for (const row of A.slice(r + 1)) {
        const ten = String(row[nc] || '').trim(); if (!ten || /^(tong|ghi|chu thich|luu y)/.test(fd(ten))) continue;
        const cells = ds.map(([i]) => row[i]);
        if (kind === 'pg') rows.push([ten, cells.map(c => String(c || '').trim() || 'Off'), gs >= 0 ? row[gs] : '', gch >= 0 ? row[gch] : '', gg >= 0 ? row[gg] : '']);
        else { const ca = cells.map(oNV); ca.forEach((c, j) => { if (c === null) la.push(`${ten} ${NGAY[j]}: "${cells[j]}"`); }); rows.push([ten, ca.map(c => c || [])]); }
      }
      if (!rows.length) continue;
      let thu2 = ''; const d0 = String(A[r][ds[0][0]]).match(/(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?/);
      if (d0) { const y = d0[3] ? (d0[3].length === 2 ? '20' + d0[3] : d0[3]) : wk.slice(0, 4); thu2 = `${y}-${d0[2].padStart(2, '0')}-${d0[1].padStart(2, '0')}`; }
      return { rows, thu2, khong_ro: la.length ? 'Ô không hiểu (để OFF, bấm ô để sửa): ' + la.slice(0, 8).join(' · ') + (la.length > 8 ? '…' : '') : '' };
    }
  }
  throw new Error('Không thấy dòng tiêu đề có đủ 7 ngày (T2…CN hoặc dd/mm). Dùng file mẫu cho chắc.');
}
async function fileMau(kind, wk) {
  const X = await xlsx(), ds = [0, 1, 2, 3, 4, 5, 6].map(i => NGAY[i] + ' ' + dm(addDays(wk, i)));
  const ppl = S.staff.filter(s => s.active !== false && s.role === kind);
  const A = kind === 'pg'
    ? [['Họ tên', ...ds, 'Giờ sáng', 'Giờ chiều', 'Giờ gãy'], ...ppl.map(s => [s.ngan || s.ten, 'Sáng', 'Sáng', 'Sáng', 'Sáng', 'Sáng', 'Sáng', 'Off', '', '', ''])]
    : [['Họ tên', ...ds], ...ppl.map(s => [s.ten, 'S', 'S', 'C', 'C', 'S', 'C', 'OFF'])];
  A.push([]); A.push([kind === 'pg' ? 'Ghi: Sáng / Chiều / Gãy / Off' : 'Ghi: S = 7h30-15h · C = 15h-22h · G = cả ngày · OFF = nghỉ · hoặc mã ca 1,2,3 · hoặc giờ 9h-21h']);
  const wb = X.utils.book_new(), ws = X.utils.aoa_to_sheet(A); ws['!cols'] = [{ wch: 24 }, ...ds.map(() => ({ wch: 10 }))];
  X.utils.book_append_sheet(wb, ws, 'Lich'); X.writeFile(wb, `Lich ${kind === 'pg' ? 'PG' : 'NV'} tuan ${wk}.xlsx`);
}

/* ---- Hướng dẫn cài tiện ích đọc lịch trên trang phân ca (Tampermonkey) ---- */
function caiTienIch() {
  const u = new URL('lich4543.user.js', location.href).href;
  sheet(`<ol class="steps"><li>Trên máy tính dùng để xếp ca, mở Chrome, cài <a href="https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo" target="_blank" rel="noopener">Tampermonkey</a> (anh đã có thì bỏ qua).</li>
    <li>Bấm <a href="${esc(u)}" target="_blank" rel="noopener"><b>Cài tiện ích Lịch 4543</b></a> → Tampermonkey hỏi → bấm <b>Cài đặt</b>.</li>
    <li>Từ nay bấm <b>🔄 Lấy lịch nhân viên tuần sau</b> trên máy đó. Trang phân ca mở ra, tiện ích tự đọc tuần sau và gửi về app.</li></ol>
    <p class="mut sm">Tiện ích chỉ đọc bảng phân ca, không sửa gì trên web công ty. Mỗi lần gửi cần vé 30 phút do nút trong app cấp.</p>`, { title: 'Cài tiện ích đọc lịch' });
}
