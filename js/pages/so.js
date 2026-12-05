/* 📊 Số liệu (QL): gom Doanh thu / Thi đua / Xếp hạng / Cam kết */
import { seg } from '../ui.js';

let TAB = 'dt';
const MOD = { dt: () => import('./dt.js'), td: () => import('./td.js'), rank: () => import('./rank.js'), cm: () => import('./rank.js') };
export async function render(v, [sub]) {
  if (sub) TAB = sub;
  v.innerHTML = seg('so', [['dt', 'Doanh thu'], ['td', 'Thi đua'], ['rank', 'Xếp hạng'], ['cm', 'Cam kết']], TAB) + '<div id="sov"></div>';
  const inner = v.querySelector('#sov'); const m = await MOD[TAB]();
  await m.render(inner, TAB === 'cm' ? ['cm'] : TAB === 'rank' ? ['tong'] : []);
  v.querySelector('[data-seg="so"]').onclick = e => { const b = e.target.closest('button'); if (b) { TAB = b.dataset.v; render(v, []); } };
}
