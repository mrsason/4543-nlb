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

/* vẽ ảnh đăng: box AI trả theo thang 0–1000 [ymin, xmin, ymax, xmax] */
export async function veAnh(cv, img, boxes, che = true) {
  cv.width = cv.height = S; const g = cv.getContext('2d');
  g.filter = 'blur(32px) brightness(.85)'; g.drawImage(img, -S * .1, -S * .1, S * 1.2, S * 1.2); g.filter = 'none';
  const k = Math.min(S / img.width, S / img.height), w = img.width * k, h = img.height * k, x = (S - w) / 2, y = (S - h) / 2;
  g.drawImage(img, x, y, w, h);
  if (che) for (const b of boxes || []) {
    const [y0, x0, y1, x1] = b.map(Number); if (![y0, x0, y1, x1].every(isFinite) || y1 <= y0 || x1 <= x0) continue;
    const bx = x + x0 / 1000 * w - 4, by = y + y0 / 1000 * h - 4, bw = (x1 - x0) / 1000 * w + 8, bh = (y1 - y0) / 1000 * h + 8;
    if (bw > w * .55) { // dải ngang (tên / địa chỉ shop khác ở đầu, chân ảnh) → dải xanh tên shop mình
      const gr = g.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, '#0a63c9'); gr.addColorStop(1, '#064a9a'); g.fillStyle = gr; g.fillRect(x, by, w, bh);
      g.fillStyle = '#FFE600'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 800 ${Math.min(bh * .55, 44)}px Montserrat, Inter, sans-serif`;
      g.fillText('Điện Máy Xanh · 251 Nguyễn Lương Bằng', S / 2, by + bh / 2, w * .94); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    } else { // mảng nhỏ (sticker, SĐT, địa chỉ) → làm mờ hẳn chỗ đó
      g.save(); g.beginPath(); g.roundRect(bx, by, bw, bh, 12); g.clip(); g.filter = 'blur(18px)'; g.drawImage(cv, bx - 40, by - 40, bw + 80, bh + 80, bx - 40, by - 40, bw + 80, bh + 80); g.filter = 'none';
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fill(); g.restore();
    }
  }
  const L = await logo(), lw = S * .62, lh = lw * L.height / L.width;
  g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18; g.shadowOffsetY = 6; g.drawImage(L, S * .03, S - lh - S * .03, lw, lh); g.restore();
}

export function dangTuAnhCard() {
  return card('📸 Đăng bài từ ảnh nguồn', `<label class="pick"><input type="file" accept="image/*" id="dtaf" hidden><b>📷 Chọn ảnh nguồn</b><small>AI che tên / địa chỉ shop khác, gắn logo shop, viết bài · anh duyệt rồi đăng</small></label>
    <input id="dtag" class="dta-g" placeholder="Ghi chú thêm cho AI (không bắt buộc): giá, quà, thời gian…">
    <div id="dtab" class="dta"></div>`, 'b', 'Quản lý');
}

export function dangTuAnhBind(root, after) {
  const f = root.querySelector('#dtaf'), box = root.querySelector('#dtab'); if (!f) return;
  let img = null, r = null, che = true;
  const ve = async () => { const cv = box.querySelector('#dtac'); if (cv) await veAnh(cv, img, r?.che, che); };
  const viet = async (lai) => {
    box.querySelector('.dta-st') && (box.querySelector('.dta-st').textContent = '🤖 AI đang đọc ảnh, viết bài…');
    r = await api.fn('anh_viet', { img: { m: 'image/jpeg', b: nho(img) }, ghi: root.querySelector('#dtag').value.trim().slice(0, 500), lai: !!lai });
    return r;
  };
  const show = async () => {
    box.innerHTML = `<div class="dta-two"><figure><img src="${esc(img.src)}"><figcaption>Ảnh nguồn</figcaption></figure><figure><canvas id="dtac"></canvas><figcaption>Ảnh sẽ đăng · 1080×1080</figcaption></figure></div>
      <div class="chips">${(r.che || []).length ? `<span class="ok">✓ Che ${(r.che || []).length} chỗ: ${esc((r.che_gi || []).join(', ').slice(0, 80) || 'tên / địa chỉ shop khác')}</span>` : '<span class="ok">✓ Không thấy tên / địa chỉ shop khác</span>'}
        <span class="ok">✓ Logo shop</span>${(r.canh_bao || []).map(c => `<span class="w">⚠️ ${esc(c)}</span>`).join('')}</div>
      ${(r.che || []).length ? `<label class="dta-tg"><input type="checkbox" id="dtache" ${che ? 'checked' : ''}> Che chỗ shop khác</label>` : ''}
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
    try { img = await fileImg(fl); che = true; await viet(); await show(); }
    catch (e) { box.innerHTML = `<div class="note bad">${esc(errMsg(e))}</div>`; }
  });
  box.addEventListener('change', e => { if (e.target.id === 'dtache') { che = e.target.checked; ve(); } });
  box.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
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
