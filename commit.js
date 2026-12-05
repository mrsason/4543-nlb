/* 🎯 Cam kết doanh thu: NV tự cam kết số triệu DT trong kỳ, tool tự cộng DT từng ngày (BCCN) để theo dõi */
import { api } from '../api.js';
import { S, isQL, workers, roundInfo, soldIn, suggestCommit, staffById } from '../state.js';
import { esc, fmt, pct, dm, dayLabel, when, vnDate, addDays, dowOf, sheet, toast, errMsg, bar, cls, card, empty, confirmBox, avatar } from '../ui.js';

const BC = { dat: 'ok', kip: 'ok', cham: 'mid', chua: 'low' };
const label = r => `${dayLabel(r.from_d)} → ${dayLabel(r.to_d)}`;
export function statusOf(r, c, staff) {
  if (!c) return { k: 'none', t: 'Chưa cam kết', c: 'na' };
  const s = soldIn(staff, r.from_d, r.to_d), info = roundInfo(r), p = s.sum / c.target * 100;
  const passed = info.total - info.left; const need = info.total ? passed / info.total * 100 : 0;
  if (p >= 100) return { k: 'dat', t: 'Đạt', c: 'ok', s, p };
  if (info.ended) return { k: 'chua', t: 'Chưa đạt', c: 'low', s, p };
  if (p + 1e-9 >= need) return { k: 'kip', t: 'Kịp tiến độ', c: 'ok2', s, p };
  return { k: 'cham', t: 'Chậm', c: 'mid', s, p };
}

/* ---------- thẻ ở trang Ca của tôi ---------- */
export async function commitCard(r) {
  const cs = await api.commitments([r.id]); const mine = cs.find(x => x.staff_id === S.me.id);
  const info = roundInfo(r), late = new Date() > new Date(r.deadline);
  let b;
  if (!mine) {
    const sg = suggestCommit(S.me, r);
    b = `<div class="cm-empty"><b>Bạn chưa cam kết doanh thu kỳ này</b><div class="mut">${info.upcoming ? 'Kỳ bắt đầu ' + dayLabel(r.from_d) : 'Còn ' + info.left + ' ngày'} · Hạn nhập ${when(r.deadline)}${late ? ' <b class="low-t">(đã quá hạn, vẫn nhập được)</b>' : ''}</div>
      ${sg ? `<div class="mut">Gợi ý theo chỉ tiêu: <b>${fmt(sg)} tr</b> (${info.total} ngày × cần ${fmt(sg / info.total, 1)} tr/ngày)</div>` : ''}
      <button class="btn wide" data-cm="${r.id}">🎯 Cam kết ngay</button></div>`;
  } else {
    const st = statusOf(r, mine, S.me), miss = Math.max(0, mine.target - st.s.sum);
    b = `<div class="cm-row"><div><div class="mut">Cam kết</div><b class="big">${fmt(mine.target)} tr</b></div><div><div class="mut">Đã bán</div><b class="big">${fmt(st.s.sum, 1)} tr</b></div><span class="chip ${st.c}">${st.t}</span></div>
      ${bar(st.p, info.total ? (info.total - info.left) / info.total * 100 : 0, BC[st.k])}
      <div class="mut sm">${miss > 0 ? `Còn thiếu <b>${fmt(miss, 1)} tr</b>${info.left ? ` · cần <b>${fmt(miss / Math.max(1, info.left), 1)} tr/ngày</b> trong ${info.left} ngày còn lại` : ''}` : '🎉 Đã đạt cam kết'} · tính theo BCCN từng ngày${st.s.last ? ', đến ' + dm(st.s.last) : ''}</div>
      ${mine.plan ? `<div class="note">📝 ${esc(mine.plan)}</div>` : ''}
      ${!info.ended ? `<button class="link-btn" data-cm="${r.id}">✏️ Sửa cam kết</button>` : ''}`;
  }
  return card('🎯 Cam kết doanh thu', b, 'p', label(r));
}

