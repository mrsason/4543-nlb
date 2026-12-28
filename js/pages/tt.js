/* 🎓 Nhân viên thực tập: Trải nghiệm KH · Học nghiệp vụ · Hỏi nghiệp vụ
   - Mỗi bạn đăng nhập xong nhập tên → tiến độ, các bước đã ghi lưu riêng theo tên (bảng tt_hoc, khoá nv|<tên>)
   - Danh sách nghiệp vụ dùng chung (khoá _ds): ai cũng thêm / bỏ được
   - Hỏi nghiệp vụ: AI (Gemini, khoá trên máy chủ) chỉ trả lời từ tài liệu trong trang + các bước bạn đã ghi */
import { api, MASTER_KEY } from '../api.js';
import { isQL } from '../state.js';
import { esc, toast, errMsg, sheet, confirmBox, fold, vnDate } from '../ui.js';

const LS = 'dmx4543-tt-ten';
export const ttTen = () => { try { return localStorage.getItem(LS) || ''; } catch (e) { return ''; } };
const setTen = t => { try { t ? localStorage.setItem(LS, t) : localStorage.removeItem(LS); } catch (e) { } };
const keyOf = t => 'nv|' + fold(t);
/* quyền quản lý: tài khoản Quản lý, hoặc vào tài khoản Thực tập bằng mật khẩu chung của quản lý */
export const ttAdmin = () => { if (isQL()) return true; try { return localStorage.getItem(MASTER_KEY) === '1'; } catch (e) { return false; } };
const dmy = ymd => ymd ? ymd.slice(8, 10) + '/' + ymd.slice(5, 7) + '/' + ymd.slice(0, 4) : '';

