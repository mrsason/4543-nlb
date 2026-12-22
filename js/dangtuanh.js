/* 📸 Đăng bài từ ảnh nguồn (QL): AI đọc ảnh → chỉ chỗ có tên / địa chỉ shop khác + viết bài;
   máy vá nền chỗ shop khác, gắn dải logo shop (giữ tỉ lệ ảnh gốc) → QL duyệt → 1 bấm đăng fanpage + giao NV share */
import { api } from './api.js';
import { esc, toast, errMsg, card } from './ui.js';

let LOGO = null;
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Không mở được ảnh')); i.src = src; });
const logo = async () => LOGO || (LOGO = await loadImg('icons/logo-shop.png'));
const fileImg = f => new Promise((ok, no) => { const u = URL.createObjectURL(f); loadImg(u).then(i => ok(i), no); });
/* ảnh gửi AI: thu nhỏ ≤1600px, JPEG */
function nho(img, max = 1600) { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.88).split(',')[1]; }

/* ảnh đăng: canvas → JPEG ≤1600px (đủ nét cho Facebook, nhẹ để mạng 4G gửi nhanh) */
function raBlob(cv, max = 1600) { let c = cv; const k = Math.min(1, max / Math.max(cv.width, cv.height));
  if (k < 1) { c = document.createElement('canvas'); c.width = Math.round(cv.width * k); c.height = Math.round(cv.height * k); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); }
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Không xuất được ảnh – anh thử lại')), 'image/jpeg', 0.9)); }

/* vẽ ảnh đăng: box AI trả theo thang 0–1000 [ymin, xmin, ymax, xmax]
   Giữ đúng tỉ lệ ảnh gốc (không ép vuông, không nền mờ). Chỗ shop khác / thông tin nội bộ → "vá nền" (lấp bằng màu nền xung quanh,
   như tẩy đi). Logo shop mặc định nằm trên 1 dải nối liền nền phía trên ảnh (kiểu poster); có thể chọn dải dưới hoặc góc nhỏ. */
const VT = [['top', '⬆ Dải trên'], ['bot', '⬇ Dải dưới'], ['tl', '↖'], ['tr', '↗'], ['bl', '↙'], ['br', '↘']];
const VT_CU = { band: 'bot', bc: 'bot', tc: 'top', auto: 'top' };
const W_MAX = 1440;
/* vá nền: màu nền chủ đạo của ảnh (trung vị viền ảnh) → lấy các điểm quanh vùng cần xoá có màu gần màu nền,
   khớp 1 mặt phẳng màu (nền gradient) rồi tô vùng xoá bằng mặt phẳng đó, viền mềm. Không lấy màu chữ / khung giá / sản phẩm sát bên. */
function nenChinh(g) { const W = g.canvas.width, H = g.canvas.height, n = Math.max(2, Math.round(Math.min(W, H) * .02)), ch = [[], [], []];
  for (const [x, y, w, h] of [[0, 0, W, n], [0, H - n, W, n], [0, 0, n, H], [W - n, 0, n, H]]) { const p = g.getImageData(x, y, w, h).data;
    for (let i = 0; i < p.length; i += 12) { ch[0].push(p[i]); ch[1].push(p[i + 1]); ch[2].push(p[i + 2]); } }
  return ch.map(a => a.sort((u, v) => u - v)[a.length >> 1]); }
