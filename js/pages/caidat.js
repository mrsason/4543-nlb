/* ⚙️ Cài đặt (QL): đồng bộ kho số, lưu ảnh vào Google Drive, khoá AI, khoá đăng bài fanpage */
import { api } from '../api.js';
import { S, loadAll } from '../state.js';
import { esc, card, toast, errMsg, when, confirmBox } from '../ui.js';
import { SUPABASE_ANON } from '../config.js';

/* Mã sheet / thư mục Drive lưu trong Cài đặt máy chủ (settings.GS_IDS), không để trong mã nguồn */
const ids = () => S.settings.GS_IDS || {};

export async function render(v) { await render0(v); ctyCard(v); }
async function render0(v) {
  const last = S.settings.LAST_SYNC, drive = S.settings.DRIVE_URL || '', tick = S.settings.LAST_TICK;
  const ps = await api.privateStatus().catch(() => ({}));
  const gn = S.settings.GS_NOI, cho = (S.settings.GS_CHO || []).length;
  v.innerHTML = card('0 · Nối Google Sheet Dữ Liệu 4543', `
    <p>Số anh lưu trong app (lũy kế, realtime, cuối ngày) tự ghi sang <b>Dữ Liệu 4543</b> (tab Data) và <b>Kho số 4543</b>. Số nhập ở web Dữ Liệu 4543 / bot Telegram tự sang app 10 phút / lần.</p>
    <div class="kps k2"><div class="kp ${gn ? 'ok' : 'low'}"><div class="l">Trạng thái</div><div class="v sm">${gn ? 'Đã nối ' + when(gn) : 'Chưa nối'}</div></div>
      <div class="kp ${cho ? 'mid' : 'ok'}"><div class="l">Chờ ghi lại</div><div class="v sm">${cho ? cho + ' bản số · tự thử 5 phút / lần' : 'Không có'}</div></div></div>
    <p class="mut sm">Nối bằng hàm <b>ketNoiApp4543</b> trong Apps Script Dữ Liệu 4543. Đổi Apps Script khác thì bấm Nối lại rồi chạy lại hàm đó.</p>
    ${gn ? '<button class="btn wide ghost danger" id="gsr">🔌 Nối lại Google Sheet</button>' : ''}`, 'b')
  + card('1 · Apps Script App 4543: lưu ảnh NV nộp vào Drive', `
    <p>Apps Script riêng nhận ảnh NV nộp việc và lưu vào đúng thư mục Drive của anh (đồng bộ số đã có ở mục 0).</p>
    <div class="kps k2"><div class="kp ${last ? 'ok' : 'low'}"><div class="l">Đồng bộ gần nhất</div><div class="v sm">${last ? when(last) : 'Chưa có'}</div></div>
      <div class="kp ${drive ? 'ok' : 'low'}"><div class="l">Lưu ảnh vào Drive</div><div class="v sm">${drive ? 'Đã nối' : 'Chưa nối'}</div></div></div>
    <details class="kt"><summary>Hướng dẫn cài lại · ít dùng</summary><ol class="steps"><li>Mở <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">script.google.com → Dự án mới</a>, đặt tên <b>App 4543</b>.</li>
    <li>Xoá mã mẫu, dán mã (bấm <b>Chép mã</b>), 💾 Lưu.</li>
    <li>Chọn hàm <b>caiDat</b> → ▶ Chạy → cho phép quyền (Sheet + Drive).</li>
    <li><b>Triển khai → Tùy chọn triển khai mới → Ứng dụng web</b>: Thực thi với tư cách <b>Tôi</b>, Người có quyền truy cập <b>Bất kỳ ai</b> → Triển khai → chép <b>URL ứng dụng web</b> dán vào ô dưới.</li></ol>
    <button class="btn wide" id="gs">📋 Chép mã Apps Script</button><pre class="code" id="code" hidden></pre>
    <label class="fl">URL ứng dụng web (…/exec)</label><input id="du" value="${esc(drive)}" placeholder="https://script.google.com/macros/s/…/exec">
    <button class="btn wide ghost" id="ds">Lưu URL</button>
    <p class="mut sm">Ảnh lưu: share bài / vệ sinh → <b>Pic_DiemDanh4543 / tháng / ngày / Share bài | Vệ sinh</b> · Tờ rơi, roadshow → <b>Ảnh Tờ rơi & Roadshow 4543 / tháng / …</b> · Quảng cáo có phí → <b>Quảng cáo có phí 4543 / Mã - Tên NV / tháng / ngày</b> · Việc khác → <b>Ảnh công việc 4543 / Mã - Tên NV / Tên việc</b>. Chưa nối thì ảnh tạm lưu trên Supabase.</p></details>`, 'g')
  + card('2 · AI kiểm ảnh (Gemini)', `<p>AI xem ảnh các việc cố định có đúng việc không. Ảnh sai → báo anh và người nộp, anh bấm <b>✅ Ảnh đúng</b> hoặc <b>↩️ Bắt nộp lại</b>.</p>
    <div class="kp ${ps.GEMINI_KEY ? 'ok' : 'low'}"><div class="l">Khoá Gemini</div><div class="v sm">${ps.GEMINI_KEY ? 'Đã có' : 'Chưa có'}${tick ? ' · Máy chủ chạy ' + when(tick) : ''}</div></div>
    <details class="kt"><summary>Đổi khoá</summary><label class="fl">Dán khoá Gemini (lấy ở aistudio.google.com → Get API key, hoặc khoá đang dùng cho web Dữ Liệu 4543)</label>
    <input id="gk" type="password" placeholder="AIza…" autocomplete="off"><button class="btn wide ghost" id="gss">Lưu khoá</button>
    <p class="mut sm">Khoá lưu trên máy chủ, web không đọc lại được.</p></details>`, 'p')
  + card('3 · Đăng bài fanpage (trang nguồn → fanpage shop)', `<p>Máy chủ app tự lấy bài 2 trang nguồn lúc 9:00 và 15:00 (Apify), AI viết lại rồi đăng lên fanpage shop bằng token trang — không cần mở máy tính, không qua GitHub / Telegram.</p>
    <div class="kps k3">${[['APIFY_TOKEN', 'Apify 1'], ['APIFY_TOKEN_2', 'Apify 2 (dự phòng)'], ['FB_PAGE_TOKEN', 'Token trang FB']].map(([k, l]) => `<div class="kp ${ps[k] ? 'ok' : 'low'}"><div class="l">${l}</div><div class="v sm">${ps[k] ? 'Đã có' : 'Chưa có'}</div></div>`).join('')}</div>
    <details class="kt"><summary>Đổi khoá</summary>${[['APIFY_TOKEN', 'Khoá Apify tài khoản 1 (console.apify.com → Settings → API & Integrations)', 'apify_api_…'], ['APIFY_TOKEN_2', 'Khoá Apify tài khoản 2 – dự phòng khi tài khoản 1 hết tiền', 'apify_api_…'],
      ['FB_PAGE_TOKEN', 'Token trang Facebook không hết hạn (token đang dùng cho bot GitHub, xem Hướng dẫn bước 4)', 'EAA…']].map(([k, l, ph]) =>
      `<label class="fl">${l}</label><div class="bs-pinrow"><input data-pk="${k}" type="password" placeholder="${ph}" autocomplete="off"><button class="btn sm" data-pks="${k}">Lưu</button></div>`).join('')}</details>
    <p class="mut sm">Khoá lưu trên máy chủ, web không đọc lại được. Duyệt / sửa bài bị giữ ở 📣 Bài share Facebook.</p>`, 'g')
  + card('ℹ️ Đăng nhập', `<p>NV/PG: chọn tên → lần đầu vào bằng <b>4543</b> rồi đặt mật khẩu riêng 4 số. Quên thì vào Hồ sơ NV đặt lại.</p><p>Quản lý: chọn 🔑 Quản lý → mật khẩu chung của anh. Mật khẩu chung này cũng vào được tài khoản của mọi NV/PG.</p>`, 'b');
  const gsr = v.querySelector('#gsr'); if (gsr) gsr.onclick = async () => { if (!await confirmBox('Xoá mã nối cũ? Sau đó chạy lại ketNoiApp4543 trong Apps Script.', 'Nối lại')) return;
    try { await api.gsNoiLai(); await loadAll(true); toast('Đã xoá mã nối cũ', 'ok'); render(v); } catch (e) { toast(errMsg(e), 'err'); } };
  v.querySelector('#gs').onclick = async () => {
    try { const code = script(api.url, await api.syncSecret()); const pre = v.querySelector('#code'); pre.textContent = code; pre.hidden = false;
      await navigator.clipboard.writeText(code); toast('Đã chép mã, dán vào Apps Script', 'ok'); } catch (e) { toast(errMsg(e), 'err'); }
  };
  v.querySelector('#ds').onclick = async () => { const u = v.querySelector('#du').value.trim();
    if (u && !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(u)) return toast('URL phải dạng https://script.google.com/macros/s/…/exec', 'err');
    try { await api.setSetting('DRIVE_URL', u || null); await loadAll(true); toast('Đã lưu', 'ok'); render(v); } catch (e) { toast(errMsg(e), 'err'); } };
  v.querySelectorAll('[data-pks]').forEach(b => b.onclick = async () => { const k = b.dataset.pks, val = v.querySelector(`[data-pk="${k}"]`).value.trim(); if (!val) return toast('Dán khoá trước', 'err');
    try { await api.setPrivate(k, val); toast('Đã lưu', 'ok'); render(v); } catch (e) { toast(errMsg(e), 'err'); } });
  v.querySelector('#gss').onclick = async () => { const k = v.querySelector('#gk').value.trim(); if (!k) return toast('Dán khoá trước', 'err');
    try { await api.setPrivate('GEMINI_KEY', k); toast('Đã lưu khoá', 'ok'); render(v); } catch (e) { toast(errMsg(e), 'err'); } };
}