/* ---------------- nội dung chính sách (tóm tắt tài liệu K.TNKH pid 574 + thông báo Đo lường phục vụ 11/2026) ---------------- */
const CH = [
{ t: 'Chính sách bảo hành, đổi trả', s: 'TGDĐ/ĐMX · áp dụng T3/2021 · có cập nhật', h: `
<div class="tt-blk"><h3>Nhóm 1 — sản phẩm TGDĐ/ĐMX kinh doanh</h3>
<p>Trừ gia dụng không điện, phụ kiện không điện, hàng trưng bày điện tử – điện lạnh, sản phẩm đã sử dụng.</p>
<div class="tt-rows tt-3"><div class="hd"><span>Hình thức</span><span>Tháng đầu tiên</span><span>Tháng 2 → 12</span></div>
<div><span>Bảo hành có cam kết (chỉ sản phẩm chính)</span><span>0%</span><span>0%</span></div>
<div><span>Hư gì đổi nấy (cùng model, dung lượng, màu)</span><span>0% · đổi full box +20% HĐ</span><span>10% HĐ/tháng (+ full box 20%)</span></div>
<div><span>Hoàn tiền (lỗi và không lỗi)</span><span>20% HĐ</span><span>10% HĐ/tháng</span></div></div></div>
<div class="tt-blk"><h3>Bảo hành có cam kết 12 tháng</h3><ul>
<li>Bảo hành xong trong 15 ngày; không bảo hành lại lần 2 trong 30 ngày.</li>
<li>Vi phạm cam kết: KH được hư gì đổi nấy ngay hoặc hoàn tiền phí giảm 50%.</li>
<li>Từ tháng 13: chỉ bảo hành hãng (nếu có).</li>
<li>Phụ kiện hãng Hydrus (cáp, adapter, sạc dự phòng): không bảo hành, đổi trả trong 7 ngày nếu lỗi kỹ thuật; không trả nếu đã sử dụng.</li></ul></div>
<div class="tt-blk"><h3>Hư gì đổi nấy – lưu ý</h3><ul>
<li>Không có sản phẩm chính để đổi: áp dụng bảo hành có cam kết hoặc hoàn tiền phí giảm 50%.</li>
<li>Phụ kiện đi kèm: đổi miễn phí trong 12 tháng; không có phụ kiện tương đương thì bảo hành hãng.</li>
<li>Lỗi phần mềm: không đổi, chỉ khắc phục phần mềm.</li>
<li>Tuyệt đối không đổi full box cho KH, trừ khi KH chịu phí 20% giá trị HĐ.</li>
<li>Không áp dụng cho đồng hồ (trừ ELIO, SKMEI, SMILE KID) và phụ kiện có điện.</li></ul></div>
<div class="tt-blk"><h3>Điều kiện đổi trả</h3><ul>
<li>Giữ nguyên 100% hình dạng ban đầu, đủ điều kiện bảo hành hãng; thân máy, màn hình không trầy xước.</li>
<li>Chỉ dùng cho mục đích cá nhân, không thương mại.</li>
<li>Hoàn trả đủ hộp, sạc, phụ kiện: mất hộp thu 2% HĐ (điện thoại, tablet, laptop, LCD/PC, đồng hồ, máy in); mất phụ kiện thu theo giá bán tối thiểu trên web (tối đa 5% HĐ).</li>
<li>Hoàn trả toàn bộ hàng khuyến mãi; mất thì thu theo giá đã công bố.</li></ul></div>
<div class="tt-blk"><h3>Đồng hồ (từ 15/12/2024)</h3><ul>
<li>ELIO, EYKI, SKMEI, SMILE KID: 1 đổi 1 trong 6 tháng nếu lỗi kỹ thuật từ NSX.</li>
<li>Hãng còn lại: bảo hành 12 tháng (bộ máy, không bảo hành dây vỏ); lỗi NSX đổi miễn phí tháng đầu, tháng 2–12 phí 10% HĐ/tháng.</li>
<li>Không áp dụng hoàn tiền. Thay pin miễn phí trọn đời đồng hồ Quartz.</li></ul></div>
<div class="tt-blk"><h3>Nhóm hàng khác</h3><div class="tt-ls">
<div class="tt-it"><b>Nhóm 2: gia dụng không điện, phụ kiện xe đạp, phụ kiện không điện, lọc nước không điện, điện dân dụng, sản phẩm khuyến mãi, chậu/bồn rửa</b><div>Không bảo hành, không đổi trả tại ĐMX; có lỗi thì liên hệ bảo hành hãng. Miếng dán trước–sau: lần 2 mua giá 50%. Miếng dán kính: dán lại miễn phí trong 30 ngày nếu bong tróc keo hoặc lỗi cảm ứng.</div></div>
<div class="tt-it"><b>Trưng bày & đã sử dụng — điện tử, điện lạnh, máy lọc nước, gia dụng có điện, gia dụng lắp đặt (mua từ 14/10/2024)</b><div>Lỗi NSX 7 ngày đầu: hoàn tiền 100%. Ngày 8–30: phí trả hàng 10% HĐ (chỉ sản phẩm lỗi). Từ ngày 31: không đổi trả, bảo hành hãng.</div></div>
<div class="tt-it"><b>Trưng bày & đã sử dụng — nhóm hàng khác</b><div>Lỗi kỹ thuật tháng đầu: bảo hành hoặc hoàn tiền phí 10% HĐ. Từ tháng 2: không đổi trả, bảo hành hãng. Chỉ áp dụng sản phẩm chính.</div></div>
<div class="tt-it"><b>Xe đạp (chỉ lỗi NSX; sản phẩm chính là khung sườn)</b><div>Hàng mới: bảo hành cam kết 6 hoặc 12 tháng tùy hãng. Hoàn tiền chỉ khi khung sườn nứt, gãy do NSX: tháng đầu phí 20%, các tháng sau 10% HĐ/tháng. Hàng trưng bày: lỗi tháng đầu bảo hành hoặc hoàn tiền phí 10% (nứt khung sườn đổi không mất phí); từ tháng 2 bảo hành hãng. Xe không lỗi không đổi trả.</div></div>
<div class="tt-it"><b>Dụng cụ gia đình</b><div>Hàng mới: 1 đổi 1 trong 30 ngày (lỗi kỹ thuật, đổi đúng mã) cho máy bơm nước, ổn áp, đồ nghề dùng điện, thang xếp, xe đẩy; không hoàn tiền. Trừ: máy bơm Panasonic 1 đổi 1 trong 7 ngày; thang xếp, xe đẩy Tolsen và dụng cụ sửa chữa không điện không áp dụng. Hàng đã sử dụng: lỗi tháng đầu bảo hành tại ĐMX; từ tháng 2 bảo hành hãng.</div></div>
<div class="tt-it"><b>Máy in</b><div>1 đổi 1 trong tháng đầu nếu lỗi kỹ thuật; hết hàng đổi thì bảo hành hoặc hoàn tiền phí 10% HĐ. Từ tháng 2: chuyển hãng bảo hành. Không lỗi: không đổi trả.</div></div>
<div class="tt-it"><b>Phụ kiện có điện AVA</b><div>Bảo hành có cam kết và hoàn tiền trong 3 tháng đầu; từ tháng 4 không đổi trả, bảo hành.</div></div>
</div></div>` },

{ t: 'Cách chấm điểm phục vụ', s: 'Khảo sát · ghi nhận sao · công thức · trễ hẹn', h: `
<div class="tt-blk"><h3>Kịch bản khảo sát mới <i class="tt-tag">Offline & Online</i></h3>
<p>Mỗi khách hàng nhận <b>1 khảo sát</b> cho cả quá trình mua sắm, sử dụng dịch vụ.</p>
<div class="tt-2"><div class="tt-st g"><div class="s">★★★★★</div>5 sao: Hài lòng</div><div class="tt-st r"><div class="s">★<i>★★★★</i></div>1–4 sao: Không hài lòng, cần cải thiện</div></div>
<div class="tt-note">Khách đánh giá 1–4 sao được hỏi thêm điều mong muốn cải thiện. <b>KSKH gửi thông tin đánh giá 1–4 sao đến siêu thị và Online</b> để cải thiện chất lượng phục vụ.</div></div>
<div class="tt-blk"><h3>Nguyên tắc ghi nhận đánh giá <i class="tt-tag">Offline & Online</i></h3>
<div class="tt-rows"><div><span>KH đánh giá 4–5 sao</span><span>Ghi nhận đúng số sao khách hàng đánh giá</span></div>
<div><span>KH đánh giá 1–3 sao</span><span>Bộ phận <b>liên quan</b> ghi đúng số sao KH đánh giá; bộ phận <b>không liên quan</b> ghi nhận <i class="tt-pill">3 sao</i></span></div>
<div><span>CSKH không liên hệ được KH</span><span>Ghi nhận đúng số sao khách hàng đánh giá</span></div></div></div>
<div class="tt-blk"><h3>Công thức Điểm phục vụ <i class="tt-tag">Kênh Offline</i></h3>
<div class="tt-eq"><span class="res">Điểm phục vụ</span><em>=</em><span class="p">Điểm hài lòng</span><em>−</em><span class="m">Điểm than phiền</span><em>−</em><span class="m">Điểm camera</span><em>−</em><span class="n">Điểm trễ hẹn (từ 01/11/2026)</span></div>
<div class="tt-frac"><div class="lb">Điểm trễ hẹn =</div><div class="tu">Tổng số đơn hàng siêu thị giao trễ</div><div>Tổng số đơn hàng siêu thị đi giao thành công</div></div>
<p class="tt-b">Đơn giao trễ là đơn rơi vào 1 trong 2 trường hợp:</p>
<div class="tt-2"><div class="tt-case"><b>① Đến nhà khách sau giờ hẹn giao</b><br>Có chỉnh hẹn thì tính theo giờ hẹn mới nhất.</div><div class="tt-case"><b>② Chỉnh hẹn trễ hơn với lý do khác</b><br>Ngoài “Khách hàng đổi giờ” và “Không liên lạc được Khách hàng”.</div></div>
<div class="tt-note">Kênh Online: chỉ thay đổi kịch bản khảo sát; công thức Điểm phục vụ và các điểm thành phần giữ nguyên.</div></div>
<div class="tt-blk"><h3>Điểm khách hàng hài lòng</h3>
<p>Điểm KH hài lòng = 50% × (Điểm tạm tính × Tỷ lệ tiếp cận thành công quy đổi) + 50% × (Điểm tạm tính × Tỷ lệ đơn hàng phục vụ)</p>
<ul><li><b>Điểm tạm tính</b> = (Tổng điểm ĐH thường được đánh giá + Tổng điểm ĐH QR × 0,1) ÷ (SL ĐH thường được đánh giá + SL ĐH QR × 0,1)</li>
<li><b>Tỷ lệ tiếp cận thành công</b> = (SL ĐH thường khảo sát thành công + SL ĐH QR thành công × 0,1) ÷ (SL ĐH thường đã gửi khảo sát + SL ĐH QR đã gửi × 0,1)</li></ul>
<div class="tt-rows"><div><span>Mua tại siêu thị</span><span>Gửi khảo sát và tính vào điểm hài lòng siêu thị (nhận tại ST, ST giao, Tận Tâm/đối tác giao)</span></div>
<div><span>Mua online</span><span>Gửi khảo sát nhưng không tính điểm hài lòng siêu thị; KH than phiền liên quan ST thì tính vào tỷ lệ than phiền</span></div>
<div><span>Không để lại SĐT (thu hộ, thẻ cào…)</span><span>Khảo sát qua QR Code, ghi nhận điểm hài lòng (hệ số 0,1)</span></div></div>
<div class="tt-note">Khảo sát gửi khi đơn hoàn tất giao hàng; điểm tính theo ngày KH đánh giá. Điểm phục vụ tháng trước chốt lúc <b>23h59 ngày 8</b> tháng sau.</div></div>
<div class="tt-blk"><h3>Lộ trình áp dụng</h3>
<div class="tt-tl"><div><i></i><b>01/11/2026</b>Áp dụng kịch bản khảo sát và cách tính mới</div><div><i class="c2"></i><b>17/11/2026</b>Xem được Điểm phục vụ trên hệ thống</div><div><i class="c3"></i><b>01/12/2026</b>Áp dụng chính thức</div></div></div>` },

{ t: 'Than phiền và mức độ xử lý', s: 'Định nghĩa · mốc ghi nhận · nhóm 1, nhóm 2', h: `
<div class="tt-blk"><h3>Thế nào là than phiền?</h3><p>Vấn đề KH phản ánh, K.TNKH kiểm tra thấy nằm trong tầm kiểm soát của siêu thị và gây phiền lòng cho KH — KH không cần nói “chưa hài lòng”.</p></div>
<div class="tt-blk"><h3>Ghi nhận vào tháng nào?</h3>
<div class="tt-rows"><div><span>Từ đánh giá</span><span>Theo thời điểm KH đánh giá</span></div><div><span>KH gọi tổng đài</span><span>Theo thời điểm KH liên hệ và GQKN tiếp nhận</span></div></div>
<div class="tt-note">Ghi nhận dựa trên <b>lần phản ánh đầu tiên</b>; các lần sau không xét loại bỏ, nên siêu thị không liên lạc làm phiền KH.</div></div>
<div class="tt-blk"><h3>Phân biệt 2 nguồn</h3>
<div class="tt-rows"><div><span>Nguồn KH hài lòng</span><span>Từ notify gửi đánh giá ĐH · tiêu đề BCNB <b>[K.TNKH - ĐIỂM KH HÀI LÒNG]</b> · mốc theo thời gian KH đánh giá</span></div>
<div><span>Ngoài nguồn</span><span>Happycall, tổng đài, Facebook… · tiêu đề <b>[GQKN - THAN PHIỀN]</b> · mốc theo thời gian KH liên hệ và GQKN tiếp nhận</span></div></div></div>
<div class="tt-blk"><h3>Mức độ xử lý</h3>
<div class="tt-grp n1">Nhóm 1 – Nghiêm trọng</div><div class="tt-ls">
<div class="tt-it"><b>Phục vụ không tốt (gồm không giữ cam kết) làm KH không hài lòng, bỏ về</b><i class="lv l3">Lần 1: trả về RSM</i><i class="lv l4">Lần 2 trong 2 tháng liên tiếp: trả Phòng Nhân sự</i></div>
<div class="tt-it"><b>Tỏ thái độ khi phục vụ KH</b><i class="lv l3">Lần 1: trả về RSM</i><i class="lv l4">Lần 2 trong 2 tháng liên tiếp: trả Phòng Nhân sự</i></div>
<div class="tt-it"><b>Không nỗ lực phục vụ khi hết hàng, từ chối yêu cầu của KH</b><div>Trừ yêu cầu không liên quan kinh doanh. Ngoài khả năng thì xin ý kiến cấp trên.</div><i class="lv l3">Lần 1: trả về RSM</i><i class="lv l4">Lần 2 trong 2 tháng liên tiếp: trả Phòng Nhân sự</i></div>
<div class="tt-it"><b>Vi phạm thông tin cá nhân KH</b><div>Thu thập dữ liệu từ thiết bị KH, tự chụp thẻ ngân hàng; chia sẻ thông tin KH; bình luận tiêu cực, thiếu tôn trọng KH trên mạng xã hội.</div><i class="lv l4">Lần 1: trả Phòng Nhân sự</i></div>
<div class="tt-it"><b>Bán sản phẩm MWG không kinh doanh, hoặc không xuất hóa đơn/biên nhận cho KH</b><div>Trừ lỗi hệ thống.</div><i class="lv l5">Lần 1: sa thải</i></div>
<div class="tt-it"><b>Trục lợi ưu đãi, khuyến mãi dành cho KH</b><i class="lv l5">Lần 1: sa thải</i></div></div>
<div class="tt-grp n2">Nhóm 2 – Than phiền khác</div><div class="tt-ls">
<div class="tt-it"><b>Không giữ cam kết với KH</b><i class="lv l1">Lần 1: nhắc nhở văn bản</i><i class="lv l1">Lần 2 trong 2 tháng: văn bản lần cuối</i><i class="lv l4">Lần 3 trong 2 tháng: trả Phòng Nhân sự</i></div>
<div class="tt-it"><b>Vấn đề khác làm KH không hài lòng</b><i class="lv l1">Lần 1: nhắc nhở văn bản</i><i class="lv l1">Lần 2 trong 2 tháng: văn bản lần cuối</i><i class="lv l3">Lần 3 trong 2 tháng: trả về RSM</i></div></div>
<div class="tt-note">PG bị than phiền nhóm 1: dời khỏi hệ thống MWG, tạm không bố trí PG hãng đó 3 tháng tại siêu thị. Nhóm 2: dời khỏi siêu thị + biên bản; 3 biên bản của PG cùng hãng trong 1 tháng thì tạm ngưng PG hãng đó 1 tháng.</div></div>` },

{ t: 'Tiêu chí camera · Thưởng phục vụ', s: '6 tiêu chí camera · quỹ thưởng · chia thưởng', h: `
<div class="tt-blk"><h3>Tiêu chí đánh giá camera</h3><div class="tt-ls">
<div class="tt-it tt-cam"><i>Bãi xe</i><div>KH đến: dắt xe vào bãi cho KH (trừ khi KH tự chạy vào vị trí đậu) khi đang không bận phục vụ KH khác.</div></div>
<div class="tt-it tt-cam"><i>Bãi xe</i><div>KH về: dắt xe ra khỏi bãi cho KH khi không bận (trừ khi KH tự chạy ra hoặc TĐKH bận phục vụ KH).</div></div>
<div class="tt-it tt-cam"><i>Bãi xe</i><div>ST không có TĐKH (hoặc ca không có): NV/QL/PG không bận thì ra khóa xe cho KH. ST có TĐKH: đưa và nhận thẻ xe bằng 2 tay.</div></div>
<div class="tt-it tt-cam"><i class="g">Trong ST</i><div>100% KH được NV/QL/PG tiếp cận, hỏi thăm nhu cầu (trừ khi tất cả đang bận phục vụ KH khác).</div></div>
<div class="tt-it tt-cam"><i class="g">Trong ST</i><div>KH ra hiệu cần hỗ trợ: phản hồi trong <b>5 giây</b> (lời nói hoặc cử chỉ).</div></div>
<div class="tt-it tt-cam"><i class="g">Trong ST</i><div>Đưa/nhận bằng 2 tay với KH (quy tắc bàn tay).</div></div></div></div>
<div class="tt-blk"><h3>Thưởng phục vụ</h3>
<p>Quỹ thưởng PV siêu thị = Doanh thu quy đổi siêu thị<sup>0,65</sup> × 2,1 × Tỷ lệ thưởng</p>
<div class="tt-lvb"><div class="lo">Điểm PV dưới 7<br>Thưởng 0</div><div class="mi">Từ 7 đến dưới 9<br>Thưởng 100%</div><div class="ok">Từ 9 trở lên<br>Thưởng 120%</div></div>
<ul><li>Quỹ NV/TĐKH = Quỹ thưởng PV ST ÷ Tổng hệ số nhân sự × Tổng hệ số nhân sự nhân viên.</li>
<li>Hệ số nhân sự = Số lượng × Hệ số chức vụ (QL 1,5 · TC 1,2 · NV 1).</li>
<li>Thưởng NV = Quỹ NV × Tỷ trọng thu nhập NV tại siêu thị.</li></ul>
<div class="tt-note">QL, TC, NV, TĐKH bị KH than phiền trong tháng sẽ không được ghi nhận giờ công/thu nhập để tính thưởng phục vụ.</div></div>` },

{ t: 'Lỗi sai thiết kế cần tránh', s: '6 lỗi · cách xử lý', h: `
<div class="tt-blk"><div class="tt-ls">
<div class="tt-it"><b>✖ Chiêu trò tăng điểm</b><div>Cắt đuôi biên nhận có SĐT khiếu nại 18001062/18001063 hoặc QR đánh giá; lấy SĐT của QL/NV điền thay khi KH không cho số; dùng QR trên biên nhận thu hộ, thẻ cào của KH để tự đánh giá 5 sao.</div></div>
<div class="tt-it"><b>✖ Biên nhận / hóa đơn</b><div>Xuất nhưng không đưa KH, hoặc không xuất (trừ KH lấy ebill). Đưa biên nhận/hóa đơn là bắt buộc; KH nhận hay không là quyền của KH.</div></div>
<div class="tt-it"><b>✖ Bảo mật thông tin KH</b><div>Tự ghi âm, quay video KH; lấy thông tin từ thiết bị KH; chụp thẻ ngân hàng; chia sẻ thông tin KH (kể cả đồng nghiệp, đối tác không liên quan); bình luận tiêu cực về KH trên mạng; quay TikTok, livestream tại khu vực phục vụ KH trong giờ mở cửa.</div></div>
<div class="tt-it"><b>✖ SĐT cá nhân</b><div>Từ 04/8/2018 NV/QL không cung cấp SĐT cá nhân cho KH; tư vấn KH số tổng đài. KH khăng khăng thì NV trao đổi QL, QL có thể cho số của QL và chịu trách nhiệm nếu phát sinh than phiền.</div></div>
<div class="tt-it"><b>✖ Chế tài riêng</b><div>Công ty không đồng thuận việc QLST đưa ra chế tài riêng để xử lý NV.</div></div>
<div class="tt-it"><b>✖ Ghi nhận user</b><div>QLST phải chia sẻ rõ và hoàn tất với NV trước khi ghi nhận user lỗi; không ghi nhận cho NV sắp nghỉ thay user của mình. Không nhờ gỡ/cập nhật user sau khi hệ thống chốt 23h59 ngày 08 hàng tháng.</div></div></div></div>
<div class="tt-blk"><h3>Xử lý</h3><div class="tt-rows">
<div><span>Chiêu trò tăng điểm (từ 01/04/2025)</span><span>Siêu thị phát sinh: không có thưởng phục vụ. Cá nhân: RSM đưa hướng xử lý.</span></div>
<div><span>Upload camera giải trình lên Google Drive/YouTube (từ 12/10/2022)</span><span>Lần 1 trong tháng: giải trình không được chấp nhận, vẫn ghi than phiền cho ST và cá nhân; kỷ luật bằng văn bản trên HRM. Lần 2 trong tháng: trả Phòng Nhân sự.</span></div></div></div>` },

{ t: 'App Quà tặng VIP', s: 'Áp dụng từ 01/06/2022 · tích điểm · dùng điểm', h: `
<div class="tt-blk"><h3>Khi tạo đơn hàng</h3><p>Thay vì hỏi SĐT và tên, hỏi KH <b>đã có App Quà tặng VIP chưa</b>.</p>
<ul><li>Có app: nhờ KH mở app, bắn mã Barcode → SĐT, tên tự cập nhật, đơn tự tích điểm và được dùng điểm.</li>
<li>Chưa có: hướng dẫn tải app (nếu KH có nhu cầu); tải sau thì đăng nhập app và bấm “Xác thực” để nhận điểm.</li></ul></div>
<div class="tt-blk"><h3>3 cách tích điểm tại chỗ</h3><ul><li>App POS quét QR Code của KH</li><li>App POS/súng bắn quét Barcode</li><li>Nhập SĐT + mã định danh của KH</li></ul>
<div class="tt-note">Tích điểm sau: KH để lại SĐT → đơn giao thành công → KH bấm “Xác thực” trong app, điểm cộng sau 48h.</div></div>
<div class="tt-blk"><h3>Điều kiện tích điểm</h3><ul><li>Đơn đã thanh toán 100% (hoặc đủ phần trả trước) và hoàn tất giao hàng; điểm vào tài khoản sau 48h.</li>
<li>Không áp dụng: mua B2B, ưu đãi nhân viên, sàn TMĐT, đơn đổi trả không mất phí trong 48h.</li>
<li>Thanh toán chuyển khoản: tích thêm 0,5% số tiền chuyển khoản.</li></ul></div>
<div class="tt-blk"><h3>Dùng điểm</h3><ul><li>Tối đa 10% giá trị đơn hàng; trừ điểm khi KH xác nhận bằng Barcode hoặc mã định danh.</li>
<li>Đơn hủy: hoàn điểm ngay. Đơn nhập trả: hoàn điểm trong 48h.</li>
<li>KH chỉ lấy một phần đơn: nhập trả đơn cũ, tạo đơn mới (không dùng điểm).</li></ul></div>
<div class="tt-blk"><h3>Tỷ lệ tích điểm (TGDĐ/ĐMX/ĐMS)</h3><div class="tt-rows tt-r">
<div><span>Điện thoại, tablet, laptop (trừ Apple)</span><span>0,2%</span></div><div><span>Điện thoại, tablet, laptop Apple</span><span>0,1%</span></div>
<div><span>Phụ kiện, đồng hồ, nhóm khác (trừ Apple)</span><span>0,5%</span></div><div><span>Phụ kiện, đồng hồ Apple</span><span>0,1%</span></div>
<div><span>Gia dụng, xe đạp</span><span>0,5%</span></div><div><span>Điện tử, điện lạnh</span><span>0,2%</span></div><div><span>SIM số, thẻ cào, thu hộ, dịch vụ</span><span>0%</span></div></div></div>` },
];

