/* 🎂 Sinh nhật nhân viên: thẻ chúc mừng trên trang chủ + màn pháo hoa & thổi nến (mỗi máy tự mở 1 lần / ngày) */
import { api } from './api.js';
import { S } from './state.js';
import { esc, toast, errMsg, vnDate } from './ui.js';

export const SHOP = 'Điện Máy Xanh 251 Nguyễn Lương Bằng';
/* 3 mẫu lời chúc, đổi vòng theo năm (máy chủ gửi thông báo 08:00 dùng đúng các mẫu này) */
export const MAU = [
  (n, ten, dm) => [`🎂 Chúc mừng sinh nhật ${n}!`, `Hôm nay ${dm} là sinh nhật ${ten}. Cả nhà ${SHOP} chúc ${n} tuổi mới thật nhiều sức khoẻ, luôn vui tươi và chốt đơn bùng nổ! 🎉`],
  (n, ten, dm) => [`🎈 Sinh nhật vui vẻ ${n}!`, `Cảm ơn ${n} đã luôn đồng hành cùng ${SHOP}. Chúc ${n} tuổi mới bình an, hạnh phúc và đạt mọi mục tiêu! Mọi người cùng gửi lời chúc tới ${n} nhé 🥳`],
  (n, ten, dm) => [`🎉 Hôm nay là ngày của ${n}!`, `Chúc ${n} tuổi mới rực rỡ, công việc thuận lợi, doanh số luôn về đích. Cả nhà ${SHOP} luôn yêu quý ${n}! 🎂`],
];
export const loiChuc = (b, i = 0) => MAU[(new Date().getFullYear() + i) % 3](b.ngan, b.ten, b.dm);

const names = L => L.map(b => b.ngan).join(' & ');
const CAKE = n => `<svg class="sn-cake" viewBox="0 0 200 170" aria-hidden="true">
  <ellipse cx="100" cy="158" rx="88" ry="9" fill="rgba(0,0,0,.12)"/>
  <rect x="24" y="96" width="152" height="58" rx="12" fill="#f8b4cf"/><rect x="24" y="96" width="152" height="16" rx="8" fill="#fff"/>
  <path d="M24 108 q10 14 20 0 q10 14 20 0 q10 14 20 0 q10 14 20 0 q10 14 20 0 q10 14 20 0 q10 14 20 0 q9 13 16 0 v-10 h-152z" fill="#fff"/>
  <rect x="44" y="58" width="112" height="44" rx="10" fill="#ffd36e"/><path d="M44 66 q9 12 18 0 q9 12 18 0 q9 12 18 0 q9 12 18 0 q9 12 18 0 q9 12 22 0 v-8 h-112z" fill="#fff6dc"/>
  ${[...Array(n)].map((_, i) => { const x = 100 + (i - (n - 1) / 2) * 22; return `<g class="sn-cd" style="--d:${i * .17}s"><rect x="${x - 4}" y="24" width="8" height="36" rx="3" fill="${['#5b8def', '#ef5b9c', '#3cc58f', '#f2a33a', '#9a6bff'][i % 5]}"/>
    <rect x="${x - 4}" y="30" width="8" height="4" fill="#fff" opacity=".7"/><rect x="${x - 4}" y="42" width="8" height="4" fill="#fff" opacity=".7"/>
    <g class="sn-fl" style="transform-origin:${x}px 22px"><ellipse cx="${x}" cy="14" rx="6" ry="11" fill="#ffb22e"/><ellipse cx="${x}" cy="17" rx="3" ry="6" fill="#fff3b0"/></g>
    <g class="sn-sm"><circle cx="${x}" cy="12" r="4"/><circle cx="${x + 3}" cy="2" r="5"/><circle cx="${x - 2}" cy="-9" r="6"/></g></g>`; }).join('')}
</svg>`;

/* ---- pháo hoa (canvas, tự dừng để đỡ hao pin) ---- */
function phaoHoa(cv, ms = 7000) {
  const c = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1); let P = [], t0 = performance.now(), raf, next = 0, live = true;
  const size = () => { cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; }; size();
  const COL = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#ffbe0b', '#b5179e', '#80ffdb'];
  const no = (x, y) => { const col = COL[Math.random() * COL.length | 0], n = 46 + Math.random() * 26 | 0, sp = (2.2 + Math.random() * 2.2) * dpr;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, v = sp * (.55 + Math.random() * .6); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, col: Math.random() < .2 ? '#fff' : col }); } };
  const step = now => {
    if (!live) return; const W = cv.width, H = cv.height, el = now - t0;
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
    if (el < ms && now > next) { no(W * (.15 + Math.random() * .7), H * (.12 + Math.random() * .4)); next = now + 350 + Math.random() * 450; }
    P = P.filter(p => p.l > 0); for (const p of P) { p.x += p.vx; p.y += p.vy; p.vy += .045 * dpr; p.vx *= .985; p.vy *= .985; p.l -= .012;
      c.globalAlpha = Math.max(0, p.l); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, 2.1 * dpr, 0, 7); c.fill(); }
    c.globalAlpha = 1; if (el < ms || P.length) raf = requestAnimationFrame(step); else c.clearRect(0, 0, W, H);
  };
  raf = requestAnimationFrame(step);
  return { stop() { live = false; cancelAnimationFrame(raf); }, again(m = 4000) { t0 = performance.now(); ms = m; if (!live) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(step); } };
}
/* pháo giấy khi thổi nến */
function giay(root) {
  const box = document.createElement('div'); box.className = 'sn-cf'; const C = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#9a6bff'];
  box.innerHTML = [...Array(70)].map(() => `<i style="left:${Math.random() * 100}%;background:${C[Math.random() * 6 | 0]};--x:${(Math.random() - .5) * 160}px;--r:${Math.random() * 720}deg;animation-delay:${Math.random() * .5}s;animation-duration:${2.2 + Math.random() * 1.6}s"></i>`).join('');
  root.appendChild(box); setTimeout(() => box.remove(), 4800);
}

