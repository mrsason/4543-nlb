/* Tiện ích giao diện dùng chung */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');
export const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '–' : Number(x).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
export const pct = x => (x == null || !isFinite(x)) ? '–' : Math.round(x) + '%';
export const cls = p => p == null ? 'na' : p >= 100 - 1e-9 ? 'ok' : p >= 70 ? 'mid' : 'low';

/* ---- ngày giờ (luôn theo giờ Việt Nam) ---- */
const TZ = 'Asia/Ho_Chi_Minh';
export const vnDate = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
export const vnHM = (d = new Date()) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(d));
export const addDays = (ymd, n) => { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
export const dowOf = ymd => { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay() || 7; }; // 1 = T2 … 7 = CN
export const DOW = ['', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
export const DOWL = ['', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
export const dm = ymd => ymd ? ymd.slice(8, 10) + '/' + ymd.slice(5, 7) : '';
export const dayLabel = ymd => DOW[dowOf(ymd)] + ' ' + dm(ymd);
export const mondayOf = ymd => addDays(ymd, 1 - dowOf(ymd));
export const tsDay = ts => vnDate(new Date(ts));
export const when = ts => { const d = tsDay(ts), t = vnDate(); return (d === t ? '' : d === addDays(t, 1) ? 'mai ' : d === addDays(t, -1) ? 'hôm qua ' : dm(d) + ' ') + vnHM(ts); };
export const minsTxt = m => { m = Math.round(Math.abs(m)); return m < 60 ? m + ' phút' : m < 1440 ? Math.floor(m / 60) + ' giờ' + (m % 60 ? ' ' + (m % 60) + ' phút' : '') : Math.floor(m / 1440) + ' ngày'; };

/* ---- thông báo nhỏ ---- */
export function toast(t, kind = '') {
  let d = $('#toast'); if (!d) { d = document.createElement('div'); d.id = 'toast'; document.body.appendChild(d); }
  d.className = 'toast on ' + kind; d.textContent = t; clearTimeout(d._t); d._t = setTimeout(() => d.className = 'toast', 2600);
}
export const errMsg = e => { const m = String(e?.message || e || 'Lỗi').replace(/^.*?ERROR:\s*/, ''); return /Failed to fetch|NetworkError|Load failed/i.test(m) ? 'Mất mạng, chưa gửi được. Kiểm tra mạng rồi bấm lại' : m; };

/* ---- hộp thoại trượt từ dưới ---- */
export function sheet(html, { title = '', onClose } = {}) {
  const w = document.createElement('div'); w.className = 'sheet-wrap';
  w.innerHTML = `<div class="sheet" role="dialog"><div class="sheet-h"><b>${title}</b><button class="x" aria-label="Đóng">✕</button></div><div class="sheet-b">${html}</div></div>`;
  let cw = null, sua = false, hoi = -1e9; const mo = performance.now();
  const close = () => { if (w.classList.contains('out')) return; w.classList.add('out'); setTimeout(() => w.remove(), 180); cw?.destroy(); onClose && onClose();
    if (!document.querySelector('.sheet-wrap:not(.out)')) document.body.classList.remove('noscroll'); };
  // có nhập dở (ảnh, chữ, số, ô tick) thì chạm nền / ✕ / nút Quay lại phải bấm 2 lần mới bỏ
  const chan = () => { if (!sua || performance.now() - hoi < 3000) return false; hoi = performance.now(); toast('Chưa lưu! Bấm lần nữa để bỏ', 'warn'); return true; };
  w.addEventListener('input', () => { sua = true; }); w.addEventListener('change', () => { sua = true; });
  w.addEventListener('click', e => { if (e.target !== w && !e.target.closest('.x')) return; if (performance.now() - mo < 400 || chan()) return; close(); });
  if (window.CloseWatcher) try { cw = new CloseWatcher(); cw.oncancel = e => { if (chan()) e.preventDefault(); }; cw.onclose = () => close(); } catch (e) { cw = null; }
  document.body.appendChild(w); document.body.classList.add('noscroll');
  requestAnimationFrame(() => w.classList.add('in'));
  return { el: w.querySelector('.sheet-b'), close, clean: () => { sua = false; }, dirty: () => { sua = true; } };
}
export function confirmBox(msg, ok = 'Đồng ý') {
  return new Promise(res => {
    const s = sheet(`<p class="cf">${msg}</p><div class="row2"><button class="btn ghost" data-v="0">Huỷ</button><button class="btn" data-v="1">${ok}</button></div>`, { title: 'Xác nhận', onClose: () => res(false) });
    s.el.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { res(b.dataset.v === '1'); s.close(); } });
  });
}
export function zoom(src) {
  const w = document.createElement('div'); w.className = 'zoom'; w.innerHTML = `<img src="${esc(src)}" alt="Ảnh">`;
  w.onclick = () => w.remove(); document.body.appendChild(w);
}

/* ---- nén ảnh trước khi tải lên (≈ 1280px, JPEG 0.72) ---- */
export function compress(file, max = 1024, q = 0.6) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file); const im = new Image();
    im.onload = () => {
      let { width: w, height: h } = im; const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h);
      c.toBlob(b => { URL.revokeObjectURL(url); b ? ok(b) : no(new Error('Không nén được ảnh')); }, 'image/jpeg', q);
    };
    im.onerror = () => { URL.revokeObjectURL(url); no(new Error('Không đọc được ảnh')); };
    im.src = url;
  });
}

/* ---- khối dùng chung ---- */
export const initials = n => { const p = String(n || '?').trim().split(/\s+/); return p[p.length - 1] || '?'; };   // tên gọi đầy đủ: Như, Cường, Trinh…
const AV = ['#1f4e9c', '#a31f4b', '#1c7a44', '#9a6a00', '#5b3fa0', '#0f7c8c', '#b5541c', '#3e4c5c'];
export const avatar = (name, id = '') => { let h = 0; for (const c of String(id || name)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const t = initials(name), k = [1, 1, 1, .95, .86, .74, .64][Math.min(6, [...t].length)] || .56; return `<span class="av" style="background:${AV[h % AV.length]}"><b style="font-size:${k}em">${esc(t)}</b></span>`; };
export const pill = p => `<span class="pl ${cls(p)}">${pct(p)}</span>`;
export const bar = (p, mark, c) => `<div class="bar"><i class="${c || cls(p)}" style="width:${Math.max(0, Math.min(100, p || 0))}%"></i>${mark != null ? `<b style="left:${Math.min(100, mark)}%"></b>` : ''}</div>`;
export const kpi = (l, v, c = '', s = '') => `<div class="kp ${c}"><div class="l">${l}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
export const card = (title, body, band = '', right = '') => `<section class="card">${title ? `<div class="band ${band}"><span>${title}</span>${right ? `<small>${right}</small>` : ''}</div>` : ''}<div class="cb">${body}</div></section>`;
export const seg = (name, opts, cur) => `<div class="seg" data-seg="${name}">${opts.map(([v, l]) => `<button class="${v === cur ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`;
export const empty = t => `<div class="empty">${t}</div>`;
