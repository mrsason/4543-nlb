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
  else if (!isQL()) h += `<section class="card"><div class="band g"><span>🧰 Công cụ bán hàng</span></div><div class="cc">${[['#sodo', '🧹', 'Sơ đồ vệ sinh'], ['#baogia', '🧾', 'Báo giá'], ['#popup', '🏷️', 'In Popup'], ...(isPG() ? [] : [['#bbhh', '📦', 'Biên bản hàng hóa']]), ...(L.pmh ? [[L.pmh, '🎟️', 'Phiếu mua hàng']] : []), ['#kd/kh', '🗺️', 'Khách theo khu'], ['#kd/ch', '📅', 'Cơ hội tháng'], ['#kd/qd', '📈', 'DT quy đổi'], ...(L.toRoi ? [[L.toRoi, '📄', 'Tờ rơi']] : [])].map(([u, i, t]) => `<a href="${esc(u)}"${u.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}><span>${i}</span><b>${t}</b></a>`).join('')}</div></section>`;
  else { const o = (u, i, t) => u ? `<a href="${esc(u)}"${u.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}><span>${i}</span><b>${t}</b></a>` : '', nh = (t, a) => `<section class="card"><div class="band g"><span>${t}</span></div><div class="cc">${a.join('')}</div></section>`;
    h += nh('👥 Nhân sự', [o('#lich', '🗓️', 'Lịch làm việc'), o('#nv', '🪪', 'Hồ sơ NV'), o('#tthoc', '🎓', 'Huấn luyện'), o('#dt/hang/tong', '🏅', 'Xếp hạng'), o('#giao/tk', '📊', 'Thống kê việc'), o('#sodo', '🧹', 'Sơ đồ vệ sinh')])
      + nh('🧰 Bán hàng', [o('#baogia', '🧾', 'Báo giá'), o('#popup', '🏷️', 'In Popup'), o('#bbhh', '📦', 'Biên bản hàng hóa'), o(L.pmh, '🎟️', 'Phiếu mua hàng'), o('#kd/kh', '🗺️', 'Khách theo khu'), o('#kd/ch', '📅', 'Cơ hội tháng'), o('#kd/qd', '📈', 'DT quy đổi')])
      + nh('📣 Truyền thông · Hệ thống', [o('#bai', '📣', 'Bài share'), o('#giao/rs', '🏃', 'Lịch roadshow'), o('#giao/qc', '📢', 'Quảng cáo có phí'), o(L.toRoi, '📄', 'Tờ rơi'), o('#caidat', '⚙️', 'Cài đặt')]); }
  if (!isQL() && (me.role !== 'tt' || ttAdmin())) h += `<details class="card dmk"><summary>🔑 Đổi mật khẩu</summary><div class="cb">
    <p class="mut sm">${me.role === 'tt' ? 'Mật khẩu chung của tài khoản Thực tập (đang vào bằng mật khẩu quản lý).' : 'Mật khẩu 4 số của bạn. Đổi lúc nào cũng được.'}</p>
    <input id="p1" type="password" autocomplete="new-password" placeholder="${me.role === 'tt' ? 'Mật khẩu mới (ít nhất 3 ký tự)' : 'Mật khẩu mới – 4 số'}" ${me.role === 'tt' ? '' : 'inputmode="numeric" maxlength="4"'}>
    <input id="p2" type="password" autocomplete="new-password" placeholder="Nhập lại mật khẩu mới">
    <button class="btn wide" id="cp">Lưu mật khẩu mới</button></div></details>`;
  h += `<button class="btn ghost wide danger" id="lo">Đăng xuất</button><p class="mut c sm">${APP_NAME} · v${APP_VER}${isDemo ? ' · Bản xem thử' : ''}</p>`;
  v.innerHTML = h;
  const cp = v.querySelector('#cp');
  if (cp) cp.onclick = async () => { const a = v.querySelector('#p1').value.trim(), b = v.querySelector('#p2').value.trim();
    if (me.role === 'tt' ? a.length < 3 : !/^\d{4}$/.test(a) || a === '4543') return toast(me.role === 'tt' ? 'Mật khẩu ít nhất 3 ký tự' : 'Mật khẩu là 4 chữ số, khác 4543', 'err'); if (a !== b) return toast('Hai lần nhập không khớp', 'err');
    cp.disabled = true; try { await api.changePw(a); toast('Đã đổi mật khẩu', 'ok'); v.querySelector('#p1').value = v.querySelector('#p2').value = ''; } catch (e) { toast(errMsg(e), 'err'); } cp.disabled = false; };
  v.querySelector('#lo').onclick = async () => { if (await confirmBox('Đăng xuất khỏi máy này?', 'Đăng xuất')) { await api.logout(); location.hash = ''; location.reload(); } };
}