/* ---- màn chúc mừng toàn màn hình ---- */
export function snShow(L, chuc = [], after) {
  if (!L?.length || document.querySelector('.sn-ov')) return;
  const me = S.me?.id, minh = L.some(b => b.id === me), [tit, body] = loiChuc(L[0]);
  const daChuc = L.every(b => b.id === me || chuc.some(c => c.staff_id === b.id && c.by === me));
  const ov = document.createElement('div'); ov.className = 'sn-ov';
  ov.innerHTML = `<canvas></canvas><button class="sn-x" aria-label="Đóng">✕</button><div class="sn-in">
    <div class="sn-t">${minh ? '🎂 Chúc mừng sinh nhật bạn!' : esc(L.length > 1 ? `🎂 Chúc mừng sinh nhật ${names(L)}!` : tit)}</div>
    ${CAKE(3)}<p class="sn-p">${esc(minh ? `Cả nhà ${SHOP} chúc ${L.find(b => b.id === me).ngan} tuổi mới thật nhiều sức khoẻ, hạnh phúc và thành công! 🎉` : body)}</p>
    <button class="sn-b">🌬️ Thổi nến${minh ? '' : ' & chúc mừng'}</button><div class="sn-s"></div></div>`;
  document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on'));
  const fw = phaoHoa(ov.querySelector('canvas'), 8000);
  const close = () => { fw.stop(); ov.classList.remove('on'); setTimeout(() => ov.remove(), 300); after && after(); };
  ov.querySelector('.sn-x').onclick = close;
  const b = ov.querySelector('.sn-b');
  if (daChuc && !minh) ov.querySelector('.sn-s').textContent = '✅ Bạn đã gửi lời chúc hôm nay';
  b.onclick = async () => {
    const cake = ov.querySelector('.sn-cake');
    if (!cake.classList.contains('tat')) { cake.classList.add('tat'); giay(ov); fw.again(5000); if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
      b.textContent = '🎆 Bắn pháo hoa lần nữa';
      if (!minh && !daChuc) { try { for (const x of L) if (x.id !== me) await api.snChuc(x.id); ov.querySelector('.sn-s').textContent = `✅ Đã gửi lời chúc tới ${names(L.filter(x => x.id !== me))}`; } catch (e) { toast(errMsg(e), 'err'); } }
      return; }
    cake.classList.remove('tat'); fw.again(5000);
  };
}

/* ---- thẻ trên trang chủ ---- */
export function snCard(L, chuc = []) {
  if (!L?.length) return '';
  const me = S.me?.id, minh = L.find(b => b.id === me), ai = [...new Set(chuc.map(c => c.by))];
  const ds = ai.map(id => S.staff.find(s => s.id === id)?.ngan).filter(Boolean);
  return `<section class="sn-card"><div class="sn-mini">${CAKE(3)}</div><div class="sn-ct">
    <b>${minh ? '🎂 Hôm nay là sinh nhật bạn!' : `🎂 Hôm nay sinh nhật ${esc(names(L))}`}</b>
    <small>${minh ? (ds.length ? `🎉 ${esc(ds.join(', '))} đã chúc mừng bạn` : 'Cả shop đang chúc mừng bạn hôm nay') : `${ds.length ? `🎉 ${ds.length} người đã chúc` : 'Gửi lời chúc tới bạn ấy nhé'}`}</small>
    <button class="sn-go" data-sn>🎆 ${minh ? 'Mở quà chúc mừng' : 'Thổi nến & chúc mừng'}</button></div></section>`;
}

/* tải dữ liệu hôm nay, tự mở màn chúc mừng 1 lần / ngày / máy */
export async function snLoad() {
  const L = await api.sinhNhat().catch(() => []); if (!L.length) return { L, chuc: [] };
  const chuc = await api.snChucList().catch(() => []);
  const k = 'dmx4543-sn-' + vnDate() + '-' + (S.me?.id || '');
  try { if (!localStorage.getItem(k)) { localStorage.setItem(k, '1'); setTimeout(() => snShow(L, chuc), 600); } } catch (e) { }
  return { L, chuc };
}