function vaNen(g, x, y, w, h, BG) {
  const Wc = g.canvas.width, Hc = g.canvas.height, pad = Math.round(Math.max(24, Math.min(w, h) * .6));
  const X0 = Math.max(0, Math.floor(x - pad)), Y0 = Math.max(0, Math.floor(y - pad)), X1 = Math.min(Wc, Math.ceil(x + w + pad)), Y1 = Math.min(Hc, Math.ceil(y + h + pad));
  const rw = X1 - X0, rh = Y1 - Y0; if (rw < 3 || rh < 3) return; const im = g.getImageData(X0, Y0, rw, rh), d = im.data;
  const lo = (i, j) => { const gx = X0 + i, gy = Y0 + j; return gx >= x && gx < x + w && gy >= y && gy < y + h; };
  // điểm nền quanh vùng xoá → khớp mặt phẳng c = a + b·u + c·v (u, v chuẩn hoá về -1..1)
  const S = Array.from({ length: 3 }, () => [0, 0, 0]), A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; let n = 0;
  for (let j = 0; j < rh; j += 2) for (let i = 0; i < rw; i += 2) { if (lo(i, j)) continue; const k = (j * rw + i) * 4;
    if (Math.abs(d[k] - BG[0]) + Math.abs(d[k + 1] - BG[1]) + Math.abs(d[k + 2] - BG[2]) > 70) continue;
    const u = i / rw * 2 - 1, v = j / rh * 2 - 1, f = [1, u, v]; n++;
    for (let p = 0; p < 3; p++) { for (let q = 0; q < 3; q++) A[p][q] += f[p] * f[q]; for (let c = 0; c < 3; c++) S[c][p] += f[p] * d[k + c]; } }
  let P = [[BG[0], 0, 0], [BG[1], 0, 0], [BG[2], 0, 0]];
  if (n > 30) { const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D = det(A); if (Math.abs(D) > 1e-6) P = S.map(b => [0, 1, 2].map(col => det(A.map((r, ri) => r.map((v, ci) => ci === col ? b[ri] : v))) / D));
    if (n < 200) P = P.map(([a]) => [a, 0, 0]); }   // ít điểm nền → tô 1 màu cho chắc
  const fe = Math.max(3, Math.min(w, h) * .06); // viền mềm
  for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) { if (!lo(i, j)) continue; const gx = X0 + i, gy = Y0 + j, k = (j * rw + i) * 4;
    const t = Math.min(1, Math.min(gx - x, x + w - gx, gy - y, y + h - gy) / fe), u = i / rw * 2 - 1, v = j / rh * 2 - 1;
    for (let c = 0; c < 3; c++) { const val = P[c][0] + P[c][1] * u + P[c][2] * v; d[k + c] = d[k + c] * (1 - t) + Math.max(0, Math.min(255, val)) * t; } }
  g.putImageData(im, X0, Y0);
}
/* khung xoá (thang 0–1) – nới viền vì AI hay khoanh hụt; dùng chung cho vá nền và AI */
function lo(b, W, H) { const [y0, x0, y1, x1] = b.map(Number); if (![y0, x0, y1, x1].every(isFinite) || y1 <= y0 || x1 <= x0) return null;
  const bw = (x1 - x0) / 1000 * W, bh = (y1 - y0) / 1000 * H, ex = Math.max(6, W * .012), ey = Math.max(6, W * .012) + bh * .08;
  return { x: Math.max(0, x0 / 1000 * W - ex), y: Math.max(0, y0 / 1000 * H - ey), x2: Math.min(W, x1 / 1000 * W + ex), y2: Math.min(H, y1 / 1000 * H + ey) }; }
/* mảnh cắt gửi AI: khung xoá + phần nền xung quanh để AI hiểu ngữ cảnh (thang 0–1 của ảnh) */
function manh(b, W, H) { const h = lo(b, W, H); if (!h) return null; const m = Math.max(h.x2 - h.x, h.y2 - h.y) * .6 + Math.min(W, H) * .06;
  const c = { x: Math.max(0, h.x - m), y: Math.max(0, h.y - m), x2: Math.min(W, h.x2 + m), y2: Math.min(H, h.y2 + m) };
  return { c: { x: c.x / W, y: c.y / H, w: (c.x2 - c.x) / W, h: (c.y2 - c.y) / H }, khung: [(h.y - c.y) / (c.y2 - c.y), (h.x - c.x) / (c.x2 - c.x), (h.y2 - c.y) / (c.y2 - c.y), (h.x2 - c.x) / (c.x2 - c.x)].map(v => Math.round(v * 1000)) }; }