function script(url, sec) {
  return `// App 4543 — Apps Script của Kha:
//  (1) đồng bộ kho số + tuyến tờ rơi sang app "Ca của tôi" 5 phút / lần
//  (2) nhận ảnh NV nộp việc, lưu vào đúng thư mục Drive
// Chạy caiDat() 1 lần, rồi Triển khai → Ứng dụng web (Tôi · Bất kỳ ai).
const URL_APP = '${url}';
const MA = '${sec}';               // mã đồng bộ — giữ bí mật
const KHOA = '${SUPABASE_ANON}';   // khoá công khai của app
const KHO = '${ids().kho || ''}';
const TR = '${ids().toroi || ''}';
const DD_ROOT = '${ids().ddRoot || ''}';      // Pic_DiemDanh4543
const TR_ROOT = '${ids().trRoot || ''}';      // Ảnh Tờ rơi & Roadshow 4543
const CV_ROOT = 'Ảnh công việc 4543';   // tạo cạnh Pic_DiemDanh4543
const TZ = 'Asia/Ho_Chi_Minh';

function caiDat() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('dongBo').timeBased().everyMinutes(5).create();
  DriveApp.getFolderById(DD_ROOT); DriveApp.getFolderById(TR_ROOT);   // xin quyền Drive
  dongBo();
}

function dongBo() {
  const rows = SpreadsheetApp.openById(KHO).getSheetByName('Data').getDataRange().getDisplayValues()
    .slice(1).filter(r => r[0] && r[1]).map(r => [r[0], r[1], r[2]]);
  let routes = [];
  try {
    const sh = SpreadsheetApp.openById(TR).getSheets().find(s => s.getName().trim() === 'Bản đồ ma trận tờ rơi');
    if (sh) routes = sh.getDataRange().getDisplayValues().slice(1).map(r => [r[0], r[1], r[2], r[5], r[6], r[3], r[4]]);
  } catch (e) {}
  const res = UrlFetchApp.fetch(URL_APP + '/rest/v1/rpc/sync_kv', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { apikey: KHOA, Authorization: 'Bearer ' + KHOA },
    payload: JSON.stringify({ p_secret: MA, p_rows: rows, p_routes: routes })
  });
  if (res.getResponseCode() >= 300) throw new Error('Đồng bộ lỗi ' + res.getResponseCode() + ': ' + res.getContentText());
  Logger.log(res.getContentText());
}

// ---------- nhận ảnh từ app ----------
function doGet() { return out_({ ok: true, app: 'App 4543' }); }
function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    const sig = Utilities.computeHmacSha256Signature(Utilities.newBlob(b.m).getBytes(), Utilities.newBlob(MA).getBytes())
      .map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('');
    if (sig !== b.h) throw new Error('sai chữ ký');
    const m = JSON.parse(b.m);
    if (m.x * 1000 < Date.now()) throw new Error('vé hết hạn, mở lại việc rồi nộp');
    const bytes = Utilities.base64Decode(b.b);
    if (bytes.length > 8e6) throw new Error('ảnh quá lớn');
    const lock = LockService.getScriptLock(); lock.waitLock(25000);
    let folder; try { folder = folderOf_(m); } finally { lock.releaseLock(); }
    const f = folder.createFile(Utilities.newBlob(bytes, 'image/jpeg', nameOf_(m, +b.i || 0)));
    try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (x) {}
    return out_({ ok: true, id: f.getId(), u: 'https://lh3.googleusercontent.com/d/' + f.getId() });
  } catch (err) { return out_({ ok: false, error: String(err.message || err) }); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sub_(p, name) { const it = p.getFoldersByName(name); return it.hasNext() ? it.next() : p.createFolder(name); }
function safe_(s) { return String(s || '').replace(/[\\\\\\/:*?"<>|#]/g, ' ').replace(/\\s+/g, ' ').trim().slice(0, 80); }
function folderOf_(m) {
  const ym = String(m.d).slice(0, 7), dm = String(m.d).slice(8, 10) + '-' + String(m.d).slice(5, 7);
  if (m.c === 'share' || m.c === 'vesinh')          // Pic_DiemDanh4543 / 2026-12 / 2026-12-05 / Share bài | Vệ sinh
    return sub_(sub_(sub_(DriveApp.getFolderById(DD_ROOT), ym), m.d), m.c === 'share' ? 'Share bài' : 'Vệ sinh');
  if (m.c === 'toroi')                               // Ảnh Tờ rơi & Roadshow 4543 / 2026-12 / Tờ rơi / 05-12 <tuyến> - <NV>
    return sub_(sub_(sub_(DriveApp.getFolderById(TR_ROOT), ym), 'Tờ rơi'), safe_(dm + ' ' + (m.r || m.t) + ' - ' + m.ngan));
  if (m.c === 'roadshow')                            // … / 2026-12 / Roadshow
    return sub_(sub_(DriveApp.getFolderById(TR_ROOT), ym), 'Roadshow');
  if (m.c === 'quangcao')                            // Quảng cáo có phí 4543 / <mã> - <họ tên> / 2027-01 / 2027-01-05
    return sub_(sub_(sub_(sub_(DriveApp.getFolderById(DD_ROOT).getParents().next(), 'Quảng cáo có phí 4543'), safe_(m.ma + ' - ' + m.ten)), ym), m.d);
  const root = sub_(DriveApp.getFolderById(DD_ROOT).getParents().next(), CV_ROOT);   // Ảnh công việc 4543 / <mã> - <họ tên> / <tên việc>
  return sub_(sub_(root, safe_(m.ma + ' - ' + m.ten)), safe_(m.t));
}
function nameOf_(m, i) {
  const t = Utilities.formatDate(new Date(), TZ, 'HH') + 'h' + Utilities.formatDate(new Date(), TZ, 'mm'), n = i ? ' ' + (i + 1) : '';
  if (m.c === 'share' || m.c === 'vesinh') return safe_(m.ngan + (m.t.indexOf('chiều') >= 0 ? ' chiều' : m.t.indexOf('sáng') >= 0 ? ' sáng' : '') + n) + '.jpg';
  if (m.c === 'roadshow') return safe_(m.d + ' ' + (m.r || '') + ' Strava ' + m.ngan + n) + '.jpg';
  return safe_(m.d + ' ' + t + ' ' + m.ngan + n) + '.jpg';
}
`;
}