/* ---------------- danh sách nghiệp vụ mặc định (phiếu đánh giá năng lực NV thực tập) ---------------- */
const DEF = [
  { id: 'kho', t: 'Nghiệp vụ kho', i: [
    ['Nhập hàng từ nhà cung cấp', 'Kiểm tra mã PO nhập hàng, đúng quy trình kế toán/nhập kho.'],
    ['Kiểm tra, nhận hàng từ Nội bộ và NCC', 'Kiểm tra chứng từ vận chuyển trên ERP, thao tác nhận hàng.'],
    ['Xuất chuyển hàng, tạo chứng từ vận chuyển', 'Thao tác kiểm tra chuyển kho theo đúng quy trình.'],
    ['In FIFO và kiểm tra FIFO hàng nhập kho', 'Kiểm tra sai sót file cuối ngày.'],
    ['Tạo Jobcard và chuyển bảo hành', 'Thao tác chuyển job bảo hành.'],
    ['Upload hình máy cũ', 'Kiểm tra sản phẩm lỗi nhập máy cũ theo yêu cầu.'],
    ['Tạo yêu cầu chuyển đổi trạng thái', 'Tạo yêu cầu chuyển đổi trạng thái máy.'],
    ['Xuất bổ sung khuyến mãi', 'Kiểm tra thông tin khuyến mãi trong tháng, thao tác xuất bổ sung tặng sản phẩm theo khuyến mãi.'],
    ['Kiểm kê', 'Thao tác kiểm kê trên App POS.'],
    ['In giá / chạy LED', 'Thao tác in giá, chạy LED.'],
    ['POSM và POPUP', 'Thao tác in POSM và POPUP trên app MWG.'],
    ['Nhập trả hàng', 'Kiểm tra sản phẩm đủ điều kiện đổi trả, thao tác trên ERP.'],
    ['Xử lý sự cố vận chuyển', 'Quy trình nhận hàng gặp sự cố và cách xử lý.']] },
  { id: 'tn', t: 'Nghiệp vụ thu ngân – dán máy', i: [
    ['Kết ca, kiểm quỹ cuối ngày', 'Sử dụng đúng tool, thao tác đúng quy trình, kiểm đếm đúng số tiền.'],
    ['Nhận/nộp tiền ngân hàng và nội bộ', 'Tạo yêu cầu đúng theo quy trình.'],
    ['Kiểm tra và xử lý báo lỗi', 'Cuối ca kiểm tra giao dịch lỗi hệ thống, liên hệ sửa giao dịch lỗi, hóa đơn.']] },
  { id: 'bh', t: 'Nghiệp vụ bán hàng', i: [
    ['Thu hộ', 'Nhận biết mã số từng ngân hàng, kiểm tra thu đúng mã số hóa đơn, số tiền. Kiểm lại giao dịch với khách.'],
    ['Làm SIM và bán thẻ cào', 'In list SIM, tư vấn gói cước, thao tác làm SIM đúng quy định nhà mạng.'],
    ['Kiến thức nhóm hàng ICT', 'Nhận biết RAM, ROM, chip, công nghệ, điểm mạnh, điểm hạn chế của từng model để tư vấn.'],
    ['Kiến thức nhóm hàng CE', 'Điểm mạnh bán hàng, quy trình tư vấn, trưng bày.'],
    ['Kiến thức nhóm hàng Gia dụng', 'Tư vấn tính năng, ưu điểm, so sánh sản phẩm, giới thiệu đúng nhóm khách hàng.'],
    ['Kiến thức nhóm hàng Phụ kiện', 'Kiến thức nhóm hàng, tính năng, so sánh tính năng sản phẩm.'],
    ['Kỹ năng tư vấn', 'Giới thiệu sản phẩm chủ lực của nhóm hàng, giá…; linh hoạt, đáp ứng nhu cầu khách hàng.'],
    ['Kỹ năng chốt sale', 'Giới thiệu sản phẩm thuyết phục, đảm bảo tuân thủ quy trình công ty.'],
    ['Kỹ năng nắm size sản phẩm', 'Hiểu nhu cầu khách, xử lý chuyển đổi trả chậm…'],
    ['Kỹ năng bán kèm', 'Khơi gợi nhu cầu, mua thêm sản phẩm phụ trên sản phẩm chính.']] },
  { id: 'td', t: 'Thái độ – máu lửa', i: [
    ['Hỗ trợ đồng đội, hỗ trợ khách hàng', 'Chủ động giúp đồng đội và khách, tinh thần học hỏi cao.'],
    ['Xử lý công việc được giao', 'Luôn sẵn sàng thực hiện nhiệm vụ khi Quản lý yêu cầu.']] }];