export async function commitClick(e, rerender) {
  const b = e.target.closest('[data-cm]'); if (!b) return false;
  const rounds = await api.rounds(); const r = rounds.find(x => x.id == b.dataset.cm); if (!r) return true;
  const cs = await api.commitments([r.id]); const mine = cs.find(x => x.staff_id === S.me.id);
  const sg = suggestCommit(S.me, r), info = roundInfo(r);
  const sh = sheet(`<div class="mut">Kỳ ${label(r)} · ${info.total} ngày</div>
    <label class="fl">Doanh thu QĐ cam kết trong kỳ (triệu)</label>
    <input id="ct" type="number" inputmode="decimal" min="1" step="1" value="${mine ? mine.target : (sg || '')}" placeholder="vd 150">
    ${sg ? `<div class="chips"><button class="chip-b" data-s="${sg}">Gợi ý ${fmt(sg)} tr</button><button class="chip-b" data-s="${Math.ceil(sg * 1.2)}">Vượt 20%: ${fmt(Math.ceil(sg * 1.2))} tr</button></div>` : ''}
    <label class="fl">Bạn sẽ làm gì để đạt? (không bắt buộc)</label>
    <textarea id="cp" rows="3" placeholder="vd: chốt 2 tủ lạnh khách đã hẹn, bám 5 khách trả chậm, đẩy máy lọc nước…">${esc(mine?.plan || '')}</textarea>
    <button class="btn wide" id="cs">Lưu cam kết</button>`, { title: '🎯 Cam kết doanh thu' });
  sh.el.addEventListener('click', ev => { const s = ev.target.closest('[data-s]'); if (s) sh.el.querySelector('#ct').value = s.dataset.s; });
  sh.el.querySelector('#cs').onclick = async () => {
    const v = parseFloat(String(sh.el.querySelector('#ct').value).replace(',', '.'));
    if (!(v > 0)) return toast('Nhập số triệu doanh thu', 'err');
    try { await api.commitSave(r.id, v, sh.el.querySelector('#cp').value.trim()); toast('Đã lưu cam kết ✓', 'ok'); sh.close(); rerender(); } catch (err) { toast(errMsg(err), 'err'); }
  };
  return true;
}

/* ---------- bảng cam kết (tab Hạng → Cam kết; QL mở / xoá kỳ) ---------- */
export async function board(v) {
  const rounds = await api.rounds(); const cs = await api.commitments(rounds.map(r => r.id));
  const ql = isQL(); const nv = workers().filter(s => s.role === 'nv');
  let h = ql ? `<button class="btn wide" id="newr">➕ Mở kỳ cam kết mới</button>` : '';
  if (!rounds.length) h += empty(ql ? 'Chưa có kỳ cam kết. Bấm "Mở kỳ cam kết mới".' : 'Quản lý chưa mở kỳ cam kết.');
  for (const r of rounds) {
    const info = roundInfo(r);
    const rows = nv.map(s => { const c = cs.find(x => x.round_id === r.id && x.staff_id === s.id); return { s, c, st: statusOf(r, c, s) }; })
      .sort((a, b) => (b.st.p ?? -1) - (a.st.p ?? -1));
    const sum = rows.reduce((a, x) => a + (x.c ? +x.c.target : 0), 0), sold = rows.reduce((a, x) => a + (x.c ? x.st.s.sum : 0), 0);
    const tbl = `<div class="kps k3">${kpi2('Đã cam kết', rows.filter(x => x.c).length + '/' + rows.length)}${kpi2('Tổng cam kết', fmt(sum) + ' tr')}${kpi2('Đã bán', fmt(sold, 1) + ' tr', sum ? cls(sold / sum * 100) : '')}</div>
      <div class="cm-list">${rows.map(({ s, c, st }) => `<div class="cm-i">${avatar(s.ngan, s.id)}<div class="cm-n"><b>${esc(s.ngan)}</b>
        <small>${c ? `${fmt(st.s.sum, 1)} / ${fmt(c.target)} tr${c.late ? ' · nhập trễ' : ''}` : 'chưa nhập'}</small>${c ? bar(st.p, null, BC[st.k]) : ''}${c?.plan ? `<small class="pl-t">📝 ${esc(c.plan)}</small>` : ''}</div>
        <span class="chip ${st.c}">${st.t}${c ? ' ' + pct(st.p) : ''}</span></div>`).join('')}</div>
      ${ql ? `<div class="row2"><button class="btn ghost" data-er="${r.id}">✏️ Sửa kỳ</button><button class="btn ghost danger" data-dr="${r.id}">🗑️ Xoá kỳ</button></div>` : ''}`;
    h += card(`${info.running ? '🟢' : info.upcoming ? '⏳' : '🏁'} ${label(r)}`, tbl, 'p', info.running ? `còn ${info.left} ngày` : info.upcoming ? 'sắp bắt đầu' : 'đã kết thúc');
  }
  h += `<p class="mut c sm">Đã bán = cộng doanh thu QĐ từng ngày theo báo cáo cuối ngày (BCCN). Hôm nay chưa chốt thì lấy số realtime mới nhất.</p>`;
  v.innerHTML = h;
  v.onclick = async e => {
    if (e.target.closest('#newr')) return roundForm(null, () => board(v));
    const er = e.target.closest('[data-er]'); if (er) return roundForm(rounds.find(r => r.id == er.dataset.er), () => board(v));
    const dr = e.target.closest('[data-dr]'); if (dr) { if (!await confirmBox('Xoá kỳ cam kết này và mọi cam kết trong kỳ?', 'Xoá')) return;
      try { await api.roundDelete(+dr.dataset.dr); toast('Đã xoá', 'ok'); board(v); } catch (err) { toast(errMsg(err), 'err'); } }
  };
}
const kpi2 = (l, v, c = '') => `<div class="kp ${c}"><div class="l">${l}</div><div class="v">${v}</div></div>`;

