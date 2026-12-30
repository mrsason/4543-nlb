/* 👥 Hồ sơ nhân viên (QL): thông tin, sinh nhật, tài khoản, ai đã bật thông báo */
import { api } from '../api.js';
import { S, loadAll } from '../state.js';
import { E } from '../engine.js';
import { esc, card, avatar, toast, errMsg, confirmBox, sheet, vnDate } from '../ui.js';
import { loiChuc } from '../sinhnhat.js';

/* gõ số → tự chèn "/" thành dd/mm/yyyy */
const mask = el => el.addEventListener('input', () => { const d = el.value.replace(/\D/g, '').slice(0, 8);
  el.value = d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; });
/* email: viết thường, chưa có @ thì thêm @gmail.com, sửa lỗi gõ gmai / gmial / gmail.con */
export const mail = s => { let e = String(s || '').trim().toLowerCase().replace(/\s+/g, ''); if (!e) return null;
  if (!e.includes('@')) e += '@gmail.com';
  return e.replace(/@(gmai|gmial|gamil|gmali|gmal|gnail)\.com$/, '@gmail.com').replace(/@gmail\.(con|co|cm|om|vn)$/, '@gmail.com').replace(/@gmail$/, '@gmail.com'); };
const dmy = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';
const iso = s => { const m = String(s || '').trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : (/^\d{4}-\d\d-\d\d$/.test(s) ? s : null); };
const conNgay = (ns, t) => { if (!ns) return 999; const y = +t.slice(0, 4); let d = new Date(`${y}-${ns.slice(5)}T00:00:00+07:00`); const n = new Date(t + 'T00:00:00+07:00');
  if (isNaN(d)) d = new Date(`${y}-02-28T00:00:00+07:00`); if (d < n) d = new Date(`${y + 1}-${ns.slice(5)}T00:00:00+07:00`); return Math.round((d - n) / 864e5); };

