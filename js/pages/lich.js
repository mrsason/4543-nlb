/* 🗓️ Lịch làm việc tuần: nhân viên (6 ca HRM) + PG. Quản lý: nút cập nhật lịch (phân ca HRM · sheet PG · ảnh cho AI đọc) */
import { api } from '../api.js';
import { S, loadAll, isQL, lichOf, pgCa } from '../state.js';
import { esc, card, empty, fold, seg, sheet, toast, errMsg, confirmBox, vnDate, addDays, mondayOf, dm } from '../ui.js';
import { SLOTS } from '../config.js';

const H = { 1: 1.5, 2: 3, 3: 3, 4: 3, 5: 3, 6: 1 };
const hrs = a => (a || []).reduce((s, i) => s + (H[i] || 0), 0);
const lab = a => { if (!a || !a.length) return ['OFF', 'o']; const k = [...a].sort().join(''); if (k === '123') return ['Sáng', 's']; if (k === '456' || k === '45') return ['Chiều', 'c']; if (a.length >= 5) return ['Cả ngày', 'g']; return ['Ca ' + a.join(','), 'g']; };
const PGC = { 'Sáng': 's', 'Chiều': 'c', 'Gãy': 'g', 'Off': 'o' };
const NGUON = { office: 'phân ca HRM', sheet: 'sheet lịch PG', anh: 'ảnh (AI đọc, quản lý duyệt)' };
const OFFICE = 'https://office.thegioididong.com/quan-ly-phan-ca';
const num = x => String(x).replace('.', ',');
let WK = 'nay';