/* 📤 30/12 (Kha): ảnh roadshow / livestream / share bài → chép thêm vào Drive báo cáo công ty, mỗi ngày 1 thư mục */
const CTY = [['roadshow', '🏃 Roadshow'], ['live', '🎥 Livestream'], ['share', '📣 Share bài (Truyền thông MXH)']];
async function ctyCard(v) {
  const cf = JSON.parse(JSON.stringify(S.settings.CTY_DRIVE || {})), fid = u => (String(u || '').match(/\/folders\/([\w-]{20,})/) || [])[1] || '';
  const el = document.createElement('div');
  const ve = st => { el.innerHTML = card('📤 Gửi ảnh lên Drive báo cáo công ty', `<p class="mut sm">NV nộp ảnh việc nào thì app chép thêm 1 bản vào thư mục công ty, mỗi ngày 1 thư mục con (vd <b>05 - Livestream / 30-12-2026</b>). Ảnh vẫn lưu Drive của shop như cũ. Livestream nhận theo tên việc có chữ "Livestream".</p>
    ${CTY.map(([k, t]) => { const o = cf[k] || {}, l = st && st[fid(o.url)];
      return `<div class="cty-it" data-k="${k}"><div class="cty-r"><b>${t}</b><label class="cty-sw"><input type="checkbox" data-on ${o.on ? 'checked' : ''}><i></i></label></div>
      <div class="cty-l"><input data-url value="${esc(o.url || '')}" placeholder="Dán link thư mục Drive công ty…" readonly><button class="btn sm ghost" data-chep>📋 Chép</button><button class="btn sm ghost" data-doi>✏️ Đổi</button></div>
      <div class="cty-s ${!o.on ? 'off' : l && l.loi ? 'err' : 'ok'}">${!o.url ? '⚠️ Chưa có link' : !o.on ? '⏸ Đang tắt · bật lại khi có chương trình' : l && l.loi ? '❌ Lỗi chép: ' + esc(l.loi) : '✅ Đang gửi' + (l ? ` · ${esc(l.ten || '')} · hôm nay ${l.n} ảnh` : '')}</div></div>`; }).join('')}`, 'b'); };
  ve(null); v.prepend(el);
  const luu = async () => { try { await api.setSetting('CTY_DRIVE', cf); S.settings.CTY_DRIVE = cf; toast('Đã lưu', 'ok'); } catch (e) { toast(errMsg(e), 'err'); } };
  el.onclick = async e => { const it = e.target.closest('.cty-it'); if (!it) return; const k = it.dataset.k; cf[k] = cf[k] || {};
    if (e.target.closest('[data-chep]')) { try { await navigator.clipboard.writeText(cf[k].url || ''); toast('Đã chép link', 'ok'); } catch (x) { toast('Không chép được', 'err'); } return; }
    if (e.target.closest('[data-doi]')) { const u = prompt('Dán link thư mục Drive công ty mới:', cf[k].url || ''); if (u == null) return;
      if (u.trim() && !fid(u)) return toast('Link phải là thư mục Drive (…/drive/folders/…)', 'err'); cf[k].url = u.trim(); await luu(); ve(ST); } };
  el.onchange = async e => { const it = e.target.closest('.cty-it'); if (!it || !e.target.matches('[data-on]')) return; const k = it.dataset.k; cf[k] = { ...(cf[k] || {}), on: e.target.checked }; await luu(); ve(ST); };
  let ST = null; const du = S.settings.DRIVE_URL;
  if (du) try { const r = await (await fetch(du + (du.includes('?') ? '&' : '?') + 'act=cty')).json(); ST = r && r.cty || null;
    if (ST && ST.d !== new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)) ST = {}; else if (ST) delete ST.d; ve(ST); } catch (e) { /* không đọc được trạng thái thì thôi */ }
}
