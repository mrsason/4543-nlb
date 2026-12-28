/* 📈 Kinh doanh: khách hàng theo khu · cơ hội trong tháng · doanh thu quy đổi
   Nội dung để trong kho số (kv 'kd') — quản lý cập nhật, không cần sửa app */
import { S, isQL, loadAll } from '../state.js';
import { api } from '../api.js';
import { esc, seg, empty, vnDate, dm, fmt, dowOf, sheet, toast, errMsg } from '../ui.js';
import { docCoHoi } from '../kdparse.js';

let TAB = 'kh';
const LOAI = { luong: ['💰', 'Ngày lương', 'lg'], km: ['🏷️', 'Khuyến mãi', 'km'], mua: ['🌊', 'Mùa vụ', 'mv'] };
const d2 = s => dm(s);   // 2026-12-05 → 05/12
const span = c => c.tu === c.den ? d2(c.tu) : `${d2(c.tu)} – ${d2(c.den)}`;

export async function render(v, [sub]) {
  if (['kh', 'ch', 'qd'].includes(sub)) TAB = sub;
  const D = S.kv.kd;
  let h = seg('kd', [['kh', 'Khách hàng'], ['ch', 'Cơ hội'], ['qd', 'Doanh thu quy đổi']], TAB);
  if (!D) { v.innerHTML = h + empty('Chưa có nội dung kinh doanh. Quản lý sẽ cập nhật sớm.'); bind(v); return; }
  h += TAB === 'kh' ? kh(D) : TAB === 'ch' ? ch(D) : qd(D.qd || {});
  v.innerHTML = h; bind(v);
}
function bind(v) {
  v.onclick = e => { const b = e.target.closest('[data-seg="kd"] button'); if (b) { TAB = b.dataset.v; render(v, []); }
    const k = e.target.closest('[data-kv]'); if (k) k.closest('.kd-z').classList.toggle('open');
    const g = e.target.closest('[data-go-kv]'); if (g) { const z = v.querySelector('#kv-' + g.dataset.goKv); if (z) { v.querySelectorAll('.kd-z').forEach(x => x.classList.toggle('open', x === z)); z.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }
    if (e.target.closest('#kdup')) return capNhat(v);
    const c = e.target.closest('[data-go-ch]'); if (c) { const z = v.querySelector('#ch-' + c.dataset.goCh); if (z) { const d = z.closest('details'); if (d) d.open = true; z.scrollIntoView({ behavior: 'smooth', block: 'center' }); z.classList.add('flash'); setTimeout(() => z.classList.remove('flash'), 1200); } } };
  v.oninput = e => { if (e.target.closest('.qd-calc')) calc(v); };
  if (TAB === 'qd') calc(v);
}

/* 1 · Khách hàng: 7 khu + lịch tiền về */
function kh(D) {
  const me = S.me?.ten || '';
  const mine = (D.kv || []).find(z => me && z.pt === me);
  const z = (D.kv || []).map(x => `<section class="kd-z${x === mine ? ' me open' : ''}" id="kv-${esc(x.id)}">
    <div class="kd-zh" data-kv><b>${esc(x.id)}</b><div><div class="t">${esc(x.ten)}</div><small>${esc(x.pt)}${x.ht ? ' · hỗ trợ ' + esc(x.ht) : ''} · ${esc(x.km)}</small></div><i>›</i></div>
    <dl><dt>👥 Khách là ai</dt><dd>${esc(x.ai)}</dd><dt>💰 Có tiền khi nào</dt><dd>${esc(x.tien)}</dd><dt>🛒 Nên bán</dt><dd>${esc(x.ban)}</dd><dt>📣 Tiếp cận</dt><dd>${esc(x.cach)}</dd><dt>📄 Tờ rơi</dt><dd>${esc(x.tuyen)}</dd></dl></section>`).join('');
  return `<section class="card"><div class="band g"><span>🗺️ Sơ đồ 7 khu khách hàng</span><small>Bấm vào khu để xem</small></div>${mapKV(D.kv || [], mine)}</section>
    <p class="mut sm kd-lead">Mỗi khu có 1 bạn phụ trách. ${mine ? '<b>Khu của bạn tô vàng, đã mở sẵn.</b> ' : ''}Bấm tên khu để xem chi tiết.</p>${z}
    <section class="card"><div class="band g"><span>💰 Lịch tiền về trong tháng</span></div><div class="kd-tl">${(D.tien || []).map(r => `<div><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div>`).join('')}</div>
    <p class="mut sm cb">Đẩy tờ rơi, nhắn Zalo 2 ngày trước ngày tiền về.</p></section>`;
}

/* 2 · Cơ hội trong tháng: đang diễn ra / sắp tới / đã qua */
function ch(D) {
  const t = vnDate(), L = [...(D.ch || [])].sort((a, b) => a.tu.localeCompare(b.tu));
  const now = L.filter(c => c.tu <= t && c.den >= t), next = L.filter(c => c.tu > t), past = L.filter(c => c.den < t);
  const item = c => { const [ic, lb, cl] = LOAI[c.loai] || LOAI.km;
    return `<div class="kd-c ${cl}" id="ch-${L.indexOf(c)}"><div class="kd-ct"><span class="kd-tag">${ic} ${lb}</span><span class="kd-d">${span(c)}</span></div><b>${esc(c.ten)}</b>
      ${c.ban ? `<div class="kd-r"><i>🛒</i>${esc(c.ban)}</div>` : ''}${c.lam ? `<div class="kd-r"><i>✅</i>${esc(c.lam)}</div>` : ''}${c.ai ? `<div class="kd-r mut"><i>👤</i>${esc(c.ai)}</div>` : ''}</div>`; };
  const blk = (ti, cl, a) => a.length ? `<div class="kd-bh ${cl}">${ti} · ${a.length}</div>${a.map(item).join('')}` : '';
  const th = +(D.thang || t).slice(5, 7);
  return `${isQL() ? '<button class="btn wide kd-up" id="kdup">🔄 Cập nhật lịch cơ hội tháng mới</button>' : ''}<section class="card"><div class="band p"><span>📅 Lịch cơ hội tháng ${th}</span><small>Bấm thanh để xem</small></div>${timeline(L, D.thang || t.slice(0, 7), t)}</section>
    <section class="card"><div class="band p"><span>📋 Chi tiết cơ hội</span><small>Cập nhật ${esc(D.capNhat || '')}</small></div><div class="cb">
    ${blk('🔥 Đang diễn ra', 'on', now)}${blk('⏭️ Sắp tới', 'nx', next)}${past.length ? `<details class="kd-past"><summary>Đã qua · ${past.length}</summary>${past.map(item).join('')}</details>` : ''}</div></section>
    <section class="card"><div class="band b"><span>📌 Việc mỗi bạn cần làm</span></div><div class="kd-tl">${(D.viec || []).map(r => `<div><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div>`).join('')}</div></section>`;
}

/* 3 · Doanh Thu Quy Đổi */
function qd(Q) {
  const N = Q.nganh || [], X = Q.xuat || [];
  return `<section class="card"><div class="band b"><span>📊 Doanh Thu Quy Đổi theo ngành hàng</span></div>${chartQD(N)}
      <p class="mut sm cb" style="margin:0">Doanh Thu Quy Đổi = Doanh thu bán × Hệ số. Hệ số càng cao, bán cùng số tiền được tính càng nhiều.</p></section>
    <section class="card"><div class="band b"><span>🧮 Tính nhanh Doanh Thu Quy Đổi</span></div><div class="cb qd-calc">
      <select id="qn">${N.map(([n, k], i) => `<option value="${k}"${i === 1 ? ' selected' : ''}>${esc(n)} · ${k}%</option>`).join('')}<option value="15">Cho vay tiền mặt · 15%</option></select>
      <input id="qg" type="number" inputmode="decimal" min="0" step="0.1" value="1" aria-label="Giá bán (triệu)"><div class="qd-out" id="qo"></div></div></section>
    <section class="card"><div class="band p"><span>Hệ số theo hình thức xuất</span></div><div class="qd-ls x">
      ${X.map(([n, k]) => `<div><span>${esc(n)}</span><b>${k}%</b></div>`).join('')}</div>
      <div class="cb">${(Q.ghi || []).map(g => `<p class="kd-note">⚠️ ${esc(g)}</p>`).join('')}</div></section>`;
}

/* —— Hình vẽ (SVG) —— */
const KVPOS = { KV1: [16.0855, 108.1545], KV2: [16.0735, 108.1325], KV3: [16.0925, 108.1440], KV4: [16.0985, 108.1370], KV5: [16.1000, 108.1245], KV6: [16.1125, 108.1270], KV7: [16.1364, 108.1077] };
const KVCOL = ['#1f4e9c', '#a31f4b', '#1c7a44', '#c07a00', '#6a4fb0', '#1f8aa8', '#d0582a'];
function mapKV(L, mine) {
  const PX = 45, X = g => (g - 108.095) / 0.009347 * PX, Y = a => (16.145 - a) / 0.008993 * PX, SHOP = [16.08109, 108.14636];
  const P = (a, g) => `${X(g).toFixed(1)},${Y(a).toFixed(1)}`, sx = X(SHOP[1]), sy = Y(SHOP[0]);
  const sea = [[16.068, 108.172], [16.0843, 108.1605], [16.0885, 108.1556], [16.0933, 108.1501], [16.105, 108.138], [16.118, 108.128], [16.13, 108.115], [16.14, 108.103], [16.147, 108.097], [16.147, 108.172]];
  const road = [[16.0621, 108.1567], [16.0811, 108.1464], [16.0906, 108.1429], [16.105, 108.134], [16.116, 108.126], [16.128, 108.114], [16.14, 108.1]];
  let s = `<svg class="kd-map" viewBox="0 0 370 412" role="img" aria-label="Sơ đồ 7 khu khách hàng quanh siêu thị">
    <rect width="370" height="412" fill="#f3f6f9"/><polygon points="${sea.map(p => P(...p)).join(' ')}" fill="#cfe3ef"/>
    <text x="${X(108.152)}" y="${Y(16.118)}" class="sea">Vịnh Đà Nẵng</text>
    <polyline points="${road.map(p => P(...p)).join(' ')}" fill="none" stroke="#9aa6b2" stroke-width="5" stroke-linecap="round"/>
    <text x="${X(108.1585)}" y="${Y(16.0655)}" class="rd">QL1A</text><text x="${X(108.098)}" y="${Y(16.1415)}" class="rd">↑ Huế</text>`;
  [1, 3, 5, 7].forEach(k => { s += `<circle cx="${sx}" cy="${sy}" r="${k * PX}" fill="none" stroke="#8a97a6" stroke-dasharray="4 5" opacity=".6"/><text x="${sx - k * PX * .71 - 4}" y="${sy + k * PX * .71 + 4}" class="km" text-anchor="end">${k} km</text>`; });
  L.forEach((z, i) => { const p = z.lat && z.lng ? [z.lat, z.lng] : KVPOS[z.id]; if (!p) return; const x = X(p[1]), y = Y(p[0]), c = KVCOL[i % 7], me = z === mine;
    s += `<g class="kv" data-go-kv="${esc(z.id)}" role="button"><circle cx="${x}" cy="${y}" r="27" fill="${c}" fill-opacity=".16" stroke="${me ? '#e0a10c' : c}" stroke-width="${me ? 4 : 2}"/>
      <circle cx="${x}" cy="${y}" r="15" fill="${c}"/><text x="${x}" y="${y + 4.5}" text-anchor="middle" class="kid">${esc(z.id.replace('KV', ''))}</text>
      <text x="${x}" y="${y + 41}" text-anchor="middle" class="kn">${esc((z.pt || '').split(' ').pop())}</text></g>`; });
  s += `<g><circle cx="${sx}" cy="${sy}" r="10" fill="#11843f" stroke="#fff" stroke-width="3"/><rect x="${sx - 104}" y="${sy - 11}" width="92" height="22" rx="6" fill="#11843f"/><text x="${sx - 58}" y="${sy + 4}" text-anchor="middle" class="shop">ĐMX 251 NLB</text></g></svg>
    <div class="kd-leg">${L.map((z, i) => `<button data-go-kv="${esc(z.id)}"><i style="background:${KVCOL[i % 7]}">${esc(z.id.replace('KV', ''))}</i>${esc(z.ten.split(' – ')[0])}</button>`).join('')}</div>`;
  return s;
}
function timeline(L, ym, t) {
  const [y, m] = ym.split('-').map(Number), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), first = `${ym}-01`, last = `${ym}-${String(n).padStart(2, '0')}`;
  const W = 360, L0 = 6, CW = (W - L0 - 6) / n, RH = 32, TOP = 34, H = TOP + L.length * RH + 8;
  const dx = d => L0 + (d - 1) * CW, day = s => +s.slice(8, 10);
  const COL = { luong: '#1c7a44', km: '#a31f4b', mua: '#1f6fb3' };
  let s = `<svg class="kd-tlsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Lịch cơ hội trong tháng">`;
  for (let d = 1; d <= n; d++) { const ds = `${ym}-${String(d).padStart(2, '0')}`, w = dowOf(ds);
    if (w >= 6) s += `<rect x="${dx(d)}" y="${TOP - 4}" width="${CW}" height="${H - TOP}" fill="#eef1f5"/>`;
    if (d === 1 || (d % 5 === 0 && d <= n - 3) || d === n) s += `<text x="${dx(d) + CW / 2}" y="14" text-anchor="middle" class="dd">${d}</text>`; }
  [1, 5, 10, 15, 20].forEach(d => { s += `<text x="${dx(d) + CW / 2}" y="28" text-anchor="middle" class="pay">💰</text>`; });
  if (t >= first && t <= last) s += `<line x1="${dx(day(t)) + CW / 2}" x2="${dx(day(t)) + CW / 2}" y1="${TOP - 6}" y2="${H}" stroke="#d93a3a" stroke-width="2" stroke-dasharray="4 3"/><text x="${dx(day(t)) + CW / 2}" y="${H - 1}" text-anchor="middle" class="today">Hôm nay</text>`;
  L.forEach((c, i) => { const a = c.tu < first ? 1 : day(c.tu), b = c.den > last ? n : day(c.den), yy = TOP + i * RH, x = dx(a), w = Math.max(CW, (b - a + 1) * CW), past = c.den < t;
    const tw = c.ten.length * 5.9, lx = Math.max(L0, Math.min(x + 1, W - 2 - tw)), anc = 'start';
    s += `<g data-go-ch="${i}" class="tlr" opacity="${past ? .45 : 1}"><text x="${lx}" y="${yy + 9}" text-anchor="${anc}" class="tn">${esc(c.ten)}</text>
      <rect x="${x}" y="${yy + 13}" width="${w}" height="11" rx="5.5" fill="${COL[c.loai] || COL.km}"/></g>`; });
  return s + `</svg><div class="kd-leg tl"><span><i style="background:#1c7a44"></i>Ngày lương</span><span><i style="background:#a31f4b"></i>Khuyến mãi</span><span><i style="background:#1f6fb3"></i>Mùa vụ</span><span><i class="we"></i>Cuối tuần</span><span>💰 Ngày tiền về</span></div>`;
}
function chartQD(N) {
  const TIER = k => k >= 400 ? ['#a31f4b', 'Siêu cao'] : k >= 300 ? ['#d0582a', 'Rất cao'] : k >= 180 ? ['#1f4e9c', 'Cao'] : ['#6b7a8b', 'Thấp'];
  const W = 360, LW = 150, BW = W - LW - 52, RH = 24, max = Math.max(...N.map(r => r[1]), 100), H = 30 + N.length * RH + 6, bx = k => LW + BW * k / max;
  let s = `<svg class="kd-qd" viewBox="0 0 ${W} ${H}" role="img" aria-label="Hệ số Doanh Thu Quy Đổi theo ngành hàng"><text x="${W / 2}" y="14" text-anchor="middle" class="qh">Bán 1 triệu → được tính bao nhiêu Doanh Thu Quy Đổi?</text>`;
  N.forEach(([n, k], i) => { const y = 26 + i * RH, [c] = TIER(k);
    s += `<text x="${LW - 6}" y="${y + 14}" text-anchor="end" class="qn">${esc((n = n.replace('Dịch vụ ', 'DV ')).length > 24 ? n.slice(0, 23) + '…' : n)}</text><rect x="${LW}" y="${y + 3}" width="${(bx(k) - LW).toFixed(1)}" height="15" rx="4" fill="${c}"/>
      <text x="${bx(k) + 4}" y="${y + 15}" class="qv" fill="${c}">${fmt(k / 100, 2)} tr</text>`; });
  s += `<line x1="${bx(100)}" x2="${bx(100)}" y1="22" y2="${H - 2}" stroke="#152131" stroke-dasharray="3 3" opacity=".5"/><text x="${bx(100) + 3}" y="${H - 4}" class="ref">mốc 100% = bằng doanh thu</text></svg>
    <div class="kd-leg tl">${[['#a31f4b', 'Siêu cao ≥ 400%'], ['#d0582a', '300–399%'], ['#1f4e9c', '180–299%'], ['#6b7a8b', 'Dưới 180%']].map(([c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>`;
  return s;
}
function calc(v) {
  const k = +(v.querySelector('#qn')?.value || 0), g = +(v.querySelector('#qg')?.value || 0), o = v.querySelector('#qo'); if (!o) return;
  o.innerHTML = `${fmt(g, g % 1 ? 1 : 0)} tr × ${k}% = <b>${fmt(g * k / 100, 2)} tr</b> doanh thu quy đổi`;
}