export async function render(v) {
  const me = S.me, t = vnDate(), mon = mondayOf(t), m = WK === 'sau' ? addDays(mon, 7) : mon;
  const N = lichOf('lichNV', m), L = lichOf('lichPG', m);
  const dayHead = arr => arr.map(n => `<th>${esc(n).replace(/ (\S+)$/, '<br>$1').replace('Thứ ', 'T')}</th>`).join('');
  const src = x => x ? `<div class="mut sm">Cập nhật ${esc(x.capNhat || '')}${x.nguon ? ' · từ ' + esc(NGUON[x.nguon] || x.nguon) : ''}</div>` : '';
  let h = seg('wk', [['nay', `Tuần này ${dm(mon)}`], ['sau', `Tuần sau ${dm(addDays(mon, 7))}`]], WK);
  if (isQL()) h += card('Cập nhật lịch', `
    <button class="btn wide" id="lnv">🔄 Lấy lịch nhân viên tuần sau (phân ca HRM)</button>
    <p class="mut sm">Mở trang phân ca công ty, tiện ích tự đọc lịch ${dm(addDays(mon, 7))} – ${dm(addDays(mon, 13))} rồi gửi về app. Lần đầu cần <a href="#" id="cai">cài tiện ích</a>.</p>
    <button class="btn wide ghost" id="lpg">🔄 Lấy lịch PG từ sheet</button>
    <p class="mut sm">Máy chủ tự lấy lúc 8h sáng thứ 2 cho tuần mới. Bấm khi PG sửa lịch giữa tuần.</p>
    <button class="btn wide ghost" id="lanh">📷 Nhập lịch bằng ảnh phân ca</button>
    <p class="mut sm">Chụp hoặc chọn 1–3 ảnh, AI đọc ra bảng, anh xem lại rồi mới lưu.</p>`, 'g');
  if (N) {
    h += card('Lịch nhân viên', `<div class="legend"><span class="ca s">Sáng 7:30–15:00</span><span class="ca c">Chiều 15:00–22:00</span><span class="ca g">Ca ghép</span><span class="ca o">OFF</span></div>
    <div class="scroll"><table class="lich"><thead><tr><th class="l">NV</th>${dayHead(N.ngay)}</tr></thead><tbody>${N.nv.map(([tn, g, d]) => `<tr class="${fold(tn) === fold(me.ten) ? 'me' : ''}"><td class="l"><b>${esc(tn.split(' ').pop())}</b><small>${num(g)}h</small></td>${d.map(a => { const [x, c] = lab(a); const hh = hrs(a); return `<td><span class="ca ${c}">${x}</span>${hh ? `<small>${num(hh)}h</small>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="mut sm">Ca 1 ${SLOTS[1].join('–')} · 2 ${SLOTS[2].join('–')} · 3 ${SLOTS[3].join('–')} · 4 ${SLOTS[4].join('–')} · 5 ${SLOTS[5].join('–')} · 6 ${SLOTS[6].join('–')}</div>${src(N)}`, 'b', 'Tuần ' + esc(N.tuan));
  } else h += card('Lịch nhân viên', empty(`Chưa có lịch nhân viên tuần ${dm(m)} – ${dm(addDays(m, 6))}.`), 'b');
  if (L) {
    h += card('Lịch PG', `<div class="scroll"><table class="lich"><thead><tr><th class="l">PG</th>${dayHead(L.ngay)}</tr></thead><tbody>${L.pg.map(([tn, a]) => `<tr class="${fold(tn) === fold(me.ngan) && me.role === 'pg' ? 'me' : ''}"><td class="l"><b>${esc(tn)}</b></td>${a.map(x => { const k = pgCa(x), g = (String(x).match(/\((.*)\)/) || [])[1]; return `<td><span class="ca ${PGC[k] || ''}">${esc(k || '–')}</span>${g ? `<small>${esc(g)}</small>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
    <table class="tb sm"><thead><tr><th class="l">Giờ ca</th><th>Sáng</th><th>Chiều</th><th>Gãy</th></tr></thead><tbody>${L.pg.map(([tn, , a, b, g]) => `<tr><td class="l">${esc(tn)}</td><td>${esc(a || '–')}</td><td>${esc(b || '–')}</td><td>${esc(g || '–')}</td></tr>`).join('')}</tbody></table>${src(L)}
    ${S.kv.lienKet?.lichPG && me.role !== 'nv' ? `<a class="btn ghost wide" href="${esc(S.kv.lienKet.lichPG)}" target="_blank" rel="noopener">✎ PG điền lịch tuần sau ↗</a>` : ''}`, 'p', 'Tuần ' + esc(String(L.tuan).replace('/2026', '')));
  } else h += card('Lịch PG', empty(WK === 'sau' ? `Lịch PG tuần ${dm(m)} – ${dm(addDays(m, 6))} tự lấy lúc 8h sáng thứ 2 ${dm(m)}.` : `Chưa có lịch PG tuần ${dm(m)} – ${dm(addDays(m, 6))}.`)
    + (S.kv.lienKet?.lichPG && me.role !== 'nv' ? `<a class="btn ghost wide" href="${esc(S.kv.lienKet.lichPG)}" target="_blank" rel="noopener">✎ PG điền lịch tuần sau ↗</a>` : ''), 'p');
  v.innerHTML = h;
  v.querySelector('[data-seg="wk"]').onclick = e => { const b = e.target.closest('button'); if (b) { WK = b.dataset.v; render(v); } };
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
  v.querySelector('#lpg').onclick = async e => {
    const b = e.currentTarget; b.disabled = true; b.textContent = 'Đang lấy lịch PG…';
    try {
      let r = await api.lichPG();
      if (r.da_co) {
        if (!await confirmBox(`Lịch PG tuần ${esc(r.tuan)} đã có. Lấy lại từ sheet để cập nhật chỗ PG vừa sửa?<br><small>${esc(r.tiep || '')}</small>`, 'Lấy lại')) return;
        r = await api.lichPG(true);
      }
      await loadAll(true); WK = 'nay'; render(v);
      toast(`Đã lấy lịch PG tuần ${r.tuan}: ${r.giu} PG${r.bo?.length ? ' · bỏ ' + r.bo.join(', ') : ''}`, 'ok');
    } catch (err) { toast(errMsg(err), 'err'); } finally { b.disabled = false; b.textContent = '🔄 Lấy lịch PG từ sheet'; }
  };
  v.querySelector('#lanh').onclick = () => nhapAnh(v, addDays(mon, 7), mon);
}

/* ---- Nhập lịch bằng ảnh: AI đọc → quản lý sửa ô sai → lưu ---- */
const NV_CA = [[], [1, 2, 3], [4, 5, 6], [2, 3, 4, 5], [1, 2, 3, 4, 5]];   // bấm ô để đổi: OFF → Sáng → Chiều → 9h–21h → 7h30–21h
const PG_CA = ['Sáng', 'Chiều', 'Gãy', 'Off'];
function nhapAnh(v, next, mon) {
  let kind = 'nv', wk = next, rows = null, files = [], info = null;
  const sh = sheet('', { title: 'Nhập lịch bằng ảnh' });
  const match = n => S.staff.find(s => s.active !== false && (kind === 'pg' ? s.role === 'pg' && (fold(s.ngan) === fold(n) || fold(s.ten) === fold(n))
    : s.role === 'nv' && (fold(s.ten) === fold(n) || fold(s.ngan) === fold(n) || fold(s.ten.split(' ').pop()) === fold(n))));
  const draw = () => {
    let h = seg('k', [['nv', 'Nhân viên'], ['pg', 'PG']], kind) + seg('w', [[mon, `Tuần này ${dm(mon)}`], [next, `Tuần sau ${dm(next)}`]], wk);
    if (!rows) {
      h += `<label class="pick">📷 Chụp hoặc chọn ảnh phân ca <small>Từ 1 đến 3 ảnh${files.length ? ' · đã chọn ' + files.length : ''}</small><input type="file" accept="image/*" multiple hidden></label>
        <button class="btn wide" id="doc" ${files.length ? '' : 'disabled'}>🤖 AI đọc lịch</button>
        <p class="mut sm">Ảnh rõ, thấy đủ tên và 7 ngày. AI chỉ đọc, chưa lưu gì cho tới khi anh bấm Lưu.</p>`;
    } else {
      const ng = [0, 1, 2, 3, 4, 5, 6].map(i => ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][i] + '<br>' + dm(addDays(wk, i)));
      h += `<p class="mut sm">Bấm vào ô để sửa nếu AI đọc sai. Tên tô đỏ là không khớp tài khoản trong app, sẽ không được lưu.</p>`;
      if (info.thu2 && info.thu2 !== wk) h += `<div class="note">⚠️ Ảnh ghi tuần bắt đầu ${dm(info.thu2)}, khác tuần đang chọn ${dm(wk)}. Kiểm tra lại tuần trước khi lưu.</div>`;
      if (info.khong_ro) h += `<div class="note">AI chưa chắc: ${esc(info.khong_ro)}</div>`;
      h += `<div class="scroll"><table class="lich"><thead><tr><th class="l">${kind === 'pg' ? 'PG' : 'NV'}</th>${ng.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => {
        const s = match(r[0]); return `<tr><td class="l"><b style="${s ? '' : 'color:var(--low)'}">${esc(s ? (kind === 'pg' ? s.ngan : s.ten.split(' ').pop()) : r[0])}</b>${s ? '' : '<small>Không khớp</small>'}</td>${r[1].map((c, j) => {
          if (kind === 'pg') { const k = pgCa(c), g = (String(c).match(/\((.*)\)/) || [])[1]; return `<td data-c="${i},${j}"><span class="ca ${PGC[k] || ''}">${esc(k || '–')}</span>${g ? `<small>${esc(g)}</small>` : ''}</td>`; }
          const [x, cl] = lab(c); return `<td data-c="${i},${j}"><span class="ca ${cl}">${x}</span>${hrs(c) ? `<small>${num(hrs(c))}h</small>` : ''}</td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div>`;
      if (kind === 'pg') h += `<table class="tb sm"><thead><tr><th class="l">Giờ ca</th><th>Sáng</th><th>Chiều</th><th>Gãy</th></tr></thead><tbody>${rows.map(r => `<tr><td class="l">${esc(r[0])}</td><td>${esc(r[2] || '–')}</td><td>${esc(r[3] || '–')}</td><td>${esc(r[4] || '–')}</td></tr>`).join('')}</tbody></table>`;
      h += `<div class="row2"><button class="btn ghost" id="lai">Chọn ảnh khác</button><button class="btn" id="luu">💾 Lưu lịch</button></div>`;
    }
    sh.el.innerHTML = h;
  };
  draw();
  sh.el.addEventListener('change', e => { if (e.target.type !== 'file') return; files = [...e.target.files].slice(0, 3); if (e.target.files.length > 3) toast('Tối đa 3 ảnh', 'err'); draw(); });
  sh.el.addEventListener('click', async e => {
    const sb = e.target.closest('[data-seg] button');
    if (sb) { const g = sb.closest('[data-seg]').dataset.seg; if (g === 'k' && sb.dataset.v !== kind) { kind = sb.dataset.v; rows = null; } if (g === 'w') wk = sb.dataset.v; return draw(); }
    const c = e.target.closest('[data-c]');
    if (c) { const [i, j] = c.dataset.c.split(',').map(Number), cur = rows[i][1][j];
      if (kind === 'pg') rows[i][1][j] = PG_CA[(PG_CA.indexOf(pgCa(cur)) + 1) % PG_CA.length];
      else { const k = NV_CA.findIndex(a => a.join() === [...cur].sort().join()); rows[i][1][j] = [...NV_CA[(k + 1) % NV_CA.length]]; }
      return draw(); }
    if (e.target.id === 'lai') { rows = null; files = []; return draw(); }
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

/* ---- Hướng dẫn cài tiện ích đọc lịch trên trang phân ca (Tampermonkey) ---- */
function caiTienIch() {
  const u = new URL('lich4543.user.js', location.href).href;
  sheet(`<ol class="steps"><li>Trên máy tính dùng để xếp ca, mở Chrome, cài <a href="https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo" target="_blank" rel="noopener">Tampermonkey</a> (anh đã có thì bỏ qua).</li>
    <li>Bấm <a href="${esc(u)}" target="_blank" rel="noopener"><b>Cài tiện ích Lịch 4543</b></a> → Tampermonkey hỏi → bấm <b>Cài đặt</b>.</li>
    <li>Từ nay bấm <b>🔄 Lấy lịch nhân viên tuần sau</b> trên máy đó. Trang phân ca mở ra, tiện ích tự đọc tuần sau và gửi về app.</li></ol>
    <p class="mut sm">Tiện ích chỉ đọc bảng phân ca, không sửa gì trên web công ty. Mỗi lần gửi cần vé 30 phút do nút trong app cấp.</p>`, { title: 'Cài tiện ích đọc lịch' });
}
