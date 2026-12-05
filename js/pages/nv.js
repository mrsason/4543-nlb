/* 👥 Nhân viên (QL): tài khoản, đặt lại mật khẩu, ai đã bật thông báo */
import { api } from '../api.js';
import { S, workers, loadAll } from '../state.js';
import { esc, card, avatar, toast, errMsg, confirmBox, sheet } from '../ui.js';

export async function render(v) {
  const ps = await api.pushStatus().catch(() => []);
  const on = id => (ps.find(p => p.staff_id === id)?.n || 0) > 0;
  v.innerHTML = card(`Nhân viên · ${workers().length}`, `<div class="plist">${workers().map(s => `<div class="pi">${avatar(s.ngan, s.id)}<span><b>${esc(s.ten)}</b><small>${s.role === 'pg' ? 'PG' : 'Mã ' + esc(s.id)} · ${on(s.id) ? '🔔 đã bật thông báo' : '🔕 chưa bật thông báo'}</small></span>
    <button class="btn sm ghost" data-rs="${s.id}">Đặt lại MK</button></div>`).join('')}</div>
    <p class="mut sm">Mật khẩu = tên gọi viết ngược, không dấu (vd Sử → <b>us</b>, Thuận → <b>nauht</b>). "Đặt lại MK" đưa về mật khẩu này.</p>
    <button class="btn wide ghost" id="add">➕ Thêm nhân viên</button>`, 'g');
  v.onclick = async e => {
    const r = e.target.closest('[data-rs]'); if (r) { const s = S.staff.find(x => x.id === r.dataset.rs); if (!await confirmBox(`Đặt lại mật khẩu của ${esc(s.ngan)} về tên viết ngược?`)) return;
      try { await api.resetPw(s.id); toast('Đã đặt lại', 'ok'); } catch (err) { toast(errMsg(err), 'err'); } }
    if (e.target.closest('#add')) {
      const sh = sheet(`<label class="fl">Mã NV (PG: pg-ten)</label><input id="n1" placeholder="vd 300123 hoặc pg-hoa"><label class="fl">Họ tên đầy đủ (đúng như trong báo cáo)</label><input id="n2"><label class="fl">Tên gọi (dùng làm mật khẩu viết ngược)</label><input id="n3">
        <div class="seg sm" id="n4"><button class="on" data-v="nv">Nhân viên</button><button data-v="pg">PG</button></div>
        <p class="mut sm">Sau khi thêm, nhờ em (Claude) thêm tên vào danh sách màn hình đăng nhập.</p><button class="btn wide" id="ns">Thêm</button>`, { title: 'Thêm nhân viên' });
      let role = 'nv'; sh.el.querySelector('#n4').onclick = ev => { const b = ev.target.closest('button'); if (b) { role = b.dataset.v; sh.el.querySelectorAll('#n4 button').forEach(x => x.classList.toggle('on', x === b)); } };
      sh.el.querySelector('#ns').onclick = async () => { const id = sh.el.querySelector('#n1').value.trim(), ten = sh.el.querySelector('#n2').value.trim(), ngan = sh.el.querySelector('#n3').value.trim();
        if (!id || !ten || !ngan) return toast('Điền đủ 3 ô', 'err');
        try { await api.staffSave({ id, ten, ngan, role }); toast('Đã thêm', 'ok'); sh.close(); await loadAll(true); render(v); } catch (err) { toast(errMsg(err), 'err'); } };
    }
  };
}
