/* 🗓️ Lịch làm việc tuần: nhân viên (6 ca HRM) + PG */
import { S } from '../state.js';
import { esc, card, empty, fold } from '../ui.js';
import { SLOTS } from '../config.js';

const H = { 1: 1.5, 2: 3, 3: 3, 4: 3, 5: 3, 6: 1 };
const lab = a => { if (!a || !a.length) return ['OFF', 'o']; const k = [...a].sort().join(''); if (k === '123') return ['Sáng', 's']; if (k === '456' || k === '45') return ['Chiều', 'c']; if (a.length >= 5) return ['Cả ngày', 'g']; return ['Ca ' + a.join(','), 'g']; };

export async function render(v) {
  const N = S.kv.lichNV, L = S.kv.lichPG, me = S.me; let h = '';
  const dayHead = arr => arr.map(n => `<th>${esc(n).replace(/ (\S+)$/, '<br>$1').replace('Thứ ', 'T')}</th>`).join('');
  if (N) {
    h += card('Lịch nhân viên', `<div class="legend"><span class="ca s">Sáng 7:30–15:00</span><span class="ca c">Chiều 15:00–22:00</span><span class="ca g">Ca ghép</span><span class="ca o">OFF</span></div>
    <div class="scroll"><table class="lich"><thead><tr><th class="l">NV</th>${dayHead(N.ngay)}</tr></thead><tbody>${N.nv.map(([t, g, d]) => `<tr class="${fold(t) === fold(me.ten) ? 'me' : ''}"><td class="l"><b>${esc(t.split(' ').pop())}</b><small>${String(g).replace('.', ',')}h</small></td>${d.map(a => { const [x, c] = lab(a); const hh = (a || []).reduce((s, i) => s + (H[i] || 0), 0); return `<td><span class="ca ${c}">${x}</span>${hh ? `<small>${String(hh).replace('.', ',')}h</small>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="mut sm">Ca 1 ${SLOTS[1].join('–')} · 2 ${SLOTS[2].join('–')} · 3 ${SLOTS[3].join('–')} · 4 ${SLOTS[4].join('–')} · 5 ${SLOTS[5].join('–')} · 6 ${SLOTS[6].join('–')}${N.capNhat ? ' · Cập nhật ' + esc(N.capNhat) : ''}</div>`, 'b', 'Tuần ' + esc(N.tuan));
  }
  if (L) {
    const c = { 'Sáng': 's', 'Chiều': 'c', 'Gãy': 'g', 'Off': 'o' };
    h += card('Lịch PG', `<div class="scroll"><table class="lich"><thead><tr><th class="l">PG</th>${dayHead(L.ngay)}</tr></thead><tbody>${L.pg.map(([t, a]) => `<tr class="${fold(t) === fold(me.ngan) && me.role === 'pg' ? 'me' : ''}"><td class="l"><b>${esc(t)}</b></td>${a.map(x => `<td><span class="ca ${c[x] || ''}">${esc(x || '–')}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <table class="tb sm"><thead><tr><th class="l">Giờ ca</th><th>Sáng</th><th>Chiều</th><th>Gãy</th></tr></thead><tbody>${L.pg.map(([t, , a, b, g]) => `<tr><td class="l">${esc(t)}</td><td>${esc(a || '–')}</td><td>${esc(b || '–')}</td><td>${esc(g || '–')}</td></tr>`).join('')}</tbody></table>
    ${S.kv.lienKet?.lichPG && me.role !== 'nv' ? `<a class="btn ghost wide" href="${esc(S.kv.lienKet.lichPG)}" target="_blank" rel="noopener">✎ PG điền lịch tuần sau ↗</a>` : ''}`, 'p', 'Tuần ' + esc(String(L.tuan).replace('/2026', '')));
  }
  v.innerHTML = h || empty('Chưa có lịch tuần. Lịch lấy từ kho số "Dữ Liệu 4543".');
}
