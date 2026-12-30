/* 📸 30/12 (Kha): từ 18h, ghép ảnh nộp việc Roadshow · Livestream · Share bài của cả shop thành 1 ảnh lưới → QL tải / gửi LINE báo cáo công ty */
import { esc, toast, vnDate } from './ui.js';

const LOAI = [['road', 'ROADSHOW', ['#c2410c', '#ea7a1f']], ['live', 'LIVESTREAM', ['#a31f4b', '#cf3f6e']], ['share', 'SHARE BÀI MẠNG XÃ HỘI', ['#1f4e9c', '#3a74d1']]];
const loaiOf = j => /livestream/i.test(j.title || '') ? 'live' : (j.cat === 'roadshow' || /roadshow/i.test(j.title || '')) ? 'road' : (j.cat === 'share' || /share bài/i.test(j.title || '')) ? 'share' : null;
export function gomAnh(jobs) {
  const G = { road: [], live: [], share: [] }, seen = new Set();
  jobs.filter(j => j.status === 'done' && loaiOf(j)).sort((a, b) => String(a.done_at).localeCompare(String(b.done_at)))
    .forEach(j => (j.photos || []).forEach(p => { if (!p || p.v || !p.u || seen.has(p.u)) return; seen.add(p.u); G[loaiOf(j)].push(p.u); }));
  return G;
}
const gioVN = () => +new Date().toLocaleString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', hour12: false });
export function luoiCard(jobs) {
  if (gioVN() < 18) return '';
  const G = gomAnh(jobs), n = G.road.length + G.live.length + G.share.length;
  if (!n) return '';
  return `<section class="card lu-c"><div class="band b"><span>📸 Ảnh báo cáo truyền thông hôm nay</span><small>${n} ảnh</small></div><div class="cb">
    <p class="mut sm" style="margin:0 0 8px">Roadshow ${G.road.length} · Livestream ${G.live.length} · Share bài ${G.share.length} — ghép thành 1 ảnh để gửi LINE báo cáo công ty.</p>
    <button class="btn wide" data-luoi>🖼️ Tạo ảnh tổng hợp</button><div class="lu-out"></div></div></section>`;
}
const nho = u => /lh3\.googleusercontent\.com\/d\/[^=?/]+$/.test(u) ? u + '=w520' : u;
const tai = u => new Promise(ok => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => ok(null); im.src = nho(u); setTimeout(() => ok(null), 25000); });
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export async function luoiTao(jobs, btn) {
  const out = btn.parentElement.querySelector('.lu-out'), goc = btn.textContent; btn.disabled = true;
  try {
    const G = gomAnh(jobs), all = LOAI.flatMap(([k]) => G[k]); let xong = 0;
    const IM = new Map(); await Promise.all(all.map(async u => { IM.set(u, await tai(u)); btn.textContent = `⏳ Đang tải ảnh ${++xong}/${all.length}…`; }));
    const S = 1.5, W = 1500 * S, P = 24 * S, COL = 8, GAP = 10 * S, IN = 14 * S, BAND = 70 * S, CW = W - 2 * P;
    const tw = (CW - 2 * IN - (COL - 1) * GAP) / COL, th = tw * 19 / 9;
    const secH = k => { const n = G[k].filter(u => IM.get(u)).length, rows = Math.max(1, Math.ceil(n / COL)); return BAND + IN * 2 + (n ? rows * th + (rows - 1) * GAP : 40 * S); };
    const H = P + LOAI.reduce((a, [k]) => a + secH(k) + 20 * S, 0) + P - 20 * S;
    const c = document.createElement('canvas'); c.width = Math.round(W); c.height = Math.round(H); const g = c.getContext('2d');
    g.fillStyle = '#e8eef4'; g.fillRect(0, 0, c.width, c.height);
    let y = P; const font = getComputedStyle(document.body).fontFamily || 'Inter, sans-serif';
    for (const [k, ten, [c1, c2]] of LOAI) {
      const h = secH(k);
      g.save(); g.shadowColor = 'rgba(20,40,80,.12)'; g.shadowBlur = 14 * S; g.shadowOffsetY = 4 * S; rr(g, P, y, CW, h, 18 * S); g.fillStyle = '#fff'; g.fill(); g.restore();
      g.save(); rr(g, P, y, CW, h, 18 * S); g.clip();
      const gr = g.createLinearGradient(P, 0, P + CW, 0); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(P, y, CW, BAND);
      g.fillStyle = '#fff'; g.font = `900 ${34 * S}px ${font}`; g.textBaseline = 'middle'; g.fillText(ten, P + 26 * S, y + BAND / 2);
      const L = G[k].map(u => IM.get(u)).filter(Boolean);
      L.forEach((im, i) => { const x = P + IN + (i % COL) * (tw + GAP), yy = y + BAND + IN + Math.floor(i / COL) * (th + GAP);
        g.save(); rr(g, x, yy, tw, th, 8 * S); g.clip(); g.fillStyle = '#dde3ec'; g.fillRect(x, yy, tw, th);
        const k2 = Math.max(tw / im.width, th / im.height), w2 = im.width * k2, h2 = im.height * k2; g.drawImage(im, x + (tw - w2) / 2, yy, w2, h2); g.restore(); });
      g.restore(); y += h + 20 * S;
    }
    const loi = all.filter(u => !IM.get(u)).length;
    const blob = await new Promise((ok, no) => { try { c.toBlob(b => b ? ok(b) : no(new Error('Không tạo được ảnh')), 'image/jpeg', 0.88); } catch (e) { no(new Error('Trình duyệt chặn ghép ảnh từ Drive – báo Claude sửa')); } });
    const f = new File([blob], `Bao cao truyen thong ${vnDate().split('-').reverse().join('-')}.jpg`, { type: 'image/jpeg' }), url = URL.createObjectURL(f);
    const share = navigator.canShare && navigator.canShare({ files: [f] });
    out.innerHTML = `<img src="${url}" alt="Ảnh tổng hợp" class="lu-img">${loi ? `<p class="mut sm">⚠️ ${loi} ảnh không tải được nên chưa ghép.</p>` : ''}
      <div class="pp-2b">${share ? '<button class="btn" data-lus>📤 Gửi LINE / Lưu</button>' : ''}<a class="btn ${share ? 'ghost' : ''}" href="${url}" download="${esc(f.name)}">⬇️ Tải ảnh</a></div>`;
    out.onclick = e => { if (e.target.closest('[data-lus]')) navigator.share({ files: [f], title: f.name }).catch(() => {}); };
    btn.textContent = '🔁 Tạo lại ảnh'; btn.disabled = false;
  } catch (e) { toast(e.message || 'Lỗi tạo ảnh', 'err'); btn.textContent = goc; btn.disabled = false; }
}