export async function render(v) {
  const t = vnDate();
  const [all, hs, ps] = await Promise.all([api.staffAll(), api.hoSo().catch(() => []), api.pushStatus().catch(() => [])]);
  const H = id => hs.find(x => x.staff_id === id) || {};
  const on = id => (ps.find(p => p.staff_id === id)?.n || 0) > 0;
  const cfg = S.settings.SN_CFG || { on: true, hm: '08:00' };
  const dang = all.filter(s => s.active), nghi = all.filter(s => !s.active);
  const sap = dang.filter(s => H(s.id).ngay_sinh).map(s => ({ s, d: conNgay(H(s.id).ngay_sinh, t) })).sort((a, b) => a.d - b.d).slice(0, 6);
  const du = s => { const h = H(s.id); return h.ngay_sinh && h.sdt && h.email; };
  const row = s => { const h = H(s.id); return `<button class="hs-r" data-hs="${esc(s.id)}">${avatar(s.ngan, s.id)}<span><b>${esc(s.ten)}</b>
    <small>${s.role === 'pg' ? 'PG' : 'Mã ' + esc(s.id)}${h.ngay_sinh ? ' · 🎂 ' + dmy(h.ngay_sinh).slice(0, 5) : ''} · ${on(s.id) ? '🔔' : '🔕 chưa bật thông báo'}</small></span>
    <i class="tag ${du(s) ? 'ok' : 'mi'}">${du(s) ? 'Đủ' : 'Thiếu'}</i></button>`; };
  v.innerHTML = card(`👥 Nhân sự · ${dang.length}`, `<div class="hs-ls">${dang.map(row).join('')}</div>
    ${nghi.length ? `<details class="hs-ng"><summary>Đã nghỉ · ${nghi.length}</summary><div class="hs-ls">${nghi.map(row).join('')}</div></details>` : ''}
    <button class="btn wide" id="add">➕ Thêm nhân viên</button>
    <p class="mut sm">SĐT, email, năm sinh chỉ Quản lý xem. Mật khẩu mặc định <b>4543</b>; mật khẩu chung của anh vào được mọi tài khoản.</p>`, 'g')
  + card('🎂 Sinh nhật sắp tới', `<div class="sn-sap">${sap.map(({ s, d }) => `<div><b>${esc(s.ngan)}</b>${dmy(H(s.id).ngay_sinh).slice(0, 5)}${d === 0 ? ' · hôm nay 🎉' : d < 31 ? ` · còn ${d} ngày` : ''}</div>`).join('') || '<p class="mut">Chưa có ngày sinh.</p>'}</div>
    <label class="hs-tg"><span>Gửi chúc mừng sinh nhật cho cả siêu thị</span><input type="checkbox" id="snon" ${cfg.on !== false ? 'checked' : ''}></label>
    <label class="hs-tg"><span>Nhắc quản lý trước 1 ngày để chuẩn bị</span><input type="checkbox" id="sntr" ${cfg.truoc !== false ? 'checked' : ''}></label>
    <label class="hs-tg"><span>Giờ gửi</span><input type="time" id="snhm" value="${esc(cfg.hm || '08:00')}"></label>
    <p class="mut sm">Đến giờ, cả siêu thị (NV + PG + Quản lý) nhận thông báo kèm lời chúc. Trang chủ hiện pháo hoa & thổi nến cả ngày. Hôm trước, cùng giờ, app nhắc riêng quản lý: tên, ngày, tuổi để chuẩn bị bánh / quà.</p>`, 'p');

  const luuCfg = async () => { const c = { on: v.querySelector('#snon').checked, truoc: v.querySelector('#sntr').checked, hm: v.querySelector('#snhm').value || '08:00' };
    try { await api.setSetting('SN_CFG', c); S.settings.SN_CFG = c; toast('Đã lưu cài đặt sinh nhật', 'ok'); } catch (e) { toast(errMsg(e), 'err'); } };
  v.querySelector('#snon').onchange = luuCfg; v.querySelector('#sntr').onchange = luuCfg; v.querySelector('#snhm').onchange = luuCfg;

  v.onclick = e => {
    const r = e.target.closest('[data-hs]'); if (r) return form(all.find(s => s.id === r.dataset.hs));
    if (e.target.closest('#add')) return form(null);
  };

  function form(s) {
    const moi = !s, h = s ? H(s.id) : {}; let role = s?.role || 'nv';
    const soOn = !!s && ((S.kv.cfg?.nv) || []).some(x => String(x.ma) === String(s.id));
    const sh = sheet(`<div class="hs-f">
      <label>Họ tên đầy đủ</label><input id="f-ten" value="${esc(s?.ten || '')}" placeholder="Nguyễn Văn A">
      <div class="hs-2"><div><label>Tên gọi</label><input id="f-ngan" value="${esc(s?.ngan || '')}" placeholder="An"></div>
        <div><label>Mã NV (đăng nhập)</label><input id="f-id" value="${esc(s?.id || '')}" ${moi ? '' : 'disabled'} placeholder="300123 hoặc pg-ten"></div></div>
      <label>Vai trò</label><div class="seg sm" id="f-role"><button data-v="nv" class="${role === 'nv' ? 'on' : ''}">Nhân viên</button><button data-v="pg" class="${role === 'pg' ? 'on' : ''}">PG</button></div>
      <div class="hs-2"><div><label>Ngày sinh</label><input id="f-ns" value="${dmy(h.ngay_sinh)}" placeholder="vd 31101998" inputmode="numeric" maxlength="10"></div>
        <div><label>Ngày vào làm</label><input id="f-nv" value="${dmy(h.ngay_vao)}" placeholder="vd 01122025" inputmode="numeric" maxlength="10"></div></div>
      <label>Số điện thoại</label><input id="f-sdt" value="${esc(h.sdt || '')}" inputmode="tel" placeholder="09…">
      <label>Email</label><input id="f-em" value="${esc(h.email || '')}" inputmode="email" placeholder="tên (tự thêm @gmail.com)" autocapitalize="off">
      ${moi ? '' : `<label class="hs-tg"><span>Đang làm tại shop</span><input type="checkbox" id="f-on" ${s.active ? 'checked' : ''}></label>`}
      <label class="hs-tg" id="f-sow" ${role === 'nv' ? '' : 'hidden'}><span>📊 Tính vào số liệu doanh thu<small class="mut">Lũy kế, realtime, BCCN, xếp hạng, cam kết. Tắt: đổ số bỏ qua bạn này, không báo lỗi.</small></span><input type="checkbox" id="f-so" ${soOn ? 'checked' : ''}></label>
      <button class="btn wide" id="f-save">💾 Lưu</button>
      ${moi ? '<p class="mut sm">Bạn mới đăng nhập bằng mã NV, lần đầu dùng 4543 rồi tự đặt mật khẩu riêng 4 số.</p>' : `<div class="hs-2"><button class="btn ghost" id="f-thu">🎂 Gửi thử lời chúc cho anh</button><button class="btn ghost" id="f-pw">🔑 Đặt lại MK</button></div>
      <p class="mut sm">Nghỉ việc → tắt "Đang làm": ẩn khỏi app, tự huỷ việc chưa làm & nhắc việc của bạn này, giữ lịch sử.</p>`}</div>`, { title: moi ? '➕ Thêm nhân viên' : '✏️ ' + s.ten });
    const $ = q => sh.el.querySelector(q);
    mask($('#f-ns')); mask($('#f-nv'));
    $('#f-em').addEventListener('blur', () => { const e = mail($('#f-em').value); if (e) $('#f-em').value = e; });
    $('#f-role').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; role = b.dataset.v; sh.el.querySelectorAll('#f-role button').forEach(x => x.classList.toggle('on', x === b)); $('#f-sow').hidden = role !== 'nv'; };
    $('#f-save').onclick = async () => {
      const id = moi ? $('#f-id').value.trim() : s.id, ten = $('#f-ten').value.trim(), ngan = $('#f-ngan').value.trim();
      const ns = $('#f-ns').value.trim(), nv = $('#f-nv').value.trim();
      if (!id || !ten || !ngan) return toast('Điền họ tên, tên gọi, mã NV', 'err');
      if (ns && !iso(ns)) return toast('Ngày sinh dạng dd/mm/yyyy', 'err'); if (nv && !iso(nv)) return toast('Ngày vào làm dạng dd/mm/yyyy', 'err');
      const nghi = !moi && s.active && !$('#f-on').checked;
      if (nghi && !await confirmBox(`${esc(s.ten)} nghỉ việc?<br><small>Huỷ toàn bộ việc chưa làm từ hôm nay và gỡ khỏi các lịch nhắc. Việc đã làm vẫn giữ làm lịch sử; bật lại "Đang làm" sẽ mở lại.</small>`)) return;
      try {
        await api.staffSave({ id, ten, ngan, role, active: moi ? true : $('#f-on').checked });
        const so = role === 'nv' && $('#f-so').checked;
        if (so !== soOn || (so && !moi && ten !== s.ten)) { const r = await api.nvSo(id, ten, so); if (r?.nv && S.kv.cfg) { S.kv.cfg = { ...S.kv.cfg, nv: r.nv, an: r.an }; try { E.load(S.kv); } catch (e2) { } } }
        await api.hoSoSave({ staff_id: id, ngay_sinh: iso(ns), ngay_vao: iso(nv), sdt: $('#f-sdt').value.trim() || null, email: mail($('#f-em').value) });
        toast(nghi ? `Đã cho ${s.ngan} nghỉ · huỷ việc & nhắc việc liên quan` : 'Đã lưu', 'ok'); sh.close(); await loadAll(true); render(v);
      } catch (err) { toast(errMsg(err), 'err'); }
    };
    if (!moi) {
      $('#f-thu').onclick = async () => { const [ti, bo] = loiChuc({ ngan: $('#f-ngan').value.trim() || s.ngan, ten: $('#f-ten').value.trim() || s.ten, dm: dmy(iso($('#f-ns').value) || h.ngay_sinh || t).slice(0, 5) });
        try { await api.nhan([S.me.id], ti, bo, './#home'); toast('Đã gửi thử lời chúc tới máy anh', 'ok'); } catch (err) { toast(errMsg(err), 'err'); } };
      $('#f-pw').onclick = async () => { if (!await confirmBox(`Đặt lại mật khẩu của ${esc(s.ngan)} về 4543?`)) return;
        try { await api.resetPw(s.id); toast('Đã đặt lại', 'ok'); } catch (err) { toast(errMsg(err), 'err'); } };
    }
  }
}