const defDS = () => ({ g: DEF.map(g => ({ id: g.id, t: g.t, i: g.i.map((x, k) => ({ id: g.id + (k + 1), ten: x[0], mt: x[1] })) })) });

/* ---------------- CSS riêng (chỉ nạp 1 lần) ---------------- */
const CSS = `
.tt-who{display:flex;align-items:center;gap:10px;margin:0 2px 10px;font-size:13.5px;color:var(--mut)}.tt-who b{color:var(--ink)}
.tt-who button{margin-left:auto;border:0;background:none;color:var(--g2);font-weight:700;padding:6px 0}
.tt-intro{color:var(--mut);font-size:13px;margin:-2px 2px 12px}
details.tt-ch{background:#fff;border-radius:var(--r);box-shadow:var(--sh);margin-bottom:12px;overflow:hidden}
details.tt-ch>summary{list-style:none;display:flex;gap:12px;align-items:center;padding:14px;cursor:pointer;min-height:64px}
details.tt-ch>summary::-webkit-details-marker{display:none}
.tt-no{flex:none;width:40px;height:40px;border-radius:12px;background:var(--g);color:#fff;display:grid;place-items:center;font-weight:800;font-size:18px}
.tt-ch summary b{display:block;font-size:16px;line-height:1.25}.tt-ch summary small{color:var(--mut);font-size:12.5px}
.tt-ch summary::after{content:"";margin-left:auto;flex:none;width:9px;height:9px;border-right:2.5px solid var(--mut);border-bottom:2.5px solid var(--mut);transform:rotate(45deg);transition:transform .2s}
.tt-ch[open] summary::after{transform:rotate(-135deg)}
.tt-in{padding:0 14px 14px}
.tt-blk{border-top:1px dashed var(--line);padding-top:12px;margin-top:12px}.tt-blk:first-child{border:0;margin:0;padding:0}
.tt-blk h3{font-size:15.5px;margin:0 0 6px;color:var(--navy)}.tt-blk p{margin:0 0 8px;font-size:14.5px}.tt-blk p.tt-b{font-weight:600;margin-top:10px}
.tt-blk ul{margin:4px 0 0;padding-left:18px}.tt-blk li{margin:3px 0;font-size:14.5px}
.tt-tag{font-style:normal;font-size:11px;font-weight:700;padding:2px 8px;border-radius:99px;background:var(--g3);color:var(--g2);margin-left:4px;vertical-align:2px;white-space:nowrap}
.tt-2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tt-st{border-radius:12px;padding:10px;font-weight:700;font-size:14px}.tt-st .s{color:#f5a400;font-size:17px;letter-spacing:1px}.tt-st .s i{color:#c9d1de;font-style:normal}
.tt-st.g{background:var(--okbg);color:var(--ok)}.tt-st.r{background:var(--lowbg);color:var(--low)}
.tt-note{background:#f3f6fa;border-left:4px solid var(--y);border-radius:10px;padding:10px 12px;margin-top:8px;font-size:14px}
.tt-rows{border:1px solid var(--line);border-radius:12px;overflow:hidden;margin-top:6px}
.tt-rows>div{display:grid;grid-template-columns:38% 1fr;border-top:1px solid var(--line)}.tt-rows>div:first-child{border:0}
.tt-rows>div>span{padding:9px 10px;font-size:14px}.tt-rows>div>span:first-child{background:#f3f6fa;font-weight:700;color:var(--navy)}
.tt-rows.tt-3>div{grid-template-columns:34% 1fr 1fr}.tt-rows.tt-3 .hd span{background:var(--navy)!important;color:#fff!important;font-weight:700;font-size:13px}
.tt-rows.tt-r>div{grid-template-columns:1fr auto}.tt-rows.tt-r>div>span:first-child{background:none;font-weight:500;color:var(--ink)}.tt-rows.tt-r>div>span:last-child{font-weight:800;text-align:right}
.tt-pill{font-style:normal;background:#0ea5e9;color:#fff;border-radius:6px;padding:0 6px;font-weight:700}
.tt-eq{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.tt-eq span{padding:7px 10px;border-radius:10px;font-weight:700;font-size:14px;background:#f3f6fa}
.tt-eq .res{background:var(--navy);color:#fff}.tt-eq .p{background:var(--okbg);color:var(--ok)}.tt-eq .m{background:var(--lowbg);color:var(--low)}.tt-eq .n{background:var(--y);color:#3b2d00}.tt-eq em{font-style:normal;font-weight:800;color:var(--mut)}
.tt-frac{background:var(--navy);color:#fff;border-radius:12px;padding:12px;margin-top:8px;text-align:center;font-weight:700;font-size:14px}
.tt-frac .lb{color:var(--y);margin-bottom:6px}.tt-frac .tu{border-bottom:2px solid #fff;padding-bottom:6px;margin-bottom:6px}
.tt-case{background:var(--lowbg);border-radius:12px;padding:10px;font-size:14px}.tt-case b{color:var(--low)}
.tt-tl{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;font-size:13px}
.tt-tl b{display:block;color:var(--navy);font-size:14.5px}.tt-tl i{display:block;width:16px;height:16px;border-radius:50%;border:4px solid var(--navy);margin:0 auto 4px}.tt-tl i.c2{border-color:#0ea5e9}.tt-tl i.c3{border-color:var(--y)}
.tt-ls{display:grid;gap:8px}
.tt-it{border:1px solid var(--line);border-radius:12px;padding:10px}.tt-it b{display:block;font-size:14.5px}.tt-it div{font-size:14px}
.tt-it .lv{display:inline-block;font-style:normal;margin:5px 4px 0 0;padding:2px 8px;border-radius:6px;font-size:12.5px;font-weight:700}
.lv.l1{background:#fff3c4;color:#6b4e00}.lv.l3{background:#ffe0c2;color:#8a3b00}.lv.l4{background:#ffd0cc;color:#9b1c14}.lv.l5{background:#c8322e;color:#fff}
.tt-grp{font-weight:800;font-size:13px;padding:6px 10px;border-radius:8px;margin:4px 0 8px}.tt-grp.n1{background:var(--lowbg);color:var(--low)}.tt-grp.n2{background:#eaf0fb;color:var(--navy);margin-top:12px}
.tt-cam{display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:start}
.tt-cam>i{font-style:normal;font-size:12px;font-weight:800;color:#fff;background:var(--navy);border-radius:8px;padding:4px 7px;white-space:nowrap}.tt-cam>i.g{background:var(--g)}
.tt-lvb{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0;text-align:center;font-size:13px}
.tt-lvb div{border-radius:10px;padding:8px 4px;font-weight:700}.tt-lvb .lo{background:var(--lowbg);color:var(--low)}.tt-lvb .mi{background:var(--midbg);color:var(--mid)}.tt-lvb .ok{background:var(--okbg);color:var(--ok)}
.tt-pg{background:linear-gradient(160deg,#0f7a39,#11843f);color:#fff;border-radius:var(--r);padding:14px;margin-bottom:12px}
.tt-pg .t{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.tt-pg .t b{font-size:26px}
.tt-pg .bar2{height:10px;border-radius:99px;background:rgba(255,255,255,.25);overflow:hidden;margin-top:8px}.tt-pg .bar2 i{display:block;height:100%;background:var(--y);transition:width .4s}
.tt-gh{display:flex;align-items:center;justify-content:space-between;margin:16px 2px 8px}.tt-gh b{font-size:16px}.tt-gh span{font-weight:700;color:var(--mut);font-size:13.5px}
.tt-nv{display:flex;gap:10px;align-items:flex-start;padding:12px;border-top:1px solid var(--line)}.tt-nv:first-child{border:0}
.tt-ck{flex:none;width:28px;height:28px;border-radius:8px;border:2px solid #b8c4d2;background:#fff;display:grid;place-items:center;color:#fff;font-weight:800;margin-top:1px;padding:0}
.tt-ck.on{background:var(--ok);border-color:var(--ok)}
.tt-nv .tx{flex:1;min-width:0}.tt-nv .tx b{display:block;font-size:15px}.tt-nv .tx .d{font-size:13.5px;color:var(--mut)}.tt-nv.done .tx b{color:var(--ok)}
.tt-steps{margin-top:6px;background:var(--okbg);border-radius:10px;padding:8px 10px;font-size:13.5px;white-space:pre-wrap}
.tt-steps .h{font-weight:700;color:var(--ok);display:flex;justify-content:space-between;gap:8px;white-space:normal}
.tt-lk{background:none;border:0;color:var(--navy);font-weight:700;font-size:13px;padding:2px 0}
.tt-x{flex:none;background:none;border:0;color:#9aa7b6;font-size:20px;line-height:1;width:32px;height:32px}
.tt-add{width:100%;border:1.5px dashed #b8c4d2;background:transparent;border-radius:12px;padding:11px;color:var(--g2);font-weight:700;margin-top:4px}
.tt-chat{display:grid;gap:10px}
.tt-msg{max-width:88%;padding:10px 12px;border-radius:14px;font-size:14.5px;white-space:pre-wrap;overflow-wrap:anywhere}
.tt-msg.me{justify-self:end;background:var(--g);color:#fff;border-bottom-right-radius:4px}
.tt-msg.ai{background:#fff;box-shadow:var(--sh);border-bottom-left-radius:4px}.tt-msg.ai small{display:block;margin-top:6px;font-size:12px;color:var(--mut);white-space:normal}
.tt-msg.wait{color:var(--mut)}
.tt-sug{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.tt-sug button{border:1px solid var(--line);background:#fff;border-radius:99px;padding:7px 12px;font-size:13.5px}
.tt-ask{position:fixed;left:0;right:0;bottom:calc(var(--tab) + env(safe-area-inset-bottom));z-index:25;max-width:560px;margin:0 auto;padding:8px 10px;background:linear-gradient(rgba(238,242,246,0),var(--bg) 35%)}
.tt-ask form{display:flex;gap:8px;background:#fff;border-radius:16px;box-shadow:0 6px 20px rgba(20,50,95,.16);padding:6px}
.tt-ask input{border:0;background:transparent;padding:10px}.tt-ask input:focus{background:transparent}
.tt-ask button{flex:none;border:0;background:var(--g);color:#fff;border-radius:12px;padding:0 16px;font-weight:700;min-height:44px}
.tt-pad{height:64px}
body:has(.tt-ask) .toast{bottom:calc(var(--tab) + 84px + env(safe-area-inset-bottom))}
.tt-ql{font-style:normal;font-weight:700;font-size:12px;background:var(--y);color:#3b2d00;border-radius:99px;padding:3px 9px;white-space:nowrap}
.tt-who span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tt-who button{flex:none}
.tt-ad{flex:none;display:flex;flex-direction:column;gap:2px}.tt-ad .tt-x{font-size:17px;color:#7d8a99}
.tt-ng{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;width:100%;text-align:left;border:0;border-top:1px solid var(--line);background:none;padding:10px 0;font:inherit}
.tt-ng:first-child{border:0;padding-top:0}.tt-ng b{font-size:15px}.tt-ng small{grid-row:1/3;grid-column:2;color:var(--mut);font-weight:700;text-align:right}
.tt-ngb{height:6px;border-radius:99px;background:#e9eef4;overflow:hidden}.tt-ngb i{display:block;height:100%;background:var(--g)}
.tt-name{padding:16px}.tt-name h2{margin:0 0 4px;font-size:20px}.tt-name .ls{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
.tt-name .ls button{border:1.5px solid var(--line);background:#fff;border-radius:99px;padding:9px 14px;font-weight:600}
.tt-f textarea,.tt-f input{margin-bottom:8px}.tt-err{color:var(--low);font-size:13px;min-height:1.2em}
@media(max-width:380px){.tt-2,.tt-tl{grid-template-columns:1fr}.tt-rows>div,.tt-rows.tt-3>div{grid-template-columns:1fr}}`;
function css() { if (document.getElementById('tt-css')) return; const s = document.createElement('style'); s.id = 'tt-css'; s.textContent = CSS; document.head.appendChild(s); }

