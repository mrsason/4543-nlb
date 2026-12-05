/* ☰ Thêm */
import { api, isDemo } from '../api.js';
import { S, isQL, isPG } from '../state.js';
import { esc, avatar, confirmBox } from '../ui.js';
import { APP_VER, APP_NAME } from '../config.js';

export async function render(v) {
  const me = S.me, L = { ...(S.settings.LINKS || {}), ...(S.kv.lienKet || {}) };
  const item = (href, ic, t, s = '') => `<a class="mi" href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}><span>${ic}</span><b>${t}</b>${s ? `<small>${s}</small>` : ''}<i>›</i></a>`;
  let h = `<section class="card"><div class="cb me-card">${avatar(me.ngan, me.id)}<div><b>${esc(me.ten)}</b><div class="mut">${me.role === 'ql' ? 'Quản lý · 23989' : me.role === 'pg' ? 'PG' : 'Mã NV ' + esc(me.id)}</div></div></div></section>`;
  h += `<section class="card"><div class="mlist">
    ${item('#notif', '🔔', 'Thông báo', 'xem lại 30 ngày, bật/tắt')}
    ${item('#lich', '🗓️', 'Lịch làm việc tuần', 'NV + PG')}
    ${isPG() ? item('#dt', '💰', 'Doanh thu siêu thị') : item('#rank/cm', '🎯', 'Cam kết doanh thu')}
    ${isQL() ? item('#giao/mau', '🔁', 'Việc lặp lại', 'share bài, vệ sinh…') + item('#giao/toroi', '📄', 'Tờ rơi', 'tuyến lâu chưa phát, giao tuyến') + item('#nv', '👥', 'Nhân viên', 'tài khoản, mật khẩu, thông báo') + item('#caidat', '⚙️', 'Cài đặt', 'đồng bộ kho số, hướng dẫn') : ''}
  </div></section>`;
  h += `<section class="card"><div class="band g"><span>Trang cũ (vẫn chạy song song)</span></div><div class="mlist">
    ${L.baoCao ? item(L.baoCao, '📊', 'Dữ Liệu 4543', 'ảnh LKNV, realtime, BCCN') : ''}
    ${L.diemDanh ? item(L.diemDanh, '✅', 'Điểm danh 4543') : ''}
    ${L.toRoi ? item(L.toRoi, '📄', 'Tờ rơi 4543') : ''}
    ${L.pmh ? item(L.pmh, '🎟️', 'Phiếu mua hàng giờ vàng') : ''}
  </div></section>`;
  h += `<button class="btn ghost wide danger" id="lo">Đăng xuất</button><p class="mut c sm">${APP_NAME} · v${APP_VER}${isDemo ? ' · bản xem thử' : ''}</p>`;
  v.innerHTML = h;
  v.querySelector('#lo').onclick = async () => { if (await confirmBox('Đăng xuất khỏi máy này?', 'Đăng xuất')) { await api.logout(); location.hash = ''; location.reload(); } };
}