/* dán mảnh AI: CHỈ trong khung xoá (viền mềm) → phần còn lại của ảnh giữ nguyên từng điểm ảnh, chữ / giá không thể bị đổi */
function danAi(g, p, W, H) { const cx = p.c.x * W, cy = p.c.y * H, cw = p.c.w * W, ch = p.c.h * H, [ky0, kx0, ky1, kx1] = p.khung.map(v => v / 1000);
  const hx = cx + kx0 * cw, hy = cy + ky0 * ch, hw = (kx1 - kx0) * cw, hh = (ky1 - ky0) * ch, fe = Math.max(3, Math.min(hw, hh) * .06);
  const t = document.createElement('canvas'); t.width = Math.ceil(cw); t.height = Math.ceil(ch); const tg = t.getContext('2d'); tg.drawImage(p.img, 0, 0, cw, ch);
  const m = document.createElement('canvas'); m.width = t.width; m.height = t.height; const mg = m.getContext('2d'); mg.filter = `blur(${fe / 2}px)`; mg.fillStyle = '#000';
  mg.fillRect(hx - cx + fe / 2, hy - cy + fe / 2, hw - fe, hh - fe); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(m, 0, 0); g.drawImage(t, cx, cy); }
function veGoc(cv, img, boxes, che, ai) {
  const k = Math.min(1, W_MAX / img.width), w = Math.round(img.width * k), h = Math.round(img.height * k);
  cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
  const BG = che && (boxes || []).length ? nenChinh(g) : null;
  if (che) (boxes || []).forEach((b, i) => { const q = lo(b, w, h); if (!q) return;
    if (ai && ai[i]) danAi(g, ai[i], w, h); else vaNen(g, q.x, q.y, q.x2 - q.x, q.y2 - q.y, BG); });
  return { w, h };
}
const tren = (b, w, h) => ({ x: b[1] / 1000 * w, y: b[0] / 1000 * h, w: (b[3] - b[1]) / 1000 * w, h: (b[2] - b[0]) / 1000 * h });
const giao = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)) / (a.w * a.h);
/* góc nhỏ: chấm điểm độ rối + tránh nội dung chính */
function chonGoc(cv, giu, L) {
  const W = cv.width, H = cv.height, lw = W * .42, lh = lw * L.height / L.width, m = W * .03, N = 200, t = document.createElement('canvas'); t.width = t.height = N;
  const tg = t.getContext('2d'); tg.drawImage(cv, 0, 0, N, N); const px = tg.getImageData(0, 0, N, N).data, Y = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) Y[i] = .299 * px[i * 4] + .587 * px[i * 4 + 1] + .114 * px[i * 4 + 2];
  const roi = r => { const x0 = Math.max(1, Math.floor(r.x / W * N)), y0 = Math.max(1, Math.floor(r.y / H * N)), x1 = Math.min(N - 1, Math.ceil((r.x + r.w) / W * N)), y1 = Math.min(N - 1, Math.ceil((r.y + r.h) / H * N));
    let s = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * N + x; s += Math.abs(Y[i + 1] - Y[i - 1]) + Math.abs(Y[i + N] - Y[i - N]); n++; } return n ? s / n : 99; };
  const G = (giu || []).map(b => tren(b, W, H));
  return [['tl', m, m], ['tr', W - lw - m, m], ['bl', m, H - lh - m], ['br', W - lw - m, H - lh - m]].map(([v, x, y]) => {
    const r = { x, y, w: lw, h: lh }; let d0 = roi(r); for (const q of G) d0 += 150 * giao(r, q); return { v, ...r, d: d0 }; }).sort((a, b) => a.d - b.d);
}
/* dải logo nối liền nền: kéo dài hàng điểm ảnh sát mép trên / dưới của ảnh rồi làm mịn, đặt logo giữa */
function veDai(cv, L, tren1) {
  const W = cv.width, H = cv.height, lw = W * .88, lh = lw * L.height / L.width, bh = Math.round(lh + W * .07);
  const t = document.createElement('canvas'); t.width = W; t.height = H + bh; const g = t.getContext('2d');
  const oy = tren1 ? bh : 0; g.drawImage(cv, 0, oy);
  // màu dải = màu nền chủ đạo (trung vị) của mép ảnh → dải liền màu, sạch, không kéo theo chữ / hình sát mép
  const sh = Math.max(4, Math.round(H * .04)), px = cv.getContext('2d').getImageData(0, tren1 ? 0 : H - sh, W, sh).data, ch = [[], [], []];
  for (let i = 0; i < px.length; i += 16) { ch[0].push(px[i]); ch[1].push(px[i + 1]); ch[2].push(px[i + 2]); }
  const [R, G, B] = ch.map(a => a.sort((x, y) => x - y)[a.length >> 1]), mau = (al) => `rgba(${R},${G},${B},${al})`;
  g.fillStyle = mau(1); g.fillRect(0, tren1 ? 0 : H, W, bh);
  const f = Math.round(W * .035), gm = g.createLinearGradient(0, tren1 ? bh : H, 0, tren1 ? bh + f : H - f); gm.addColorStop(0, mau(1)); gm.addColorStop(1, mau(0));
  g.fillStyle = gm; g.fillRect(0, tren1 ? bh : H - f, W, f); // nối mềm dải với ảnh
  g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = W * .02; g.shadowOffsetY = W * .006;
  g.drawImage(L, (W - lw) / 2, tren1 ? (bh - lh) / 2 + W * .008 : H + (bh - lh) / 2 - W * .008, lw, lh); g.restore();
  cv.width = W; cv.height = H + bh; cv.getContext('2d').drawImage(t, 0, 0);
}
/* gan = gắn logo; ảnh sạch & không gắn logo → giữ NGUYÊN ảnh gốc */
export async function veAnh(cv, img, r, che = true, vt = 'top', gan = true, ai = null) {
  const coChe = che && (r?.che || []).length; vt = VT_CU[vt] || vt;
  if (!gan && !coChe) { const k = Math.min(1, 2048 / Math.max(img.width, img.height)); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); return 'goc'; }
  veGoc(cv, img, r?.che, che, ai); if (!gan) return 'khong';
  const L = await logo();
  if (vt === 'top' || vt === 'bot') { veDai(cv, L, vt === 'top'); return vt; }
  const ds = chonGoc(cv, r?.giu, L), p = ds.find(x => x.v === vt) || ds[0];
  const g = cv.getContext('2d'); g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18; g.shadowOffsetY = 6; g.drawImage(L, p.x, p.y, p.w, p.h); g.restore();
  return p.v;
}