/* ---------------- dữ liệu ---------------- */
let DS = null, ME = null, ALL = {};
async function load() {
  const rows = await api.ttAll();
  ALL = {}; for (const r of rows) ALL[r.key] = r.val;
  DS = ALL._ds && Array.isArray(ALL._ds.g) ? ALL._ds : defDS();
  const t = ttTen(); ME = t ? (ALL[keyOf(t)] || { ten: t, ok: {}, buoc: {} }) : null;
  if (ME) { ME.ok = ME.ok || {}; ME.buoc = ME.buoc || {}; }
}
const saveDS = () => api.ttSet('_ds', DS);
const saveME = () => { ME.at = new Date().toISOString(); return api.ttSet(keyOf(ME.ten), ME); };
const learners = () => Object.entries(ALL).filter(([k, v]) => k.startsWith('nv|') && v?.ten).map(([, v]) => v.ten);
const find = id => { for (const g of DS.g) { const x = g.i.find(y => y.id === id); if (x) return [g, x]; } return []; };
const stat = () => { let tot = 0, done = 0; for (const g of DS.g) for (const x of g.i) { tot++; if (ME?.ok[x.id]) done++; } return { tot, done }; };

/* ---------------- khung chung ---------------- */
export async function render(v, view) {
  css();
  v.innerHTML = '<div class="loading"><i></i><i></i><i></i></div>';
  try { await load(); } catch (e) { v.innerHTML = `<div class="empty">Không tải được dữ liệu học: ${esc(errMsg(e))}</div>`; return; }
  const AD = ttAdmin();
  if (!ME && !AD) return askName(v, view);
  v.innerHTML = `<div class="tt-who">${ME ? `🎓 <span>Đang học: <b>${esc(ME.ten)}</b></span>` : `<span>${AD ? '🔑 Quản lý · chưa chọn người học' : 'Chưa chọn người học'}</span>`}<button data-doiten>${ME ? 'Đổi người học' : 'Chọn người học'}</button></div><div id="tt-body"></div>
    <div class="tt-pad"></div><div class="tt-ask"><form id="tt-askf"><input id="tt-askq" placeholder="Hỏi nghiệp vụ…" autocomplete="off" enterkeyhint="send"><button>Hỏi</button></form></div>`;
  const b = v.querySelector('#tt-body');
  if (view === 'hoc') hoc(b); else if (view === 'hoi') hoi(b); else kh(b);
  v.querySelector('#tt-askf').onsubmit = e => { e.preventDefault(); const q = v.querySelector('#tt-askq').value.trim(); if (!q) return;
    v.querySelector('#tt-askq').value = ''; v.querySelector('#tt-askq').blur(); if (view === 'hoi') ask(b, q); else { sessionStorage.setItem('tt-q', q); location.hash = 'tthoi'; } };
  v.querySelector('[data-doiten]').onclick = () => { setTen(''); ME = null; askName(v, view); };
}

