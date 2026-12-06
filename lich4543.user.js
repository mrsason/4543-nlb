// ==UserScript==
// @name         Lịch 4543 → App
// @namespace    https://mrsason.github.io/4543-nlb/
// @version      1.0.0
// @description  Đọc lịch phân ca tuần sau trên trang Quản lý phân ca, gửi về app 4543_251 Nguyễn Lương Bằng. Chỉ đọc, không sửa gì trên web công ty.
// @match        https://office.thegioididong.com/*
// @run-at       document-start
// @grant        none
// @updateURL    https://mrsason.github.io/4543-nlb/lich4543.user.js
// @downloadURL  https://mrsason.github.io/4543-nlb/lich4543.user.js
// ==/UserScript==
(function () {
  'use strict';
  const SB = 'https://ebfwtbcylniwyzzeglsq.supabase.co';
  const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImViZnd0YmN5bG5pd3l6emVnbHNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0NTM5MzcsImV4cCI6MjExMjAyOTkzN30.sILh3AGbwGdBXhgSUQwQVcwda75T3fA5Tcm7Ku6haBs';   // khoá công khai của app
  const KEY = 'lich4543';
  // 1) Vé từ nút "Lấy lịch nhân viên tuần sau" trong app: #lich4543=<vé>&tuan=<thứ 2>. Lưu lại vì trang có thể chuyển qua đăng nhập rồi quay về
  const hp = new URLSearchParams(location.hash.slice(1));
  if (hp.get(KEY)) {
    localStorage.setItem(KEY, JSON.stringify({ ve: hp.get(KEY), tuan: hp.get('tuan'), x: Date.now() + 30 * 60e3 }));
    history.replaceState(null, '', location.pathname + location.search);
  }
  let job; try { job = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { job = null; }
  if (!job || job.x < Date.now() || !/^\d{4}-\d{2}-\d{2}$/.test(job.tuan || '')) { localStorage.removeItem(KEY); return; }

  // 2) Ghi lại header đăng nhập mà trang dùng khi gọi API phân ca (không lưu, không gửi đi đâu khác)
  const H = {}; let API = null, STORE = null;
  const open = XMLHttpRequest.prototype.open, setH = XMLHttpRequest.prototype.setRequestHeader, send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u) { this.__u = String(u); return open.apply(this, arguments); };
  XMLHttpRequest.prototype.setRequestHeader = function (k, v) { if (/workingtable\/search/.test(this.__u)) H[k] = v; return setH.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function (b) {
    if (/workingtable\/search/.test(this.__u)) { API = this.__u; try { STORE = JSON.parse(b).storeid; } catch (e) { } }
    return send.apply(this, arguments);
  };

  // 3) Khung báo trạng thái
  let box;
  const say = (t, kind) => {
    if (!document.body) return setTimeout(() => say(t, kind), 300);
    if (!box) { box = document.createElement('div'); document.body.appendChild(box); }
    box.style.cssText = 'position:fixed;z-index:2147483647;left:50%;top:14px;transform:translateX(-50%);max-width:92vw;padding:14px 18px;border-radius:14px;font:600 15px/1.45 system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.25);color:#fff;background:' + (kind === 'ok' ? '#15803d' : kind === 'err' ? '#b91c1c' : '#1e3a8a');
    box.textContent = t;
  };
  const dm = s => s.slice(8, 10) + '/' + s.slice(5, 7);
  const add = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const tuan = job.tuan, range = dm(tuan) + ' – ' + dm(add(tuan, 6));
  say('Lịch 4543: đang đọc lịch tuần ' + range + '…');

  // Ca HRM 1–6 theo tên ca, không có thì theo giờ bắt đầu
  const caOf = s => { const m = String(s.shiftname || '').match(/(\d)/); if (m) return +m[1];
    const t = s.hourstart * 60 + (s.minutestart || 0); return t < 540 ? 1 : t < 720 ? 2 : t < 900 ? 3 : t < 1080 ? 4 : t < 1260 ? 5 : 6; };

  async function run() {
    const res = await new Promise((ok, no) => {
      const x = new XMLHttpRequest(); x.open('POST', API);
      for (const [k, v] of Object.entries(H)) x.setRequestHeader(k, v);
      x.onload = () => { try { ok(JSON.parse(x.responseText)); } catch (e) { no(new Error('Trang phân ca trả dữ liệu lạ')); } };
      x.onerror = () => no(new Error('Không gọi được trang phân ca'));
      x.send(JSON.stringify({ fromdate: tuan + 'T00:00:00+07:00', storeid: STORE }));
    });
    const deps = res && res.data && res.data.listdepartment;
    if (!deps) throw new Error(res && res.message || 'Không đọc được bảng phân ca');
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => add(tuan, i)), rows = [];
    for (const d of deps) for (const u of d.listuser || []) {
      const ca = days.map(() => []);
      for (const s of u.listshiftweekly || []) {
        const i = days.indexOf(String(s.workingdate).slice(0, 10));
        if (i >= 0 && (s.workingtableid > 0 || s.workinghour > 0)) ca[i].push(caOf(s));
      }
      rows.push([u.fullname, ca.map(a => [...new Set(a)].sort((x, y) => x - y)), u.username]);
    }
    if (!rows.some(r => r[1].some(a => a.length))) throw new Error('Tuần ' + range + ' chưa có ca nào trên trang phân ca');
    const r = await fetch(SB + '/rest/v1/rpc/lich_nap', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON },
      body: JSON.stringify({ p_ve: job.ve, p_monday: tuan, p_val: { nv: rows } }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.message || 'App từ chối (' + r.status + ')');
    localStorage.removeItem(KEY);
    say('✅ Đã gửi lịch tuần ' + range + ' về app: ' + j.giu + ' nhân viên. Quay lại app để xem.', 'ok');
  }

  // 4) Chờ trang phân ca sẵn sàng → bấm "Xem" để trang tự gọi API (lấy header đăng nhập) → đọc tuần sau
  let tries = 0, clicked = false;
  const tick = setInterval(async () => {
    if (++tries > 120) { clearInterval(tick); return say('Không đọc được trang phân ca. Mở lại từ nút trong app.', 'err'); }
    if (!/quan-ly-phan-ca/.test(location.pathname)) return;
    if (!API || !H.Authorization) {
      const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Xem');
      if (b && !clicked) { clicked = true; b.click(); setTimeout(() => { clicked = false; }, 4000); }
      return;
    }
    clearInterval(tick);
    try { await run(); } catch (e) { say('⚠️ ' + (e.message || e), 'err'); }
  }, 500);
})();