export function dangTuAnhCard() {
  return card('📸 Đăng bài từ ảnh nguồn', `<label class="pick"><input type="file" accept="image/*" id="dtaf" hidden><b>📷 Chọn ảnh nguồn</b><small>Ảnh sạch giữ nguyên · ảnh có tên / địa chỉ shop khác thì che + gắn logo shop · AI viết bài · anh duyệt rồi đăng</small></label>
    <input id="dtag" class="dta-g" placeholder="Ghi chú thêm cho AI (không bắt buộc): giá, quà, thời gian…">
    <div id="dtab" class="dta"></div>
    <details class="dta-kn" id="dtakn"><summary>⚙️ Kết nối AI sửa ảnh (miễn phí) <span id="dtakst" class="mut"></span></summary>
      <ol class="mut sm"><li>Mở <a href="https://dash.cloudflare.com/sign-up" target="_blank" rel="noopener">dash.cloudflare.com</a> → tạo tài khoản miễn phí (không cần thẻ).</li>
        <li>Vào <a href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener">API Tokens</a> → Create Token → mẫu <b>Workers AI</b> → Create → chép token.</li>
        <li>Account ID: ở trang chủ tài khoản (cột phải, dòng "Account ID") hoặc trên thanh địa chỉ dash.cloudflare.com/<b>xxxxxxxx</b>.</li></ol>
      <input id="dtaacc" placeholder="Account ID (32 ký tự)" autocomplete="off"><input id="dtatok" type="password" placeholder="API Token" autocomplete="off">
      <button class="btn sm" id="dtaluu">💾 Lưu & kiểm khoá</button><p class="mut sm">Khoá lưu trên máy chủ, không hiện lại, nhân viên không xem được.</p></details>`, 'b', 'Quản lý');
}