function askName(v, view) {
  const ls = learners();
  v.innerHTML = `<section class="card tt-name"><h2>Chào bạn mới 👋</h2><p class="mut">Nhập họ tên của bạn để app ghi nhớ tiến độ học riêng cho bạn.</p>
    ${ls.length ? `<div class="mut sm">Bạn đã học trước đây? Bấm tên để học tiếp:</div><div class="ls">${ls.map(t => `<button data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
    <form id="tt-nf"><input id="tt-n" placeholder="Họ và tên" autocomplete="name" maxlength="60"><div class="tt-err" id="tt-ne"></div><button class="btn wide">Bắt đầu học</button></form>
    ${ttAdmin() ? '<button class="btn ghost wide" id="tt-nq" style="margin-top:8px">🔑 Vào phần quản lý (không chọn người học)</button>' : ''}</section>`;
  const nq = v.querySelector('#tt-nq'); if (nq) nq.onclick = () => render(v, view);
  const go = async t => { t = t.replace(/\s+/g, ' ').trim(); if (t.length < 2) { v.querySelector('#tt-ne').textContent = 'Nhập họ tên của bạn'; return; }
    const old = ls.find(x => fold(x) === fold(t)); setTen(old || t);
    if (!old) try { await api.ttSet(keyOf(t), { ten: t, ok: {}, buoc: {}, tu: vnDate(), at: new Date().toISOString() }); } catch (e) { toast(errMsg(e), 'err'); }
    render(v, view); };
  v.querySelector('#tt-nf').onsubmit = e => { e.preventDefault(); go(v.querySelector('#tt-n').value); };
  v.querySelectorAll('[data-t]').forEach(b => b.onclick = () => go(b.dataset.t));
}

/* ---------------- tab 1: Trải nghiệm KH ---------------- */
function kh(v) {
  v.innerHTML = `<p class="tt-intro">Tóm tắt từ tài liệu Khối Trải nghiệm Khách hàng (pid 574) và thông báo Thay đổi Đo lường phục vụ. Bấm từng mục để mở.</p>` +
    CH.map((c, i) => `<details class="tt-ch"${i === 0 ? ' open' : ''}><summary><span class="tt-no">${i + 1}</span><span><b>${c.t}</b><small>${c.s}</small></span></summary><div class="tt-in">${c.h}</div></details>`).join('');
}

/* ---------------- tab 2: Học nghiệp vụ ---------------- */
function hoc(v) {
  const { tot, done } = stat(), AD = ttAdmin();
  v.innerHTML = (AD ? qlPanel() : '') + (ME ? `<div class="tt-pg"><div class="t"><span>Tiến độ học nghiệp vụ</span><b>${done}/${tot}</b></div><div class="bar2"><i style="width:${tot ? Math.round(done / tot * 100) : 0}%"></i></div></div>
    <p class="tt-intro">Nắm xong nghiệp vụ nào thì tick, rồi ghi lại các bước thao tác — sau này hỏi lại ở thanh “Hỏi nghiệp vụ”.</p>` : `<p class="tt-intro">Danh sách nghiệp vụ dùng chung · bấm ✎ để sửa, × để xoá.</p>`) +
    DS.g.map(g => { const c = ME ? g.i.filter(x => ME.ok[x.id]).length : null;
      return `<div class="tt-gh"><b>${esc(g.t)}</b><span>${c == null ? g.i.length + ' nghiệp vụ' : c + '/' + g.i.length}</span></div><section class="card">` +
        (g.i.map(x => { const ok = ME?.ok[x.id], bc = ME?.buoc[x.id];
          return `<div class="tt-nv${ok ? ' done' : ''}">${ME ? `<button class="tt-ck${ok ? ' on' : ''}" data-ck="${esc(x.id)}" aria-label="Đã nắm ${esc(x.ten)}">${ok ? '✓' : ''}</button>` : ''}
          <div class="tx"><b>${esc(x.ten)}</b>${x.mt ? `<div class="d">${esc(x.mt)}</div>` : ''}${ok ? `<div class="tt-steps"><div class="h"><span>Đã nắm ${esc(dmy(ok))} · Các bước thao tác</span><button class="tt-lk" data-ed="${esc(x.id)}">Sửa</button></div>${bc ? esc(bc) : '<span class="mut">Chưa ghi các bước</span>'}</div>` : ''}</div>
          ${AD ? `<span class="tt-ad"><button class="tt-x" data-sua="${esc(x.id)}" aria-label="Sửa nghiệp vụ">✎</button><button class="tt-x" data-del="${esc(x.id)}" aria-label="Xoá nghiệp vụ">×</button></span>` : ''}</div>`; }).join('') || '<div class="empty">Chưa có nghiệp vụ</div>') +
        `</section><button class="tt-add" data-add="${esc(g.id)}">+ Thêm nghiệp vụ</button>`; }).join('');
  v.onclick = async e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ck) { const [, x] = find(b.dataset.ck); if (!x) return;
      if (ME.ok[x.id]) { if (!await confirmBox(`Bỏ tick “${esc(x.ten)}”? Các bước đã ghi vẫn giữ.`, 'Bỏ tick')) return; delete ME.ok[x.id]; await luu(saveME); hoc(v); }
      else buoc(v, x); }
    else if (b.dataset.ed) { const [, x] = find(b.dataset.ed); if (x) buoc(v, x); }
    else if (b.dataset.add) them(v, b.dataset.add);
    else if (b.dataset.sua && ttAdmin()) { const [, x] = find(b.dataset.sua); if (x) sua(v, x); }
    else if (b.dataset.lx) xemNg(v, b.dataset.lx);
    else if (b.dataset.del && ttAdmin()) { const [g, x] = find(b.dataset.del); if (!x) return;
      if (!await confirmBox(`Xoá nghiệp vụ “${esc(x.ten)}” khỏi danh sách học của cả siêu thị?`, 'Xoá nghiệp vụ')) return;
      g.i = g.i.filter(y => y !== x); await luu(saveDS); hoc(v); } };
}
/* ---------------- 🔑 quản lý (mật khẩu QL) ---------------- */
const tienDo = n => { let d = 0, t = 0; for (const g of DS.g) for (const x of g.i) { t++; if (n.ok?.[x.id]) d++; } return [d, t]; };
const ngList = () => Object.entries(ALL).filter(([k, x]) => k.startsWith('nv|') && x?.ten).map(([k, x]) => ({ k, ...x })).sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
function qlPanel() {
  const L = ngList();
  return `<section class="card tt-qlp"><div class="band g"><span>🔑 Quyền quản lý · Người học ${L.length}</span></div><div class="cb">${L.length ? L.map(n => { const [d, t] = tienDo(n);
    return `<button class="tt-ng" data-lx="${esc(n.k)}"><b>${esc(n.ten)}</b><span class="tt-ngb"><i style="width:${t ? Math.round(d / t * 100) : 0}%"></i></span><small>${d}/${t}${n.at ? ' · ' + esc(dmy(String(n.at).slice(0, 10))) : ''}</small></button>`; }).join('')
    : '<p class="mut sm" style="margin:0">Chưa có ai học.</p>'}<p class="mut sm" style="margin:8px 0 0">Bấm tên để xem chi tiết, đổi tên, xoá hoặc vào học thay.</p></div></section>`;
}
function xemNg(v, k) {
  const n = ALL[k]; if (!n) return; const [d, t] = tienDo(n);
  const rows = DS.g.map(g => { const a = g.i.filter(x => n.ok?.[x.id]); return a.length ? `<div class="tt-gh" style="margin:10px 0 6px"><b>${esc(g.t)}</b><span>${a.length}/${g.i.length}</span></div>` +
    a.map(x => `<div class="tt-steps"><div class="h"><span>✓ ${esc(x.ten)} · ${esc(dmy(n.ok[x.id]))}</span></div>${n.buoc?.[x.id] ? esc(n.buoc[x.id]) : '<span class="mut">Chưa ghi các bước</span>'}</div>`).join('') : ''; }).join('');
  const s = sheet(`<p class="mut" style="margin:0 0 6px">Đã nắm <b>${d}/${t}</b> nghiệp vụ${n.tu ? ' · bắt đầu ' + esc(dmy(n.tu)) : ''}</p>${rows || '<p class="mut">Chưa tick nghiệp vụ nào.</p>'}
    <div class="tt-f" style="margin-top:14px"><label class="mut sm">Đổi tên</label><input id="tt-rn" value="${esc(n.ten)}" maxlength="60"></div>
    <div class="row2"><button class="btn ghost" data-a="ten">💾 Lưu tên</button><button class="btn" data-a="vao">🎓 Vào học thay</button></div>
    <button class="btn ghost wide danger" data-a="xoa" style="margin-top:8px">🗑 Xoá người học này</button>`, { title: '👤 ' + esc(n.ten) });
  s.el.onclick = async e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    try {
      if (a === 'vao') { setTen(n.ten); s.close(); (await import('../app.js')).go('tthoc'); return; }
      if (a === 'ten') { const t2 = s.el.querySelector('#tt-rn').value.replace(/\s+/g, ' ').trim(); if (t2.length < 2) return toast('Nhập tên', 'err');
        const k2 = keyOf(t2); if (k2 !== k && ALL[k2]) return toast('Đã có người học tên này', 'err');
        await api.ttSet(k2, { ...n, ten: t2 }); if (k2 !== k) await api.ttDel(k);
        if (fold(ttTen()) === fold(n.ten)) setTen(t2); toast('Đã đổi tên', 'ok'); }
      if (a === 'xoa') { if (!await confirmBox(`Xoá <b>${esc(n.ten)}</b> và toàn bộ tiến độ, các bước đã ghi? Không khôi phục được.`, 'Xoá')) return;
        await api.ttDel(k); if (fold(ttTen()) === fold(n.ten)) setTen(''); toast('Đã xoá người học', 'ok'); }
      s.close(); await load(); hoc(v);
    } catch (err) { toast(errMsg(err), 'err'); } };
}
function sua(v, x) {
  const s = sheet(`<div class="tt-f"><input id="tt-t" value="${esc(x.ten)}" maxlength="120" placeholder="Tên nghiệp vụ"><textarea id="tt-m" rows="3" placeholder="Mô tả ngắn">${esc(x.mt || '')}</textarea><div class="tt-err" id="tt-te"></div>
    <div class="row2"><button class="btn ghost" data-v="0">Huỷ</button><button class="btn" data-v="1">💾 Lưu</button></div></div>`, { title: '✎ Sửa nghiệp vụ' });
  s.el.onclick = async e => { const b = e.target.closest('[data-v]'); if (!b) return; if (b.dataset.v === '0') return s.close();
    const t = s.el.querySelector('#tt-t').value.trim(); if (!t) { s.el.querySelector('#tt-te').textContent = 'Nhập tên nghiệp vụ'; return; }
    const old = { ...x }; x.ten = t; x.mt = s.el.querySelector('#tt-m').value.trim(); b.disabled = true;
    try { await saveDS(); toast('Đã sửa', 'ok'); s.close(); hoc(v); } catch (err) { Object.assign(x, old); b.disabled = false; toast(errMsg(err), 'err'); } };
}
async function luu(fn) { try { await fn(); } catch (e) { toast('Chưa lưu được: ' + errMsg(e), 'err'); } }
function buoc(v, x) {
  const s = sheet(`<div class="tt-f"><p class="mut sm" style="margin:0 0 8px">“${esc(x.ten)}” — ghi từng bước bạn đã làm được, mỗi bước 1 dòng.</p>
    <textarea id="tt-b" rows="8" placeholder="1. Mở app…&#10;2. Chọn…&#10;3. Kiểm tra…">${esc(ME.buoc[x.id] || '')}</textarea><div class="tt-err" id="tt-be"></div>
    <div class="row2"><button class="btn ghost" data-v="0">Để sau</button><button class="btn" data-v="1">Lưu · Đã nắm</button></div></div>`, { title: '📝 Ghi các bước thao tác' });
  setTimeout(() => s.el.querySelector('#tt-b')?.focus(), 250);
  s.el.onclick = async e => { const b = e.target.closest('[data-v]'); if (!b) return; if (b.dataset.v === '0') return s.close();
    const t = s.el.querySelector('#tt-b').value.trim(); if (!t) { s.el.querySelector('#tt-be').textContent = 'Ghi ít nhất 1 bước để đánh dấu đã nắm.'; return; }
    b.disabled = true; ME.buoc[x.id] = t; if (!ME.ok[x.id]) ME.ok[x.id] = vnDate();
    try { await saveME(); toast('Đã lưu · đã nắm', 'ok'); s.close(); hoc(v); } catch (err) { b.disabled = false; toast(errMsg(err), 'err'); } };
}
function them(v, gid) {
  const g = DS.g.find(y => y.id === gid); if (!g) return;
  const s = sheet(`<div class="tt-f"><p class="mut sm" style="margin:0 0 8px">Vào nhóm “${esc(g.t)}” · cả siêu thị cùng thấy.</p>
    <input id="tt-t" placeholder="Tên nghiệp vụ" maxlength="120"><textarea id="tt-m" rows="3" placeholder="Mô tả ngắn (không bắt buộc)"></textarea><div class="tt-err" id="tt-te"></div>
    <div class="row2"><button class="btn ghost" data-v="0">Huỷ</button><button class="btn" data-v="1">Thêm</button></div></div>`, { title: '➕ Thêm nghiệp vụ' });
  setTimeout(() => s.el.querySelector('#tt-t')?.focus(), 250);
  s.el.onclick = async e => { const b = e.target.closest('[data-v]'); if (!b) return; if (b.dataset.v === '0') return s.close();
    const t = s.el.querySelector('#tt-t').value.trim(); if (!t) { s.el.querySelector('#tt-te').textContent = 'Nhập tên nghiệp vụ'; return; }
    b.disabled = true; g.i.push({ id: gid + '-' + Date.now().toString(36), ten: t, mt: s.el.querySelector('#tt-m').value.trim() });
    try { await saveDS(); toast('Đã thêm', 'ok'); s.close(); hoc(v); } catch (err) { g.i.pop(); b.disabled = false; toast(errMsg(err), 'err'); } };
}

