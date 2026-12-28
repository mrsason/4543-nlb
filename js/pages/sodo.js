/* 🧹 Sơ đồ khu vực vệ sinh (chỉ xem). Toạ độ khu ở đây; ai phụ trách khu nào lấy từ máy chủ: settings.SO_DO_VS = { khu: { mã khu: [mã nhân viên…] } } */
import { S, nameOf, isQL } from '../state.js';
import { esc } from '../ui.js';

const K = 3.2, OX = 14, OY = 22, X = a => Math.round((a - OX) * K), Y = a => Math.round((a - OY) * K);
/* [mã, tên khu, x, y, rộng, cao, cỡ chữ, kiểu: 1 = tên khu · người trên 1 dòng, 2 = xuống dòng, xoay chữ, xoay ô] */
const Z = [];
const z = (id, t, x, y, w, h, fs, k = 1, rc = 0, ro = 0) => Z.push({ id, t, x, y, w, h, fs, k, rc, ro });
[[5, 138, 449], [4, 138, 506], [3, 138, 563], [2, 182, 620], [1, 226, 677]].forEach(([n, x, y]) => z('tv' + n, 'Tivi ' + n, x, y, 336 - x, 28, 56));
z('vtv', 'Vách Tivi', 85, 418, 21, 172, 50, 1, -90);
z('mln1', 'Máy lọc nước 1', 378, 397, 88, 32, 38, 2); z('mln2', 'Máy lọc nước 2', 488, 397, 88, 32, 38, 2);
[343, 289, 236, 182, 128, 75].forEach((y, i) => z('gd' + (i + 1), 'Gia dụng ' + (i + 1), 378, y, 198, 31, 56));
z('vgd1', 'Vách Gia dụng 1', 386, 33, 214, 24, 46);
z('vgd2', 'Vách Gia dụng 2', 602, 50, 22, 280, 50, 1, -90); z('vgd3', 'Vách Gia dụng 3', 600, 334, 24, 172, 46, 1, -90);
z('mg1', 'Máy giặt 1', 132, 370, 204, 47, 58, 2); z('mg2', 'Máy giặt 2', 132, 296, 204, 47, 58, 2);
z('tl1', 'Tủ lạnh 1', 129, 218, 207, 50, 62, 2); z('tl2', 'Tủ lạnh 2', 129, 140, 207, 50, 62, 2); z('vtl', 'Vách Tủ lạnh', 125, 80, 214, 27, 50);
z('vml', 'Vách Máy lạnh', 85, 110, 21, 304, 50, 1, -90);
z('tdt', 'Tủ Điện thoại', 602, 510, 22, 246, 50, 1, -90);
[[1, 692], [2, 615], [3, 538]].forEach(([n, y]) => z('btv' + n, 'Bàn|tư vấn ' + n, 530, y, 52, 64, 40, 2));
z('pk1', 'Phụ kiện 1', 378, 543, 129, 22, 43); z('pk2', 'Phụ kiện 2', 527, 444, 56, 32, 38, 2); z('lap', 'Laptop', 527, 490, 56, 30, 38, 2);
z('tn1', 'Trải nghiệm 1', 413, 699, 107, 31, 42, 2); z('tn2', 'Trải nghiệm 2', 378, 642, 129, 31, 42, 2); z('tn3', 'Trải nghiệm 3', 378, 585, 129, 31, 42, 2);
z('g1', 'Gương 1', 518, 769, 108, 32, 42, 2); z('g2', 'Gương 2', 408, 769, 107, 32, 42, 2); z('g3', 'Gương 3', 252, 769, 153, 32, 42, 2);
z('g4', 'Gương 4', 138.25, 722.75, 110, 28, 46, 1, 0, 44.7); z('g5', 'Gương 5', 54.6, 640.1, 110, 28, 46, 1, 0, 44.7);

/* mỗi người phụ trách một màu (khu làm chung lấy màu người đầu), xếp theo thứ tự gặp ở danh sách khu trên */
const MAU = [['#6D28D9', '#E9DEFF'], ['#0369A1', '#CFEBFF'], ['#0F766E', '#C9F2EA'], ['#B91C1C', '#FFDAD6'], ['#BE185D', '#FFDCEB'], ['#4D7C0F', '#E3F3C0'], ['#A16207', '#FBEBAF'], ['#1D4ED8', '#D6E3FF'], ['#15803D', '#CFF3DA'], ['#C2410C', '#FFE1CC'], ['#A21CAF', '#F9D9FF'], ['#6B3410', '#E8D2BF']];
const XAM = ['#475569', '#EDF1F5'];