export function dangTuAnhBind(root, after) {
  const f = root.querySelector('#dtaf'), box = root.querySelector('#dtab'); if (!f) return;
  const kst = root.querySelector('#dtakst'), kn = () => api.fn('anh_ai_co').then(x => { if (kst) kst.textContent = x.co ? '· ✅ đã kết nối' : '· chưa kết nối'; }).catch(() => { });
  kn();
  root.querySelector('#dtaluu')?.addEventListener('click', async e => { const b = e.currentTarget, rawA = root.querySelector('#dtaacc').value, rawT = root.querySelector('#dtatok').value;
    // dán nhầm cả câu lệnh curl / có dấu cách, xuống dòng, ngoặc → tự lọc ra đúng khoá
    const acc = (rawA.match(/[0-9a-f]{32}/i) || [rawA.trim()])[0], tok = (rawT.match(/Bearer\s+([A-Za-z0-9_\-.]{30,})/) || [])[1] || (rawT.match(/[A-Za-z0-9_\-.]{30,}/g) || [rawT.trim()]).sort((x, y) => y.length - x.length)[0];
    if (!acc || !tok) return toast('Nhập đủ Account ID và API Token', 'err'); b.disabled = true; b.textContent = '⏳ Đang kiểm khoá…';
    try { await api.fn('khoa_cf', { acc, tok }); root.querySelector('#dtatok').value = ''; toast('Đã kết nối AI sửa ảnh', 'ok'); kn(); root.querySelector('#dtakn').open = false; }
    catch (er) { toast(errMsg(er), 'err'); } b.disabled = false; b.textContent = '💾 Lưu & kiểm khoá'; });
  let img = null, r = null, che = true, vt = 'top', gan = false, b64 = '', ai = {}, dungAi = true;
  const ve = async () => { const cv = box.querySelector('#dtac'); if (!cv) return; const v = await veAnh(cv, img, r, che, vt, gan, dungAi ? ai : null);
    box.querySelectorAll('[data-vt]').forEach(b => b.classList.toggle('on', !gan ? b.dataset.vt === 'no' : b.dataset.vt === v));
        const cap = box.querySelector('#dtacap'); if (cap) cap.textContent = v === 'goc' ? 'Giữ nguyên ảnh gốc' : `Ảnh sẽ đăng · ${cv.width}×${cv.height}`; };
  const viet = async (lai) => {
    r = await api.fn('anh_viet', { img: { m: 'image/jpeg', b: b64 }, ghi: root.querySelector('#dtag').value.trim().slice(0, 500), lai: !!lai });
    gan = (r.che || []).length > 0; return r;
  };
  const show = async (giuBai) => {
    const bai = giuBai ?? r.bai ?? '';
    box.innerHTML = `<div class="dta-two"><figure><img src="${esc(img.src)}"><figcaption>Ảnh nguồn</figcaption></figure><figure><canvas id="dtac"></canvas><figcaption id="dtacap">Ảnh sẽ đăng</figcaption></figure></div>
      <div class="chips">${(r.che || []).length ? `<span class="w">✂️ Che ${(r.che || []).length} chỗ: ${esc((r.che_gi || []).join(', ').slice(0, 80) || 'tên / địa chỉ shop khác')}</span>` : '<span class="ok">✓ Ảnh sạch – không có tên / địa chỉ shop khác</span>'}
        ${(r.canh_bao || []).map(c => `<span class="w">⚠️ ${esc(c)}</span>`).join('')}${r.tra_loi ? `<span class="ok">🤖 ${esc(r.tra_loi)}</span>` : ''}</div>
      ${(r.che || []).length ? `<label class="dta-tg"><input type="checkbox" id="dtache" ${che ? 'checked' : ''}> Che chỗ shop khác</label>
        <div class="dta-ai"><button class="btn sm" id="dtaai">✨ Xoá đẹp bằng AI</button>${Object.keys(ai).length ? `<label><input type="checkbox" id="dtaaid" ${dungAi ? 'checked' : ''}> Dùng bản AI (${Object.keys(ai).length}/${r.che.length} chỗ)</label>` : '<small class="mut">AI vẽ lại nền chỗ cần xoá · chữ, giá ngoài khung giữ nguyên</small>'}</div>` : ''}
      <div class="dta-vt"><span>Logo:</span><button data-vt="no">Không gắn</button>${VT.map(([k, t]) => `<button data-vt="${k}">${t}</button>`).join('')}</div>
      <div class="dta-yc"><input id="dtay" placeholder="Ảnh / bài sai? Gõ yêu cầu sửa (vd: che thêm SĐT góc dưới, logo sang góc phải, giá là 6.990.000đ)"><button class="btn sm" id="dtas">✏️ Sửa</button></div>
      <textarea id="dtat" rows="12">${esc(bai)}</textarea><div class="mut sm" id="dtan"></div>
      <div class="row2"><button class="btn ghost" id="dtav">🔁 Viết lại bài</button><button class="btn ghost" id="dtax">✖ Bỏ</button></div>
      <button class="btn wide" id="dtad">✅ Đăng fanpage + giao NV share</button>
      <p class="mut sm">Bấm 1 lần: đăng ảnh + bài lên fanpage shop, rồi tự đưa bài vào việc Share bài của nhân viên.</p>`;
    const dem = () => { const t = box.querySelector('#dtat').value, n = t.split('\n').filter(l => l.trim()).length; box.querySelector('#dtan').textContent = `${n}/10 dòng · ${t.length} ký tự` + (n > 10 ? ' – quá 10 dòng' : ''); };
    box.querySelector('#dtat').addEventListener('input', dem); dem(); await ve();
  };
  f.addEventListener('change', async () => {
    const fl = f.files[0]; f.value = ''; if (!fl) return;
    box.innerHTML = '<div class="dta-st note">🤖 AI đang đọc ảnh, viết bài… (khoảng 20–40 giây)</div>';
    let buoc = 'mở ảnh';
    try { img = await fileImg(fl); b64 = nho(img); che = true; vt = 'top'; ai = {}; buoc = 'AI đọc ảnh'; await viet(); buoc = 'vẽ ảnh'; await show(); }
    catch (e) { const m = 'Lỗi khi ' + buoc + ': ' + errMsg(e); api.anhLog('anh_viet', m + ` · ${fl.type || '?'} ${Math.round(fl.size / 1024)}KB`, Math.round(b64.length * .75 / 1024));
      box.innerHTML = `<div class="note bad">${esc(m)}<br><small>Anh chọn lại ảnh hoặc chụp màn hình ảnh rồi chọn ảnh chụp.</small></div>`; }
  });
  box.addEventListener('change', e => { if (e.target.id === 'dtache') { che = e.target.checked; ve(); } if (e.target.id === 'dtaaid') { dungAi = e.target.checked; ve(); } });
  box.addEventListener('keydown', e => { if (e.target.id === 'dtay' && e.key === 'Enter') { e.preventDefault(); box.querySelector('#dtas')?.click(); } });
  box.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.vt) { if (b.dataset.vt === 'no') gan = false; else { gan = true; vt = b.dataset.vt; } ve(); return; }
    if (b.id === 'dtaai') { b.disabled = true; const bai = box.querySelector('#dtat').value; let ok = 0, loi = [];
      const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
      for (let i = 0; i < (r.che || []).length; i++) { b.textContent = `⏳ AI đang xoá ${i + 1}/${r.che.length}…`;
        const p = manh(r.che[i], W, H); if (!p) continue;
        const sx = p.c.x * W, sy = p.c.y * H, sw = p.c.w * W, sh = p.c.h * H, k = Math.min(1, 512 / Math.max(sw, sh)), c = document.createElement('canvas');
        c.width = Math.max(16, Math.round(sw * k)); c.height = Math.max(16, Math.round(sh * k)); c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
        const ko = 1024 / Math.max(sw, sh);
        try { const o = await api.fn('anh_ai', { img: c.toDataURL('image/jpeg', .92).split(',')[1], yc: (r.che_gi || [])[i] || 'nhãn quảng cáo', khung: p.khung, w: Math.round(sw * ko), h: Math.round(sh * ko) });
          if (!o.sach) { loi.push(`chỗ ${i + 1}: AI xoá chưa sạch${o.ly_do ? ' (' + o.ly_do + ')' : ''}`); api.anhLog('anh_ai', 'không sạch: ' + (o.ly_do || '') + ' ' + (o.chu || []).join('|')); continue; }
          ai[i] = { ...p, img: await loadImg(`data:${o.mime || 'image/png'};base64,${o.anh}`) }; ok++; }
        catch (er) { loi.push(errMsg(er)); api.anhLog('anh_ai', errMsg(er)); if (/Chưa kết nối|Hết lượt/.test(errMsg(er))) break; } }
      dungAi = true; await show(bai);
      if (ok) toast(`✨ AI đã xoá đẹp ${ok}/${r.che.length} chỗ` + (loi.length ? ' · chỗ còn lại giữ vá nền' : ''), 'ok');
      if (loi.length) toast(loi[0] + (ok ? '' : ' – giữ bản vá nền'), 'err');
      if (loi.some(x => /Chưa kết nối/.test(x))) { const d = root.querySelector('#dtakn'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth' }); } }
      return; }
    if (b.id === 'dtax') { box.innerHTML = ''; img = r = null; return; }
    if (b.id === 'dtav') { b.disabled = true; b.textContent = '⏳ Đang viết…'; try { const g0 = gan; await viet(true); gan = g0; await show(); } catch (er) { toast(errMsg(er), 'err'); b.disabled = false; b.textContent = '🔁 Viết lại bài'; } return; }
    if (b.id === 'dtas') { // ✏️ QL gõ yêu cầu sửa → AI sửa vùng che / logo / bài
      const yc = box.querySelector('#dtay').value.trim(); if (!yc) return toast('Gõ yêu cầu sửa trước', 'err');
      const bai = box.querySelector('#dtat').value; b.disabled = true; b.textContent = '⏳';
      try { const o = await api.fn('anh_sua', { img: { m: 'image/jpeg', b: b64 }, yc, bai, che: r.che || [], che_gi: r.che_gi || [], giu: r.giu || [], logo: gan, vt });
        r = { ...r, che: o.che ?? r.che, che_gi: o.che_gi ?? r.che_gi, giu: o.giu ?? r.giu, tra_loi: o.tra_loi || 'Đã sửa theo yêu cầu' };
        if (typeof o.logo === 'boolean') gan = o.logo; if (o.vt) vt = o.vt; if ((r.che || []).length) che = true; if (o.che) ai = {};
        await show(o.bai || bai); toast('Đã sửa theo yêu cầu', 'ok'); }
      catch (er) { api.anhLog('anh_sua', errMsg(er)); toast(errMsg(er), 'err'); b.disabled = false; b.textContent = '✏️ Sửa'; } return; }
    if (b.id === 'dtad') {
      const bai = box.querySelector('#dtat').value.trim(); if (!bai) return toast('Bài chưa có nội dung', 'err');
      if (bai.split('\n').filter(l => l.trim()).length > 10) return toast('Bài quá 10 dòng – anh rút gọn giúp em', 'err');
      b.disabled = true; b.textContent = '⏳ Đang đăng fanpage…';
      let kb = 0, buoc = 'xuất ảnh';
      try { const blob = await raBlob(box.querySelector('#dtac')); kb = Math.round(blob.size / 1024);
        buoc = 'tải ảnh'; b.textContent = '⏳ Đang tải ảnh…'; const path = await api.anhUp(blob);
        buoc = 'đăng fanpage'; b.textContent = '⏳ Đang đăng fanpage…';
        const o = await api.fn('anh_dang', { path, bai }); api.anhLog('anh_dang', null, kb); toast('Đã đăng fanpage + giao NV share', 'ok'); box.innerHTML = o?.url ? `<div class="note">✅ Đã đăng: <a href="${esc(o.url)}" target="_blank" rel="noopener">mở bài</a></div>` : ''; after && after(); }
      catch (er) { const m = 'Lỗi khi ' + buoc + ': ' + errMsg(er); api.anhLog('anh_dang', m, kb); toast(m, 'err'); b.disabled = false; b.textContent = '✅ Đăng fanpage + giao NV share'; }
    }
  });
}