/* ---------------- tab 3: Hỏi nghiệp vụ ---------------- */
const CK = () => 'tt-chat|' + fold(ME?.ten || '');
const chatGet = () => { try { return JSON.parse(sessionStorage.getItem(CK())) || []; } catch (e) { return []; } };
const chatSet = a => { try { sessionStorage.setItem(CK(), JSON.stringify(a.slice(-30))); } catch (e) { } };
function hoi(v) {
  v.innerHTML = `<p class="tt-intro">Hỏi bất cứ điều gì đã học: chính sách trải nghiệm khách hàng, đổi trả, hoặc các bước nghiệp vụ bạn đã ghi. AI chỉ trả lời theo tài liệu trong app.</p>
    <div class="tt-sug" id="tt-sug"><button>Hư gì đổi nấy tháng 2 phí bao nhiêu?</button><button>Điểm trễ hẹn tính sao?</button><button>Không xuất hóa đơn bị xử lý gì?</button><button>Tích điểm Quà tặng VIP thế nào?</button></div>
    <div class="tt-chat" id="tt-chat"></div>`;
  const draw = () => { const a = chatGet();
    v.querySelector('#tt-chat').innerHTML = `<div class="tt-msg ai">Chào ${esc(ME?.ten || 'bạn')} 👋 Bạn cần ôn lại nghiệp vụ nào?</div>` + a.map(m => m.me
      ? `<div class="tt-msg me">${esc(m.t)}</div>` : `<div class="tt-msg ai${m.w ? ' wait' : ''}">${esc(m.t)}${m.n ? `<small>Nguồn: ${esc(m.n)}</small>` : ''}</div>`).join(''); };
  v._draw = draw; draw();
  v.querySelector('#tt-sug').onclick = e => { if (e.target.tagName === 'BUTTON') ask(v, e.target.textContent); };
  const q = sessionStorage.getItem('tt-q'); if (q) { sessionStorage.removeItem('tt-q'); ask(v, q); }
  setTimeout(() => window.scrollTo({ top: document.body.scrollHeight }), 50);
}
let BUSY = false;
async function ask(v, q) {
  if (BUSY) return toast('Đang trả lời câu trước…'); BUSY = true;
  const a = chatGet(); a.push({ me: 1, t: q }); a.push({ w: 1, t: 'Đang tìm trong tài liệu…' }); chatSet(a); v._draw?.();
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  let tra;
  try { const r = await api.ttHoi(q, docText()); tra = { t: r.tra_loi || 'Tài liệu chưa có nội dung này, bạn hỏi Quản lý nhé.', n: (r.nguon || []).join(' · ') }; }
  catch (e) { const k = timKw(q); tra = k.length ? { t: '(AI đang bận — kết quả tìm theo từ khoá)\n\n' + k.map(c => '• ' + c.txt).join('\n\n'), n: [...new Set(k.map(c => c.src))].join(' · ') }
    : { t: 'Chưa trả lời được (' + errMsg(e) + '). Bạn thử lại sau hoặc hỏi Quản lý nhé.' }; }
  const b = chatGet(); b.pop(); b.push(tra); chatSet(b); BUSY = false; v._draw?.();
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

/* tài liệu gửi kèm câu hỏi: toàn bộ chính sách + danh sách nghiệp vụ + các bước BẠN đã ghi */
const txt = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const a = []; while (w.nextNode()) { const t = w.currentNode.nodeValue.trim(); if (t) a.push(t); } return a.join(' ').replace(/\s+([,.;:)])/g, '$1'); };
const PARTS = '.tt-it,.tt-rows>div,li,.tt-note,.tt-case,.tt-frac,.tt-eq,.tt-lvb,.tt-blk>p,.tt-2,.tt-tl';
function chunks() {
  const out = [];
  CH.forEach((c, i) => { const d = document.createElement('div'); d.innerHTML = c.h;
    d.querySelectorAll('.tt-blk').forEach(bk => { const h = bk.querySelector('h3'); const src = (i + 1) + '. ' + c.t + (h ? ' › ' + txt(h) : '');
      bk.querySelectorAll(PARTS).forEach(p => { if (p.parentElement.closest('.tt-it,.tt-rows>div,li,.tt-note,.tt-case,.tt-2')) return; out.push({ src, txt: txt(p) }); }); }); });
  DS.g.forEach(g => g.i.forEach(x => out.push({ src: 'Học nghiệp vụ › ' + g.t, txt: x.ten + (x.mt ? ': ' + x.mt : '') + (ME?.buoc[x.id] ? '\nCác bước ' + ME.ten + ' đã ghi:\n' + ME.buoc[x.id] : '') })));
  return out;
}
function docText() {
  const m = new Map(); for (const c of chunks()) { if (!m.has(c.src)) m.set(c.src, []); m.get(c.src).push('- ' + c.txt); }
  return [...m].map(([s, a]) => '## ' + s + '\n' + a.join('\n')).join('\n\n').slice(0, 60000);
}
const STOP = new Set('la gi nao the sao lam bi khi co va cua cho voi thi duoc nhu nay do ai bao nhieu hoi minh ban em anh chi a nhe vay'.split(' '));
const words = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
function timKw(q) {
  const w = words(q).filter(x => !STOP.has(x)); if (!w.length) return [];
  const bi = []; for (let i = 0; i + 1 < w.length; i++) bi.push(w[i] + ' ' + w[i + 1]);
  const sc = chunks().map(c => { const f = ' ' + words(c.txt).join(' ') + ' '; let s = 0, hb = 0;
    bi.forEach(k => { if (f.includes(' ' + k + ' ')) { s += 4; hb++; } }); w.forEach(k => { if (f.includes(' ' + k + ' ')) s += k.length >= 4 ? 1.5 : 1; });
    return { ...c, s, hb }; }).filter(c => bi.length ? c.hb > 0 : c.s > 0).sort((a, b) => b.s - a.s);
  const seen = new Set(); return sc.filter(c => !seen.has(c.txt) && seen.add(c.txt)).slice(0, 3);
}