const chu = (cx, cy, lines, fs, col, rot, max) => { const lh = fs * (fs > 55 ? 1.3 : 1.12);
  return `<g transform="rotate(${rot || 0} ${cx} ${cy})">${lines.map((t, i) => `<text x="${cx}" y="${Math.round(cy + (i - (lines.length - 1) / 2) * lh + fs * .36)}" font-size="${fs}" fill="${col}"${max ? ` data-m="${Math.round(max)}"` : ''}>${t}</text>`).join('')}</g>`; };
const o = (x, y, w, h, m, extra = '') => `<rect x="${X(x)}" y="${Y(y)}" width="${Math.round(w * K)}" height="${Math.round(h * K)}" rx="12" fill="${m[1]}" stroke="${m[0]}" stroke-width="5" ${extra}/>`;
const da = p => p.map(([a, b]) => X(a) + ',' + Y(b)).join(' ');

function ve(khu, me) {
  const mau = {}; let i = 0;
  let h = `<polygon points="${da([[18, 28], [83, 28], [83, 597], [250, 764], [628, 764], [628, 838], [200, 838], [110, 808], [52, 745], [25, 660], [18, 610]])}" fill="#E3E7EC" stroke="#94A3B8" stroke-width="4"/>
    <polygon points="${da([[81, 28], [628, 28], [628, 764], [250, 764], [81, 597]])}" fill="#fff" stroke="#0F2A4A" stroke-width="12" stroke-linejoin="round"/>`
    + chu(X(48), Y(330), ['Sân xe (bên hông)'], 54, XAM[0], -90) + chu(X(430), Y(819), ['Sân xe (mặt trước)'], 54, XAM[0])
    + `<rect x="${X(335)}" y="${Y(749)}" width="227" height="42" rx="8" fill="#0B4EA2"/>` + chu(X(370.5), Y(755.5), ['CỬA CHÍNH'], 32, '#fff', 0, 210)
    + `<rect x="${X(76)}" y="${Y(38)}" width="35" height="115" rx="8" fill="#0B4EA2"/>` + chu(X(105), Y(56), ['Cửa', 'phụ'], 32, '#0B4EA2');
  [['Cầu thang', 130, 33, 122, 43], ['WC', 256, 33, 83, 43], ['Quầy thu ngân', 378, 456, 129, 60]].forEach(([t, x, y, w, c]) => { h += o(x, y, w, c, XAM) + chu(X(x + w / 2), Y(y + c / 2), [t], 50, XAM[0], 0, w * K - 24); });
  for (const a of Z) {
    const ai = khu[a.id] || [], k = ai[0], m = !k ? XAM : (mau[k] ||= MAU[i++ % MAU.length]), cx = X(a.x + a.w / 2), cy = Y(a.y + a.h / 2), cua = me && ai.includes(me);
    const ten = ai.length ? `<tspan fill="#0F172A">${esc(ai.map(nameOf).join(' + ').toUpperCase())}</tspan>` : '', dong = a.t.split('|');
    const L = !ten ? dong : a.k === 1 ? [dong[0] + ' · ' + ten] : [...dong, ten];
    h += `<g${a.ro ? ` transform="rotate(${a.ro} ${cx} ${cy})"` : ''}${me && !cua ? ' opacity=".5"' : ''}>${o(a.x, a.y, a.w, a.h, m, cua ? 'style="stroke-width:14"' : '')}${chu(cx, cy, L, a.fs, m[0], a.rc, (a.rc ? a.h : a.w) * K - 20)}</g>`;
  }
  return `<svg viewBox="0 0 ${Math.round((632 - OX) * K)} ${Math.round((844 - OY) * K)}" role="img" aria-label="Sơ đồ khu vực vệ sinh">${h}</svg>`;
}
/* gom "Tivi 1, Tivi 2, Tivi 3" thành "Tivi 1-3" */
const gom = ids => { const g = {}; Z.filter(a => ids.includes(a.id)).forEach(a => { const t = a.t.replace('|', ' '), m = t.match(/^(.*) (\d+)$/); const k = m ? m[1] : t; (g[k] ||= []); if (m) g[k].push(+m[2]); });
  return Object.entries(g).map(([t, n]) => { n.sort((a, b) => a - b); return !n.length ? t : n.length > 1 && n[n.length - 1] - n[0] === n.length - 1 ? `${t} ${n[0]}-${n[n.length - 1]}` : `${t} ${n.join(', ')}`; }); };

