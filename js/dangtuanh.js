/* 📸 Đăng bài từ ảnh nguồn (QL): AI đọc ảnh → chỉ chỗ có tên / địa chỉ shop khác + viết bài;
   máy vẽ lại ảnh vuông 1080 (nền mờ, che chỗ shop khác, gắn logo shop) → QL duyệt → 1 bấm đăng fanpage + giao NV share */
import { api } from './api.js';
import { esc, toast, errMsg, card } from './ui.js';

const S = 1080;
let LOGO = null;
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Không mở được ảnh')); i.src = src; });
const logo = async () => LOGO || (LOGO = await loadImg('icons/logo-shop.png'));
const fileImg = f => new Promise((ok, no) => { const u = URL.createObjectURL(f); loadImg(u).then(i => ok(i), no); });
/* ảnh gửi AI: thu nhỏ ≤1600px, JPEG */
function nho(img, max = 1600) { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.88).split(',')[1]; }

/* vẽ ảnh đăng: box AI trả theo thang 0–1000 [ymin, xmin, ymax, xmax]
   Logo tự tìm chỗ trống: thử 6 vị trí (4 góc + giữa trên / dưới), chấm điểm độ "rối" của vùng ảnh (đường nét, chữ),
   phạt nếu đè lên nội dung chính AI đánh dấu (giu), thưởng nếu đè đúng chỗ shop khác đã che. Không có chỗ trống → thu nhỏ ảnh, logo nằm dải dưới. */
const VT = [['tl', '↖'], ['tr', '↗'], ['bl', '↙'], ['br', '↘'], ['tc', '⬆'], ['bc', '⬇'], ['band', '▭ Dải dưới']];
function dat(img, band) { const H = band ? S * .84 : S, k = Math.min(S / img.width, H / img.height), w = img.width * k, h = img.height * k;
  return { k, w, h, x: (S - w) / 2, y: band ? (H - h) / 2 + S * .01 : (S - h) / 2 }; }
