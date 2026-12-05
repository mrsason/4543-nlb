/* 🔔 Thông báo đẩy (Web Push) */
import { api, isDemo } from './api.js';
import { toast, errMsg } from './ui.js';

const ok = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
let REG = null;
export async function registerSW() { if (!('serviceWorker' in navigator) || isDemo) return null; try { REG = await navigator.serviceWorker.register('./sw.js'); } catch (e) { } return REG; }
async function sub() { if (!REG) await registerSW(); return REG ? REG.pushManager.getSubscription() : null; }
const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };

export async function enable() {
  if (iOS && !standalone) throw new Error('iPhone: bấm nút Chia sẻ ⬆️ → "Thêm vào MH chính", mở app từ màn hình chính rồi bật thông báo');
  if (!ok()) throw new Error('Trình duyệt này không hỗ trợ thông báo');
  const key = await api.pushKey(); if (!key) throw new Error('Máy chủ chưa sẵn sàng thông báo, thử lại sau');
  const p = await Notification.requestPermission(); if (p !== 'granted') throw new Error('Bạn đã chặn thông báo. Vào Cài đặt trình duyệt để cho phép.');
  if (!REG) await registerSW(); await navigator.serviceWorker.ready;
  let s = await REG.pushManager.getSubscription();
  if (!s) s = await REG.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
  await api.pushSave(s);
}

export async function pushCard(full) {
  if (isDemo) return full ? '' : `<section class="push-card"><div><b>🔔 Bật thông báo</b><span>Nhận việc mới, nhắc trước hạn ngay trên điện thoại</span></div><button class="btn sm" data-push>Bật</button></section>`;
  let on = false; try { on = ok() && Notification.permission === 'granted' && !!(await sub()); } catch (e) { }
  if (on) return full ? `<section class="push-card on"><div><b>🔔 Đã bật thông báo</b><span>Máy này sẽ nhận việc mới và nhắc hạn</span></div><button class="btn sm ghost" data-ptest>Thử</button></section>` : '';
  return `<section class="push-card"><div><b>🔔 Bật thông báo</b><span>${iOS && !standalone ? 'iPhone: Chia sẻ ⬆️ → Thêm vào MH chính, rồi mở app từ đó' : 'Nhận việc mới, nhắc trước hạn ngay trên điện thoại'}</span></div><button class="btn sm" data-push>Bật</button></section>`;
}
document.addEventListener('click', async e => {
  if (e.target.closest('[data-push]')) { try { await enable(); toast('Đã bật thông báo ✓', 'ok'); const c = e.target.closest('.push-card'); if (c) c.remove(); } catch (err) { toast(errMsg(err), 'err'); } }
  if (e.target.closest('[data-ptest]')) { try { await api.pushTest(); toast('Đã gửi thử, chờ vài giây', 'ok'); } catch (err) { toast(errMsg(err), 'err'); } }
});