/* khu của 1 người (dùng cho việc Vệ sinh): { ds: ['Tivi 1-5', …], chung: 'Lan' } */
export function khuCua(id) { const khu = S.settings.SO_DO_VS?.khu || {}, ids = Object.keys(khu).filter(k => khu[k].includes(String(id)));
  return { ds: gom(ids), chung: [...new Set(ids.flatMap(k => khu[k]).filter(x => x !== String(id)))].map(nameOf).join(', ') }; }
const CSS = `<style>.sd-k{display:flex;flex-wrap:wrap;gap:8px}.sd-k b{background:#e8f1ff;color:#0B3F87;border-radius:10px;padding:8px 12px;font-size:16px}
    .sd-w{overflow:auto;-webkit-overflow-scrolling:touch}.sd-w svg{display:block;width:100%;height:auto}.sd-w.to svg{width:1050px;max-width:none}.sd-w text{text-anchor:middle;font-weight:800;font-family:inherit}
    .sd-j{background:#f2f7ff;border:1px solid #cfe0fb;border-radius:12px;padding:12px;margin:10px 0}.sd-j h4{margin:0 0 8px;font-size:15px;color:#0B3F87}.sd-j summary{margin-top:10px;font-weight:700;color:#0B4EA2;cursor:pointer}.sd-j .sd-w{margin-top:8px}</style>`;
const vua = el => el.querySelectorAll('text[data-m]').forEach(t => { const w = t.getComputedTextLength(), m = +t.dataset.m; if (w > m) t.setAttribute('font-size', Math.floor(t.getAttribute('font-size') * m / w)); });
/* khung khu trong hộp nộp việc Vệ sinh */
export function khuHtml(id, toi) { const k = khuCua(id); if (!k.ds.length) return '';
  return `${CSS}<div class="sd-j"><h4>📍 ${toi ? 'Khu của bạn' : 'Khu của ' + esc(nameOf(id))} · chụp đủ các chỗ này</h4><div class="sd-k">${k.ds.map(t => `<b>${esc(t)}</b>`).join('')}</div>
    ${k.chung ? `<p class="mut sm" style="margin:8px 0 0">👥 Có khu làm chung với ${esc(k.chung)}</p>` : ''}<details data-sd><summary>🗺️ Xem trên sơ đồ</summary><div class="sd-w">${ve(S.settings.SO_DO_VS.khu, String(id))}</div></details></div>`; }
export const khuMo = el => el.querySelector('[data-sd]')?.addEventListener('toggle', e => vua(e.target));

export async function render(v) {
  const khu = S.settings.SO_DO_VS?.khu || {}, me = isQL() ? null : String(S.me.id), cua = me ? Object.keys(khu).filter(k => khu[k].includes(me)) : [];
  v.innerHTML = `${CSS}
    ${cua.length ? `<section class="card"><div class="band g"><span>🧹 Khu của bạn</span></div><div class="cb sd-k">${gom(cua).map(t => `<b>${esc(t)}</b>`).join('')}</div></section>` : ''}
    <section class="card"><div class="band"><span>🗺️ Sơ đồ khu vực vệ sinh</span></div><div class="cb"><p class="mut sm" style="margin:0 0 8px">Line số 1 gần cửa chính${cua.length ? ' · Khu của bạn viền đậm' : ''}</p>
    <button class="btn ghost wide" id="sdz" style="margin-bottom:10px">🔍 Phóng to</button><div class="sd-w">${ve(khu, cua.length ? me : null)}</div></div></section>`;
  vua(v); document.fonts?.ready.then(() => vua(v));
  const w = v.querySelector('.sd-w'), b = v.querySelector('#sdz');
  b.onclick = () => { const to = w.classList.toggle('to'); b.textContent = to ? '↔️ Thu vừa màn hình' : '🔍 Phóng to'; };
}