/* 💬 28/12 (Kha): nhân viên mới đã lên NV chính (vd Uyên) – chỉ hiện ô Hỏi nghiệp vụ trong Ca của tôi,
   trả lời theo tài liệu + các bước bạn ấy đã ghi lúc học trên tài khoản Thực tập (khớp theo tên) */
export async function hoiCard(host, me) {
  css(); host.innerHTML = '';
  try { await load(); } catch (e) { ALL = {}; DS = defDS(); }   // không đọc được dữ liệu học vẫn hỏi theo tài liệu chính sách
  const f = fold(me.ten || ''), ngan = fold(me.ngan || ''), last = fold(String(me.ten || '').trim().split(/\s+/).pop());
  const hit = Object.entries(ALL).filter(([k, v]) => k.startsWith('nv|') && v?.ten).map(([, v]) => v)
    .find(v => fold(v.ten) === f) || Object.values(ALL).find(v => v?.ten && (fold(v.ten) === ngan || fold(String(v.ten).trim().split(/\s+/).pop()) === last));
  ME = hit ? { ...hit, ok: hit.ok || {}, buoc: hit.buoc || {} } : { ten: me.ten, ok: {}, buoc: {} };
  const soBuoc = Object.keys(ME.buoc || {}).length;
  host.innerHTML = `<section class="card hn-card"><div class="hn-h"><b>💬 Hỏi nghiệp vụ</b><small>${soBuoc ? `theo ${soBuoc} nghiệp vụ bạn đã ghi lúc học` : 'theo tài liệu chính sách'}</small></div>
    <div class="tt-chat hn-chat" id="hn-chat"></div>
    <form class="hn-f" id="hn-f"><input id="hn-q" placeholder="Hỏi nghiệp vụ…" autocomplete="off" enterkeyhint="send"><button class="btn">Hỏi</button></form></section>`;
  const box = host.querySelector('#hn-chat');
  const draw = () => { const a = chatGet().slice(-4);
    box.innerHTML = a.map(m => m.me ? `<div class="tt-msg me">${esc(m.t)}</div>` : `<div class="tt-msg ai${m.w ? ' wait' : ''}">${esc(m.t)}${m.n ? `<small>Nguồn: ${esc(m.n)}</small>` : ''}</div>`).join('');
    box.hidden = !a.length; };
  draw();
  host.querySelector('#hn-f').onsubmit = async e => { e.preventDefault(); const i = host.querySelector('#hn-q'), q = i.value.trim(); if (!q || BUSY) return;
    i.value = ''; i.blur(); BUSY = true;
    const a = chatGet(); a.push({ me: 1, t: q }); a.push({ w: 1, t: 'Đang tìm trong tài liệu…' }); chatSet(a); draw();
    let tra;
    try { const r = await api.ttHoi(q, docText()); tra = { t: r.tra_loi || 'Tài liệu chưa có nội dung này, bạn hỏi Quản lý nhé.', n: (r.nguon || []).join(' · ') }; }
    catch (er) { const k = timKw(q); tra = k.length ? { t: '(AI đang bận — kết quả tìm theo từ khoá)\n\n' + k.map(c => '• ' + c.txt).join('\n\n'), n: [...new Set(k.map(c => c.src))].join(' · ') } : { t: 'Chưa trả lời được (' + errMsg(er) + '). Bạn thử lại sau hoặc hỏi Quản lý nhé.' }; }
    const b = chatGet(); b.pop(); b.push(tra); chatSet(b); BUSY = false; draw(); };
  if (!document.getElementById('hn-css')) { const s = document.createElement('style'); s.id = 'hn-css';
    s.textContent = '.hn-card{padding:12px 14px}.hn-h{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px}.hn-h small{color:var(--mut,#6b7585);font-size:12px}.hn-chat{max-height:none;margin:0 0 8px}.hn-f{display:flex;gap:6px}.hn-f input{flex:1;min-width:0;border:1.5px solid #c9d6e6;border-radius:12px;padding:10px 12px;font:inherit;font-size:15px}.hn-f .btn{padding:0 16px}';
    document.head.appendChild(s); }
}
