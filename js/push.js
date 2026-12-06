/* 🔔 Thông báo đẩy (Web Push) */
import { api, isDemo } from './api.js';
import { toast, errMsg } from './ui.js';

const ok = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
let REG = null;
export async function registerSW() { if (!('serviceWorker' in navigator) || isDemo) return null; try { REG = await navigator.serviceWorker.register('./sw.js'); } catch (e) { } return REG; }
async function sub() { if (!REG) await registerSW(); return REG ? REG.pushManager.getSubscription() : null; }
const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };

// trình duyệt trong app (LINE, Zalo, Facebook, Messenger…) không có Web Push → phải mở bằng Chrome
const UA = navigator.userAgent, android = /Android/i.test(UA);
const inApp = /\bLine\/|Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|TikTok|; wv\)/i.test(UA);
export const moChrome = () => { location.href = 'intent://' + location.href.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end'; };
const huongDanChan = android
  ? 'Thông báo đang bị chặn. Trên Chrome: bấm biểu tượng ⓘ/ổ khoá cạnh địa chỉ → Quyền → Thông báo → Cho phép (hoặc Cài đặt máy → Ứng dụng → Chrome / 4543 → Thông báo → Bật), rồi bấm Bật lại.'
  : 'Bạn đã chặn thông báo. Vào Cài đặt trình duyệt / Cài đặt máy → Thông báo → cho phép app 4543, rồi bấm Bật lại.';

export async function enable() {
  if (iOS && !standalone) throw new Error('iPhone: bấm nút Chia sẻ ⬆️ → "Thêm vào MH chính", mở app từ màn hình chính rồi bật thông báo');
  if (inApp) { if (android) { toast('Đang mở bằng Chrome… bật thông báo trong Chrome nhé'); setTimeout(moChrome, 600); return false; }
    throw new Error('Đang mở trong LINE/Zalo nên không bật được. Bấm ⋯ → Mở bằng trình duyệt (Safari/Chrome) rồi bật lại.'); }
  if (!ok()) throw new Error(android ? 'Trình duyệt này không hỗ trợ thông báo. Mở app bằng Google Chrome rồi bật lại.' : 'Trình duyệt này không hỗ trợ thông báo');
  // xin quyền NGAY khi bấm (Android chặn nếu chờ mạng trước)
  let p = Notification.permission;
  if (p === 'default') p = await Notification.requestPermission();
  if (p !== 'granted') throw new Error(huongDanChan);
  const key = await api.pushKey(); if (!key) throw new Error('Máy chủ chưa sẵn sàng thông báo, thử lại sau');
  if (!REG) await registerSW();
  const reg = REG || await navigator.serviceWorker.ready.catch(() => null);
  if (!reg) throw new Error('Không khởi động được bộ nhận thông báo. Tải lại trang rồi thử lại.');
  await navigator.serviceWorker.ready;
  const ak = b64(key), same = s => { try { const k = new Uint8Array(s.options.applicationServerKey || []); return k.length === ak.length && k.every((x, i) => x === ak[i]); } catch (e) { return true; } };
  let s = await reg.pushManager.getSubscription();
  if (s && !same(s)) { try { await s.unsubscribe(); } catch (e) { } s = null; }   // khoá cũ → đăng ký lại
  if (!s) {
    try { s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ak }); }
    catch (e1) {   // lỗi dịch vụ đẩy tạm thời / đăng ký hỏng → xoá và thử lại 1 lần
      try { const o = await reg.pushManager.getSubscription(); if (o) await o.unsubscribe(); await new Promise(r => setTimeout(r, 800));
        s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ak }); }
      catch (e2) {
        const m = String(e2 && (e2.message || e2.name) || '');
        if (/push service|AbortError|registration failed/i.test(m)) throw new Error('Máy chưa kết nối được dịch vụ thông báo của Google. Kiểm tra: dùng Google Chrome (không dùng trình duyệt Xiaomi/Huawei/Cốc Cốc), máy có Google Play, bật dữ liệu nền cho Chrome, rồi thử lại. (' + m.slice(0, 60) + ')');
        throw new Error('Không bật được thông báo: ' + m.slice(0, 100));
      }
    }
  }
  await api.pushSave(s);
  return true;
}

export async function pushCard(full) {
  if (isDemo) return full ? '' : `<section class="push-card"><div><b>🔔 Bật thông báo</b><span>Nhận việc mới, nhắc trước hạn ngay trên điện thoại</span></div><button class="btn sm" data-push>Bật</button></section>`;
  let on = false; try { on = ok() && Notification.permission === 'granted' && !!(await sub()); } catch (e) { }
  if (on) return full ? `<section class="push-card on"><div><b>🔔 Đã bật thông báo</b><span>Máy này sẽ nhận việc mới và nhắc hạn</span></div><button class="btn sm ghost" data-ptest>Thử</button></section>` : '';
  return `<section class="push-card"><div><b>🔔 Bật thông báo</b><span>${iOS && !standalone ? 'iPhone: Chia sẻ ⬆️ → Thêm vào MH chính, rồi mở app từ đó' : inApp ? 'Đang mở trong LINE/Zalo: bấm Bật để mở bằng Chrome' : typeof Notification !== 'undefined' && Notification.permission === 'denied' ? 'Thông báo đang bị chặn — bấm Bật để xem cách mở lại' : 'Nhận việc mới, nhắc trước hạn ngay trên điện thoại'}</span></div><button class="btn sm" data-push>Bật</button></section>`;
}
document.addEventListener('click', async e => {
  const pb = e.target.closest('[data-push]');
  if (pb) { if (pb.disabled) return; pb.disabled = true; const t0 = pb.textContent; pb.textContent = 'Đang bật…';
    try { if (await enable() !== false) { toast('Đã bật thông báo ✓ — bấm "Thử" để kiểm tra', 'ok'); const c = pb.closest('.push-card'); if (c) c.remove(); } }
    catch (err) { const m = errMsg(err); toast(m, 'err'); const c = pb.closest('.push-card'); if (c) { let n = c.querySelector('.push-err'); if (!n) { n = document.createElement('small'); n.className = 'push-err'; c.querySelector('div').appendChild(n); } n.textContent = m; } }
    finally { pb.disabled = false; pb.textContent = t0; } }
  if (e.target.closest('[data-ptest]')) { try { await api.pushTest(); toast('Đã gửi thử, chờ vài giây', 'ok'); } catch (err) { toast(errMsg(err), 'err'); } }
});
