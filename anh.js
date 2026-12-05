/* 🖼️ Ảnh báo cáo LKNV / Realtime: lấy bản mới nhất (kho số Dữ Liệu 4543 hoặc QL tải lên trong app) */
import { api } from '../api.js';
import { S, isQL, loadAll } from '../state.js';
import { esc, card, toast, errMsg, zoom } from '../ui.js';

const NAME = { lk: 'Lũy kế (LKNV)', rt: 'Realtime' };
// "5/12/2026 09:07" → số để so mới/cũ
const tOf = x => { const m = String(x?.luc || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})/); return m ? Date.UTC(+m[3], m[2] - 1, +m[1], +m[4], +m[5]) : 0; };
export function latestImg(kind) {
  const a = S.kv['img|' + kind], b = S.kv['img|app|' + kind];
  if (!a) return b || null; if (!b) return a; return tOf(b) >= tOf(a) ? b : a;
}

export function reportImgs(kinds = ['rt', 'lk']) {
  const ql = isQL();
  const items = kinds.map(k => { const x = latestImg(k);
    return `<div class="rimg">
      <div class="rimg-h"><b>${NAME[k]}</b><small>${x ? 'Cập nhật ' + esc(x.luc || '') : 'Chưa có ảnh'}</small></div>
      ${x && x.url ? `<img src="${esc(x.url)}" data-rz="${esc(x.url)}" alt="Ảnh ${NAME[k]}" loading="lazy">` : ''}
      ${ql ? `<label class="btn ghost wide">⬆️ Tải ảnh ${NAME[k]} mới<input type="file" accept="image/*" data-up="${k}" hidden></label>` : ''}
    </div>`; }).join('');
  return card('Ảnh báo cáo mới nhất', `<div class="rimgs">${items}</div><p class="mut sm">Chạm vào ảnh để phóng to.${ql ? ' Ảnh tự lấy từ trang Dữ Liệu 4543; anh tải ảnh mới ở đây thì app dùng ảnh mới nhất.' : ''}</p>`, 'b');
}

export function bindReportImgs(v, rerender) {
  v.addEventListener('click', e => { const z = e.target.closest('[data-rz]'); if (z) zoom(z.dataset.rz); });
  v.addEventListener('change', async e => {
    const inp = e.target.closest('[data-up]'); if (!inp || !inp.files[0]) return;
    const lb = inp.closest('label'); const old = lb.firstChild.textContent; lb.firstChild.textContent = 'Đang tải ảnh lên… ';
    try { await api.imgUpload(inp.dataset.up, inp.files[0]); await loadAll(true); toast('Đã cập nhật ảnh ' + NAME[inp.dataset.up], 'ok'); rerender && rerender(); }
    catch (err) { toast(errMsg(err), 'err'); lb.firstChild.textContent = old; }
    inp.value = '';
  });
}
