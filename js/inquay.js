/* 🖨️ In tại quầy: câu báo trạm in + theo dõi lệnh in đến khi xong. Dùng chung cho In Popup và Biên bản hàng hóa. */
import { api } from './api.js';
import { esc } from './ui.js';

export const tramChu = t => { const on = (t?.tram || []).filter(x => x.tt === 'ok'), loi = (t?.tram || []).filter(x => x.tt !== 'ok');
  return on.length ? `🟢 Trạm in sẵn sàng: <b>${esc(on.map(x => x.ten).join(', '))}</b> · ${esc(on[0].may || '')}`
    : loi.length ? `🟠 Trạm in <b>${esc(loi[0].ten)}</b> đang báo: ${esc(loi[0].tt || 'lỗi')}` : '🔴 Chưa có trạm in nào bật – lệnh sẽ chờ đến khi máy thu ngân mở, hoặc bấm Xuất PDF'; };
/* out: khung chứa ô báo · r: kết quả api.inGui · n: số tờ · dan: câu dặn khi in xong. Trả về trạng thái cuối */
export async function theoDoi(out, r, n, dan) {
  out.querySelector('.pp-ok')?.remove(); const box = document.createElement('div'); box.className = 'pp-ok pp-stt'; out.appendChild(box);
  const ve = s => { const st = s.status, tr = tramChu(s);
    box.innerHTML = st === 'xong' ? `<b>✅ Đã in xong ${s.so_trang || n} tờ A4</b> tại ${esc(s.tram_in || '')} · ${esc(s.may_in || '')}<br><span class="mut sm">${dan}</span>`
      : st === 'loi' ? `<b>❌ Máy in báo lỗi:</b> ${esc(s.loi || '')}<br><span class="mut sm">Kiểm giấy / máy in rồi bấm "In tại quầy" lại, hoặc Xuất PDF.</span>`
      : st === 'dang' ? `<b>🖨️ Đang in…</b> ${esc(s.tram_in || '')}` : `<b>⏳ Đang chờ in</b>${s.truoc ? ` · còn ${s.truoc} lệnh trước` : ''}<br><span class="mut sm">${tr}</span>`;
    box.classList.toggle('err', st === 'loi'); };
  ve(r); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  const t0 = Date.now(); let s = r;
  while (!['xong', 'loi', 'mat'].includes(s.status) && Date.now() - t0 < 6 * 60e3 && document.body.contains(box)) {
    await new Promise(ok => setTimeout(ok, 3000)); try { s = await api.inTt(r.id); ve(s); } catch (e) { /* mạng chập chờn: thử lại */ } }
  return s.status;
}