function roundForm(r, after) {
  const t = vnDate(), d = dowOf(t);
  // mặc định như tool anh Hùng: T2 → T5, T5 → T2 (CN)
  const from = r?.from_d || t, to = r?.to_d || (d <= 4 ? addDays(t, 4 - d) : addDays(t, 7 - d));
  const dl = r ? new Date(r.deadline).toLocaleTimeString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }) : '10:00';
  const sh = sheet(`<div class="row2"><div><label class="fl">Từ ngày</label><input id="rf" type="date" value="${from}"></div><div><label class="fl">Đến ngày</label><input id="rt" type="date" value="${to}"></div></div>
    <label class="fl">Hạn NV nhập cam kết (giờ, ngày bắt đầu)</label><input id="rd" type="time" value="${dl}">
    <label class="fl">Ghi chú cho NV (không bắt buộc)</label><input id="rn" value="${esc(r?.note || '')}" placeholder="vd: đẩy máy lọc nước, tủ lạnh">
    <p class="mut sm">Mở kỳ xong, mỗi NV nhận thông báo để tự nhập số triệu cam kết. Tool tự gợi ý theo chỉ tiêu cần/ngày.</p>
    <button class="btn wide" id="rs">${r ? 'Lưu' : 'Mở kỳ cam kết'}</button>`, { title: r ? 'Sửa kỳ cam kết' : 'Mở kỳ cam kết' });
  sh.el.querySelector('#rs').onclick = async () => {
    const f = sh.el.querySelector('#rf').value, to2 = sh.el.querySelector('#rt').value, hm = sh.el.querySelector('#rd').value || '10:00';
    if (!f || !to2 || to2 < f) return toast('Ngày chưa hợp lệ', 'err');
    try { await api.roundSave({ ...(r ? { id: r.id } : {}), from_d: f, to_d: to2, deadline: new Date(f + 'T' + hm + ':00+07:00').toISOString(), note: sh.el.querySelector('#rn').value.trim() || null, ...(r ? {} : { pushed_at: null }) });
      toast(r ? 'Đã lưu' : 'Đã mở kỳ, NV sẽ nhận thông báo', 'ok'); sh.close(); after(); } catch (err) { toast(errMsg(err), 'err'); }
  };
}
export { staffById };