const tren = (g, b) => ({ x: g.x + b[1] / 1000 * g.w, y: g.y + b[0] / 1000 * g.h, w: (b[3] - b[1]) / 1000 * g.w, h: (b[2] - b[0]) / 1000 * g.h });
const giao = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)) / (a.w * a.h);
function nen(cv, img, boxes, che, band) {
  const g = cv.getContext('2d'); cv.width = cv.height = S;
  g.filter = 'blur(32px) brightness(.85)'; g.drawImage(img, -S * .1, -S * .1, S * 1.2, S * 1.2); g.filter = 'none';
  const d = dat(img, band); g.drawImage(img, d.x, d.y, d.w, d.h);
  if (che) for (const b of boxes || []) {
    const [y0, x0, y1, x1] = b.map(Number); if (![y0, x0, y1, x1].every(isFinite) || y1 <= y0 || x1 <= x0) continue;
    const r = tren(d, b), bx = r.x - 4, by = r.y - 4, bw = r.w + 8, bh = r.h + 8;
    if (bw > d.w * .55) { // dải ngang tên / địa chỉ shop khác → dải xanh tên shop mình
      const gr = g.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, '#0a63c9'); gr.addColorStop(1, '#064a9a'); g.fillStyle = gr; g.fillRect(d.x, by, d.w, bh);
      g.fillStyle = '#FFE600'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 800 ${Math.min(bh * .55, 44)}px Montserrat, Inter, sans-serif`;
      g.fillText('Điện Máy Xanh · 251 Nguyễn Lương Bằng', S / 2, by + bh / 2, d.w * .94); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    } else { g.save(); g.beginPath(); g.roundRect(bx, by, bw, bh, 12); g.clip(); g.filter = 'blur(18px)'; g.drawImage(cv, bx - 40, by - 40, bw + 80, bh + 80, bx - 40, by - 40, bw + 80, bh + 80); g.filter = 'none';
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fill(); g.restore(); }
  }
  return d;
}
function choLogo(cv, d, giu, che, L, band) {
  const lw = S * .38, lh = lw * L.height / L.width, m = S * .025;
  if (band) return [{ v: 'band', x: (S - lw) / 2, y: S - lh - (S * .16 - lh) / 2 - S * .005, w: lw, h: lh, d: 0 }];
  const N = 216, t = document.createElement('canvas'); t.width = t.height = N; const tg = t.getContext('2d'); tg.drawImage(cv, 0, 0, N, N);
  const px = tg.getImageData(0, 0, N, N).data, Y = new Float32Array(N * N); for (let i = 0; i < N * N; i++) Y[i] = .299 * px[i * 4] + .587 * px[i * 4 + 1] + .114 * px[i * 4 + 2];
  const roi = r => { const x0 = Math.max(1, Math.floor(r.x / S * N)), y0 = Math.max(1, Math.floor(r.y / S * N)), x1 = Math.min(N - 1, Math.ceil((r.x + r.w) / S * N)), y1 = Math.min(N - 1, Math.ceil((r.y + r.h) / S * N));
    let s = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * N + x; s += Math.abs(Y[i + 1] - Y[i - 1]) + Math.abs(Y[i + N] - Y[i - N]); n++; } return n ? s / n : 99; };
  const G = (giu || []).map(b => tren(d, b)), C = (che || []).map(b => tren(d, b));
  return [['tl', m, m], ['tr', S - lw - m, m], ['bl', m, S - lh - m], ['br', S - lw - m, S - lh - m], ['tc', (S - lw) / 2, m], ['bc', (S - lw) / 2, S - lh - m]].map(([v, x, y]) => {
    const r = { x, y, w: lw, h: lh }; let d0 = roi(r); for (const q of G) d0 += 150 * giao(r, q); for (const q of C) d0 -= 15 * giao(r, q); return { v, ...r, d: d0 };
  }).sort((a, b) => a.d - b.d);
}
export async function veAnh(cv, img, r, che = true, vt = 'auto') {
  const L = await logo(); let band = vt === 'band', d = nen(cv, img, r?.che, che, band), ds = choLogo(cv, d, r?.giu, che ? r?.che : [], L, band);
  if (vt === 'auto' && ds[0].d > 38) { band = true; d = nen(cv, img, r?.che, che, true); ds = choLogo(cv, d, null, null, L, true); }   // ảnh kín chữ → dải dưới
  const p = vt === 'auto' || band ? ds[0] : (ds.find(x => x.v === vt) || ds[0]);
  const g = cv.getContext('2d'); g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18; g.shadowOffsetY = 6; g.drawImage(L, p.x, p.y, p.w, p.h); g.restore();
  return p.v;
}

export function dangTuAnhCard() {
  return card('📸 Đăng bài từ ảnh nguồn', `<label class="pick"><input type="file" accept="image/*" id="dtaf" hidden><b>📷 Chọn ảnh nguồn</b><small>AI che tên / địa chỉ shop khác, gắn logo shop, viết bài · anh duyệt rồi đăng</small></label>
    <input id="dtag" class="dta-g" placeholder="Ghi chú thêm cho AI (không bắt buộc): giá, quà, thời gian…">
    <div id="dtab" class="dta"></div>`, 'b', 'Quản lý');
}

export function dangTuAnhBind(root, after) {
  const f = root.querySelector('#dtaf'), box = root.querySelector('#dtab'); if (!f) return;
  let img = null, r = null, che = true, vt = 'auto';
  const ve = async () => { const cv = box.querySelector('#dtac'); if (!cv) return; const v = await veAnh(cv, img, r, che, vt);
    box.querySelectorAll('[data-vt]').forEach(b => b.classList.toggle('on', vt === 'auto' ? b.dataset.vt === 'auto' : b.dataset.vt === v)); const s = box.querySelector('#dtavt'); if (s) s.textContent = vt === 'auto' ? '(tự chọn: ' + (VT.find(x => x[0] === v) || [, v])[1] + ')' : ''; };
  const viet = async (lai) => {
    box.querySelector('.dta-st') && (box.querySelector('.dta-st').textContent = '🤖 AI đang đọc ảnh, viết bài…');
    r = await api.fn('anh_viet', { img: { m: 'image/jpeg', b: nho(img) }, ghi: root.querySelector('#dtag').value.trim().slice(0, 500), lai: !!lai });
    return r;
  };
  const show = async () => {
    box.innerHTML = `<div class="dta-two"><figure><img src="${esc(img.src)}"><figcaption>Ảnh nguồn</figcaption></figure><figure><canvas id="dtac"></canvas><figcaption>Ảnh sẽ đăng · 1080×1080</figcaption></figure></div>
      <div class="chips">${(r.che || []).length ? `<span class="ok">✓ Che ${(r.che || []).length} chỗ: ${esc((r.che_gi || []).join(', ').slice(0, 80) || 'tên / địa chỉ shop khác')}</span>` : '<span class="ok">✓ Không thấy tên / địa chỉ shop khác</span>'}
        <span class="ok">✓ Logo đặt chỗ trống</span>${(r.canh_bao || []).map(c => `<span class="w">⚠️ ${esc(c)}</span>`).join('')}</div>
      ${(r.che || []).length ? `<label class="dta-tg"><input type="checkbox" id="dtache" ${che ? 'checked' : ''}> Che chỗ shop khác</label>` : ''}
      <div class="dta-vt"><span>Logo:</span><button data-vt="auto">Tự động</button>${VT.map(([k, t]) => `<button data-vt="${k}">${t}</button>`).join('')}<small id="dtavt" class="mut"></small></div>
      <textarea id="dtat" rows="12">${esc(r.bai || '')}</textarea><div class="mut sm" id="dtan"></div>
      <div class="row2"><button class="btn ghost" id="dtav">🔁 Viết lại</button><button class="btn ghost" id="dtax">✖ Bỏ</button></div>
      <button class="btn wide" id="dtad">✅ Đăng fanpage + giao NV share</button>
      <p class="mut sm">Bấm 1 lần: đăng ảnh + bài lên fanpage shop, rồi tự đưa bài vào việc Share bài của nhân viên.</p>`;
    const dem = () => { const t = box.querySelector('#dtat').value, n = t.split('\n').filter(l => l.trim()).length; box.querySelector('#dtan').textContent = `${n}/10 dòng · ${t.length} ký tự` + (n > 10 ? ' – quá 10 dòng' : ''); };
    box.querySelector('#dtat').addEventListener('input', dem); dem(); await ve();
  };
  f.addEventListener('change', async () => {
    const fl = f.files[0]; f.value = ''; if (!fl) return;
    box.innerHTML = '<div class="dta-st note">🤖 AI đang đọc ảnh, viết bài… (khoảng 20–40 giây)</div>';
    try { img = await fileImg(fl); che = true; vt = 'auto'; await viet(); await show(); }
    catch (e) { box.innerHTML = `<div class="note bad">${esc(errMsg(e))}</div>`; }
  });
  box.addEventListener('change', e => { if (e.target.id === 'dtache') { che = e.target.checked; ve(); } });
  box.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.vt) { vt = b.dataset.vt; ve(); return; }
    if (b.id === 'dtax') { box.innerHTML = ''; img = r = null; return; }
    if (b.id === 'dtav') { b.disabled = true; b.textContent = '⏳ Đang viết…'; try { await viet(true); await show(); } catch (er) { toast(errMsg(er), 'err'); b.disabled = false; b.textContent = '🔁 Viết lại'; } return; }
    if (b.id === 'dtad') {
      const bai = box.querySelector('#dtat').value.trim(); if (!bai) return toast('Bài chưa có nội dung', 'err');
      if (bai.split('\n').filter(l => l.trim()).length > 10) return toast('Bài quá 10 dòng – anh rút gọn giúp em', 'err');
      b.disabled = true; b.textContent = '⏳ Đang đăng fanpage…';
      try { const jpg = box.querySelector('#dtac').toDataURL('image/jpeg', 0.9).split(',')[1];
        const o = await api.fn('anh_dang', { jpg, bai }); toast('Đã đăng fanpage + giao NV share', 'ok'); box.innerHTML = o?.url ? `<div class="note">✅ Đã đăng: <a href="${esc(o.url)}" target="_blank" rel="noopener">mở bài</a></div>` : ''; after && after(); }
      catch (er) { toast(errMsg(er), 'err'); b.disabled = false; b.textContent = '✅ Đăng fanpage + giao NV share'; }
    }
  });
}