/* —— Quản lý: cập nhật lịch cơ hội tháng mới từ link Google Sheet hoặc file Excel (đọc bằng code, không cần AI) —— */
let XP = null;
const xlsx = () => window.XLSX ? Promise.resolve(window.XLSX) : XP || (XP = new Promise((ok, no) => { const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = () => ok(window.XLSX); s.onerror = () => { XP = null; s.remove(); no(new Error('Không tải được bộ đọc Excel, kiểm tra mạng')); }; document.head.appendChild(s); }));
function capNhat(v) {
  const sh = sheet(`<p class="mut sm" style="margin-top:0">Dán link file <b>Cơ hội tháng</b> (mẫu công ty, có tab CHI TIẾT CƠ HỘI) — hoặc chọn file Excel tải về từ file đó. App tự đọc ngày, tên cơ hội, sản phẩm, hành động, người phụ trách.</p>
    <input id="kl" type="url" placeholder="https://docs.google.com/spreadsheets/d/…" autocomplete="off" value="${esc((S.settings && S.settings.KD_LINK) || '')}">
    <p class="mut sm">🔁 Link mặc định: máy chủ tự đồng bộ lịch tháng sau lúc 15h ngày cuối tháng. Đổi link thì bấm Đọc file rồi Lưu, link mới thành mặc định.</p>
    <label class="pick">📄 Hoặc chọn file Excel (.xlsx)<input type="file" id="kf" accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden></label>
    <label class="fld">Tháng của lịch <small class="mut">(để trống: app tự nhận)</small><input id="km" type="month"></label>
    <button class="btn wide" id="kr">📥 Đọc file</button><div id="kp"></div>`, { title: '🔄 Cập nhật lịch cơ hội' });
  const el = sh.el, $ = q => el.querySelector(q); let kq = null;
  $('#kf').onchange = () => { const f = $('#kf').files[0]; if (f) $('.pick').firstChild.textContent = '📄 ' + f.name + ' '; };
  $('#kr').onclick = async () => {
    const b = $('#kr'), f = $('#kf').files[0], link = $('#kl').value.trim();
    if (!f && !/\/spreadsheets\/d\/[\w-]{20,}/.test(link)) return toast('Dán link Google Sheet hoặc chọn file Excel', 'warn');
    b.disabled = true; b.textContent = '⏳ Đang đọc…';
    try {
      let sheets;
      if (f) { const X = await xlsx(), wb = X.read(await f.arrayBuffer(), { type: 'array' });
        sheets = wb.SheetNames.map(n => ({ name: n, rows: X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '' }) })); }
      else sheets = (await api.kdSheet(link)).sheets;
      kq = docCoHoi(sheets, $('#km').value);
      const th = +kq.thang.slice(5);
      $('#kp').innerHTML = `<div class="kd-bh nx">Đọc được ${kq.ch.length} cơ hội tháng ${th}/${kq.thang.slice(0, 4)}${kq.viec.length ? ' · ' + kq.viec.length + ' việc' : ''}</div>
        ${kq.ch.map(c => `<div class="kd-pv"><span>${span(c)}</span><b>${(LOAI[c.loai] || LOAI.km)[0]} ${esc(c.ten)}</b></div>`).join('')}
        ${kq.ch.filter(c => c.tu.slice(0, 7) <= kq.thang && c.den.slice(0, 7) >= kq.thang).length < kq.ch.length / 2 ? `<p class="kd-note">⚠️ Phần lớn ngày trong file không thuộc tháng ${th}/${kq.thang.slice(0, 4)} — kiểm tra lại file hoặc ô Tháng.</p>` : ''}
        ${kq.bo.length ? `<p class="kd-note">⚠️ Bỏ qua (không đọc được ngày): ${kq.bo.map(esc).join(' · ')}</p>` : ''}
        <button class="btn wide" id="ks">💾 Lưu lịch tháng ${th}</button>`;
      $('#ks').onclick = async () => { const s2 = $('#ks'); s2.disabled = true; s2.textContent = '⏳ Đang lưu…';
        try { await api.kdLuu({ thang: kq.thang, ch: kq.ch, viec: kq.viec });
          if (link && link !== (S.settings && S.settings.KD_LINK)) { await api.setSetting('KD_LINK', link).catch(() => {}); S.settings = { ...(S.settings || {}), KD_LINK: link }; } await loadAll(true); toast('Đã cập nhật lịch cơ hội tháng ' + th, 'ok'); sh.close(); TAB = 'ch'; render(v, []); }
        catch (e) { toast(errMsg(e), 'err'); s2.disabled = false; s2.textContent = '💾 Lưu lịch tháng ' + th; } };
    } catch (e) { $('#kp').innerHTML = `<p class="kd-note">⚠️ ${esc(errMsg(e))}</p>`; }
    b.disabled = false; b.textContent = '📥 Đọc lại';
  };
}
