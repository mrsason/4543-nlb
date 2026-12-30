/* 🖼️ Ảnh báo cáo LKNV / Realtime: lấy bản mới nhất (kho số Dữ Liệu 4543 hoặc QL tải lên trong app) */
import { S } from '../state.js';
import { esc, card } from '../ui.js';

const NAME = { lk: 'Lũy kế (LKNV)', rt: 'Realtime' };
// "5/12/2026 09:07" → số để so mới/cũ
const tOf = x => { const m = String(x?.luc || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})/); return m ? Date.UTC(+m[3], m[2] - 1, +m[1], +m[4], +m[5]) : 0; };
export function latestImg(kind) {
  const a = S.kv['img|' + kind], b = S.kv['img|app|' + kind];
  if (!a) return b || null; if (!b) return a; return tOf(b) >= tOf(a) ? b : a;
}

export function reportImgs(kinds = ['rt', 'lk']) {
  const items = kinds.map(k => { const x = latestImg(k);
    return `<div class="rimg">
      <div class="rimg-h"><b>${NAME[k]}</b><small>${x ? 'Cập nhật ' + esc(x.luc || '') : 'Chưa có ảnh'}</small></div>
      ${x && x.url ? `<img src="${esc(x.url)}" data-rz="${esc(x.url)}" alt="Ảnh ${NAME[k]}" loading="lazy">` : ''}
    </div>`; }).join('');
  return card('Ảnh báo cáo mới nhất', `<div class="rimgs">${items}</div><p class="mut sm">Chạm vào ảnh để phóng to.</p>`, 'b');
}
