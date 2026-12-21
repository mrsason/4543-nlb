/* ⭐ Giá Trị – Nguyên Tắc Vận Hành Vùng Trung Bộ (nội dung cố định, mọi tài khoản xem được) */
const H = (so, t, s) => `<div class="gt-h"><small>— ${so}</small><h3>${t}</h3></div>${s || ''}`;
const QL = [['💰', 'Thu Nhập Cao', 'Chi trả xứng đáng hằng tháng.'], ['🛡️', 'Công Việc Ổn Định', 'Nền tảng phát triển bền vững.'], ['🤝', 'Môi Trường Tôn Trọng', 'Văn hóa làm việc văn minh.'],
  ['📈', 'Cơ Hội Thăng Tiến', 'Lộ trình phát triển rõ ràng.'], ['🏅', 'Thưởng Cuối Năm Cao', 'Ghi nhận xứng đáng thành quả cả năm.']];
const TRU = [['Đạt Mục Tiêu Doanh Thu', 'Hoàn thành chỉ tiêu thi đua 50% + 2 Ngành Hàng.'], ['Làm Khách Hàng Vui Vẻ', 'Luôn tạo trải nghiệm tích cực.'], ['Tìm Khách Hàng Mới', 'Chủ động mở rộng tệp khách.']];
const GHI = [['Ghi nhận trực tiếp', 'Tôn vinh thành tích ngay khi đạt chuẩn.'], ['Khen thưởng xứng đáng', 'Gia tăng thu nhập và thưởng nóng.'], ['Ưu tiên phát triển', 'Mở rộng cơ hội thăng tiến vị trí mới.']];
const SAI = [['Không đạt mục tiêu (bottom)', 'Chuyển shop phù hợp'], ['Không làm khách hàng vui vẻ', 'PNS hướng dẫn'], ['Không nỗ lực tìm khách mới', 'Shop quy mô phù hợp']];
const VH = [['🏢', 'Cấp Bậc Rõ Ràng', 'Không tồn tại anh lớn chị lớn.'], ['🙋', 'Tự Trọng', 'Giữ chuẩn mực để được tôn trọng.'], ['👥', 'Tập Thể Trước Hết', 'Lợi ích chung trên lợi ích riêng.'], ['🌱', 'Cống Hiến Trước', 'Tạo giá trị trước nhận thành quả.']];
const CT = [['Giữ Chuẩn Văn Hóa', 'Tự trọng, kỷ luật, vì tập thể.'], ['Trọn Nghĩa Vụ', 'Đạt doanh thu, giữ khách vui.'], ['Nhận Quyền Lợi', 'Thu nhập cao, thưởng lớn, thăng tiến.']];

export async function render(v) {
  v.innerHTML = `<div class="gt">
  <section class="gt-hero"><i></i><span class="gt-k">Giá Trị – Nguyên Tắc Vận Hành Vùng Trung Bộ</span><h2>Cùng Nhau Bứt Phá Mục Tiêu</h2>
    <p>Minh bạch trong hành động — Công bằng trong ghi nhận — Bền vững trong phát triển</p></section>

  ${H('Thước đo hiệu quả', 'Cam Kết Tỷ Trọng Thi Đua')}
  <section class="gt-card gt-big"><b>50% <em>+ 2 Ngành Hàng</em></b><strong>Mục tiêu doanh thu và thi đua bắt buộc</strong><small>Thước đo trực tiếp năng lực đóng góp của mỗi cá nhân tại siêu thị</small></section>

  ${H('01. Quyền lợi xứng đáng', 'Giá Trị Nhận Lại Khi Đồng Hành')}
  <div class="gt-grid">${QL.map(([i, t, s]) => `<div class="gt-card gt-ql"><span>${i}</span><b>${t}</b><small>${s}</small></div>`).join('')}</div>

  ${H('02. Nghĩa vụ & trách nhiệm', 'Ba Trụ Cột Thực Thi Cốt Lõi')}
  <div class="gt-list">${TRU.map(([t, s], i) => `<div class="gt-card gt-tru"><span>0${i + 1}</span><div><b>${t}</b><small>${s}</small></div></div>`).join('')}</div>

  ${H('03. Cơ chế ghi nhận', 'Làm Tốt — Xứng Đáng Tôn Vinh')}
  <section class="gt-card gt-ghi">${GHI.map(([t, s]) => `<div><span>✓</span><p><b>${t}:</b> ${s}</p></div>`).join('')}</section>

  ${H('04. Cơ chế điều chỉnh', 'Làm Sai & Hướng Xử Lý Minh Bạch')}
  <section class="gt-card gt-tb"><div class="gt-tr gt-th"><span>Hành vi chưa đạt</span><span>Hướng điều chỉnh</span></div>
    ${SAI.map(([a, b]) => `<div class="gt-tr"><span>${a}</span><b>${b}</b></div>`).join('')}</section>

  ${H('05. Văn hóa nền tảng', 'Môi Trường Công Bằng, Minh Bạch, Rõ Ràng')}
  <div class="gt-grid g2">${VH.map(([i, t, s]) => `<div class="gt-card gt-ql"><span>${i}</span><b>${t}</b><small>${s}</small></div>`).join('')}</div>

  ${H('Chu trình giá trị', 'Cống Hiến Trước — Thành Quả Sau')}
  <div class="gt-ct">${CT.map(([t, s], i) => `<div class="gt-card"><span class="${i === 2 ? 'cam' : ''}">${i + 1}</span><b>${t}</b><small>${s}</small></div>`).join('<em>›</em>')}</div>

  <section class="gt-end"><h2>Cùng Nhau Bứt Phá Mục Tiêu</h2><p>Minh bạch trong hành động — Công bằng trong ghi nhận — Bền vững trong phát triển</p><b>Trao Đổi & Giải Đáp Thắc Mắc</b></section>
  </div>`;
}
