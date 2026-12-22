/* ☰ Thêm */
import { api, isDemo } from '../api.js';
import { S, isQL, isPG } from '../state.js';
import { esc, avatar, confirmBox, toast, errMsg } from '../ui.js';
import { APP_VER, APP_NAME } from '../config.js';
import { ttTen, ttAdmin } from './tt.js';

export async function render(v) {
  const me = S.me, L = { ...(S.settings.LINKS || {}), ...(S.kv.lienKet || {}) };
  const item = (href, ic, t, s = '') => `<a class="mi" href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}><span>${ic}</span><b>${t}</b>${s ? `<small>${s}</small>` : ''}<i>›</i></a>`;
  let h = `<a class="gt-link" href="#giatri"><span>⭐</span><div><small>Quan trọng · Đọc kỹ</small><b>Giá Trị – Nguyên Tắc Vận Hành Vùng Trung Bộ</b><em>Quyền lợi · Nghĩa vụ · Ghi nhận · Điều chỉnh · Văn hóa</em></div><i>›</i></a>` + `<section class="card"><div class="cb me-card">${avatar(me.ngan, me.id)}<div><b>${esc(me.ten)}</b><div class="mut">${me.role === 'ql' ? 'Quản lý · 23989' : me.role === 'pg' ? 'PG' : me.role === 'tt' ? '🎓 Đang học: ' + esc(ttTen() || '—') : 'Mã NV ' + esc(me.id)}</div></div></div></section>`;
  if (me.role === 'tt') h += `<section class="card"><div class="mlist">
    ${item('#ttkh', '⭐', 'Trải nghiệm KH', 'Chính sách')}
    ${item('#tthoc', '📘', 'Học nghiệp vụ', 'Tiến độ')}
    ${item('#tthoi', '💬', 'Hỏi nghiệp vụ', 'Ôn lại')}
    ${item('#baogia', '🧾', 'Báo giá', 'Khách công ty')}
    ${item('#notif', '🔔', 'Thông báo')}
  </div></section>`;
  else h += `<section class="card"><div class="mlist">
    ${item('#notif', '🔔', 'Thông báo', 'Xem lại 30 ngày, bật/tắt')}
    ${item('#popup', '🏷️', 'In Popup', 'In bảng giá, popup khuyến mãi')}
    ${item('#baogia', '🧾', 'Báo giá', 'Khách công ty, xuất PDF + Excel')}
    ${item('#kd', '📈', 'Kinh doanh', 'Khách hàng theo khu, cơ hội tháng, DT quy đổi')}
    ${isQL() ? item('#lich', '🗓️', 'Lịch làm việc tuần', 'NV + PG') : ''}
    ${isPG() ? item('#dt', '💰', 'Doanh thu siêu thị') : item('#dt/hang/cm', '🎯', 'Cam kết doanh thu')}
    ${isQL() ? item('#tthoc', '🎓', 'Huấn luyện nhân viên mới', 'Người học, danh sách nghiệp vụ') : ''}
    ${isQL() ? item('#giao/mau', '🔁', 'Việc lặp lại', 'Share bài, vệ sinh…') + item('#giao/toroi', '📄', 'Tờ rơi', 'Tuyến lâu chưa phát, giao tuyến') + item('#nv', '👥', 'Hồ sơ nhân viên', 'Thông tin, sinh nhật, tài khoản') + item('#caidat', '⚙️', 'Cài đặt', 'Đồng bộ kho số, hướng dẫn') : ''}
  </div></section>`;
  if ((L.toRoi || L.pmh) && me.role !== 'tt') h += `<section class="card"><div class="band g"><span>Trang khác</span></div><div class="mlist">
    ${L.toRoi ? item(L.toRoi, '📄', 'Tờ rơi 4543') : ''}
    ${L.pmh ? item(L.pmh, '🎟️', 'Phiếu mua hàng giờ vàng') : ''}
  </div></section>`;
  if (!isQL() && (me.role !== 'tt' || ttAdmin())) h += `<section class="card"><div class="band b"><span>🔑 Đổi mật khẩu</span></div><div class="cb">
    <p class="mut sm">${me.role === 'tt' ? 'Mật khẩu chung của tài khoản Thực tập (đang vào bằng mật khẩu quản lý).' : 'Mật khẩu mặc định là 4543. Đổi hay không tuỳ bạn.'}</p>
    <input id="p1" type="password" autocomplete="new-password" placeholder="Mật khẩu mới (ít nhất 3 ký tự)">
    <input id="p2" type="password" autocomplete="new-password" placeholder="Nhập lại mật khẩu mới">
    <button class="btn wide" id="cp">Lưu mật khẩu mới</button></div></section>`;
  h += `<button class="btn ghost wide danger" id="lo">Đăng xuất</button><p class="mut c sm">${APP_NAME} · v${APP_VER}${isDemo ? ' · Bản xem thử' : ''}</p>`;
  v.innerHTML = h;
  const cp = v.querySelector('#cp');
  if (cp) cp.onclick = async () => { const a = v.querySelector('#p1').value.trim(), b = v.querySelector('#p2').value.trim();
    if (a.length < 3) return toast('Mật khẩu ít nhất 3 ký tự', 'err'); if (a !== b) return toast('Hai lần nhập không khớp', 'err');
    cp.disabled = true; try { await api.changePw(a); toast('Đã đổi mật khẩu', 'ok'); v.querySelector('#p1').value = v.querySelector('#p2').value = ''; } catch (e) { toast(errMsg(e), 'err'); } cp.disabled = false; };
  v.querySelector('#lo').onclick = async () => { if (await confirmBox('Đăng xuất khỏi máy này?', 'Đăng xuất')) { await api.logout(); location.hash = ''; location.reload(); } };
}
