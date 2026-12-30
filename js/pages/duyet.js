/* 🔔 Cần anh duyệt: AI báo lỗi · NV xin bỏ trễ · việc quá hạn · bài share khả nghi */
import { api } from '../api.js';
import { nameOf, staffById } from '../state.js';
import { esc, sheet, toast, errMsg, vnHM, dm, zoom, confirmBox } from '../ui.js';
import { stateOf } from '../jobs.js';
import { go } from '../app.js';

const ten = id => staffById(id)?.ten || nameOf(id) || id || '?';   // họ tên đầy đủ để biết rõ ai nộp
const phut = j => Math.max(1, Math.round((new Date(j.done_at) - new Date(j.due_at)) / 60e3));
const phutTxt = m => m >= 60 ? Math.floor(m / 60) + ' giờ ' + (m % 60 ? m % 60 + ' phút' : '') : m + ' phút';

/* gom các mục cần duyệt (mỗi việc chung ca chỉ 1 dòng) */
export function gom(today, can, bai) {
  const it = [], seen = new Set();
  for (const j of can || []) { const k = j.grp || j.id; if (seen.has(k)) continue; seen.add(k);
    if (j.ai_status === 'bad' && j.status === 'done') it.push({ k: 'ai', j });
    else if (j.xin_mien && !j.xin_kq) it.push({ k: 'xin', j }); }
  const g = {}; const sg = new Set();
  for (const j of today || []) { if (j.status === 'off' || stateOf(j).k !== 'over') continue;
    if (j.grp) { if (sg.has(j.grp)) continue; sg.add(j.grp); }
    (g[(j.template_id || j.title) + '|' + j.due_at] ||= []).push(j); }
  Object.values(g).forEach(L => it.push({ k: 'qh', L, j: L[0] }));
  (bai || []).filter(b => b.status === 'giu').forEach(b => it.push({ k: 'bai', b }));
  return it;
}
const qhNames = (x, today) => x.j.grp ? (today || []).filter(j => j.grp === x.j.grp).map(j => ten(j.staff_id)) : x.L.map(j => ten(j.staff_id));

export function inboxHTML(it, today) {
  if (!it.length) return `<section class="inbox none">✅ Không có việc cần duyệt</section>`;
  const row = (x, i) => {
    if (x.k === 'ai') return [i, '🤖', 'a', `<b>${esc(x.j.title)}</b> · ${esc(ten(x.j.done_by))}`, 'AI: ' + esc(x.j.ai_note || 'báo cáo bất thường')];
    if (x.k === 'xin') return [i, '⏰', 'x', `<b>${esc(x.j.title)}</b> · ${esc(ten(x.j.done_by || x.j.staff_id))}`, `Nộp trễ ${phutTxt(phut(x.j))} · xin bỏ trễ: "${esc(x.j.xin_mien)}"`];
    if (x.k === 'qh') return [i, '⛔', 'q', `<b>${esc(x.j.title)}</b> · ${esc(qhNames(x, today).join(', '))}`, `Quá hạn ${vnHM(x.j.due_at)} · chưa nộp`];
    return [i, '📣', 'b', '<b>Bài share khả nghi</b>', esc(x.b.ly_do || x.b.t || '')];
  };
  const nAI = it.filter(x => x.k === 'ai').length, nQH = it.filter(x => x.k === 'qh').length;
  const bk = (nQH > 1 ? `<button class="ib-bk" data-bulk="nhac">🔔 Nhắc hết ${nQH} việc quá hạn</button>` : '') + (nAI > 1 ? `<button class="ib-bk" data-bulk="aiok">✅ Cho qua hết ${nAI} mục AI</button>` : '');
  return `<section class="inbox"><div class="ib-h">🔔 Cần anh duyệt <b>${it.length}</b></div>${bk ? `<div class="ib-bks">${bk}</div>` : ''}${it.slice(0, 8).map(x => { const [i, ic, c, t, s] = row(x, it.indexOf(x));
    return `<button class="ib-r" data-dv="${i}"><span class="ib-ic ${c}">${ic}</span><span class="ib-tx">${t}<small>${s}</small></span><b class="ib-go">›</b></button>`; }).join('')}
    ${it.length > 8 ? `<button class="ib-r more" data-dv="8"><span class="ib-tx c">Xem thêm ${it.length - 8} mục ›</span></button>` : ''}</section>`;
}

/* màn duyệt: lỗi là gì + nút xử lý, xong tự sang mục kế */
export function duyetSheet(it, i, today, after) {
  let n = 0; const left = [...it];
  const sh = sheet('', { title: '', onClose: () => { if (n) after && after(); } });
  const head = sh.el.parentElement.querySelector('.sheet-h b');
  const draw = () => {
    if (!left.length) { sh.el.innerHTML = '<div class="empty">✅ Đã duyệt hết</div>'; head.textContent = '🔔 Cần anh duyệt'; return setTimeout(sh.close, 700); }
    i = Math.min(i, left.length - 1); const x = left[i], j = x.j;
    head.textContent = `🔔 Cần anh duyệt · ${i + 1}/${left.length}`;
    if (x.k === 'bai') { sh.close(); return go('bai'); }
    const anh = (j.photos || []).map(p => p.v ? `<a class="th-clip" href="${esc(p.u)}" target="_blank" rel="noopener">🎬 Clip</a>` : `<img src="${esc(p.u)}" data-z="${esc(p.u)}" alt="ảnh">`).join('');
    const tt = `<div class="dv-t"><b>${esc(j.icon || '📌')} ${esc(j.title)}</b><small>${dm(j.day)} · hạn ${vnHM(j.due_at)}</small></div>`;
    let h = '';
    if (x.k === 'ai') h = tt + `<div class="dv-who">👤 Người nộp: <b>${esc(ten(j.done_by || j.staff_id))}</b> · nộp ${vnHM(j.done_at)} · ${j.late ? '<b class="mid-t">trễ ' + phutTxt(phut(j)) + '</b>' : 'đúng hạn'}</div>
      <div class="dv-why"><b>🤖 AI thấy lỗi:</b> ${esc(j.ai_note || '(không ghi lý do)')}</div>${anh ? `<div class="thumbs">${anh}</div>` : '<div class="mut sm">Không có ảnh.</div>'}
      ${j.done_note ? `<div class="dv-note">📝 NV ghi: "${esc(j.done_note)}"</div>` : ''}
      <div class="dv-a"><button class="btn" data-a="aiok">✅ Đúng, cho qua</button><button class="btn ghost danger" data-a="lai">↩️ Bắt nộp lại</button>
      ${j.late ? '' : '<button class="btn ghost" data-a="tre">⏰ Tính trễ</button>'}<button class="btn ghost" data-a="nhan">💬 Nhắn NV</button></div>
      <div class="dv-hoc"><b>🧠 Dạy AI cho việc này</b><textarea rows="2" id="dvhoc" placeholder="VD: Việc này nộp ảnh biên bản kiểm quỹ có ghi giao dịch lỗi là đúng, không báo lỗi."></textarea>
        <div class="dv-hr"><small class="mut">Lưu khi anh bấm Cho qua / Bắt nộp lại, hoặc bấm Lưu.</small><button class="btn sm ghost" data-a="hoc">💾 Lưu lời dạy</button></div><div class="dv-hl" data-hl="${esc(j.title)}"></div></div>
      <p class="mut sm">"Cho qua" → AI ghi nhớ, lần sau không báo lỗi tương tự ở việc này.</p>`;
    if (x.k === 'xin') h = tt + `<div class="dv-who">👤 Người nộp: <b>${esc(ten(j.done_by || j.staff_id))}</b> · nộp ${vnHM(j.done_at)} · <b class="mid-t">trễ ${phutTxt(phut(j))}</b></div>
      <div class="dv-why x"><b>🙏 Lý do xin bỏ trễ:</b> ${esc(j.xin_mien)}</div>${anh ? `<div class="thumbs">${anh}</div>` : ''}
      <div class="dv-a"><button class="btn" data-a="mok">✅ Đồng ý bỏ trễ</button><button class="btn ghost danger" data-a="mno">✖ Vẫn tính trễ</button><button class="btn ghost" data-a="nhan">💬 Nhắn NV</button></div>`;
    if (x.k === 'qh') { const ds = qhNames(x, today);
      h = tt + `<div class="dv-why"><b>⛔ Quá hạn ${vnHM(j.due_at)}, chưa nộp:</b> ${esc(ds.join(', '))}</div>
      <div class="dv-a"><button class="btn" data-a="nhac">🔔 Nhắc lại</button><button class="btn ghost" data-a="gh">⏩ Gia hạn</button><button class="btn ghost danger" data-a="mien">🚫 Không tính trễ</button><button class="btn ghost" data-a="nhan">💬 Nhắn NV</button></div>
      <div class="dv-gh" hidden><button class="btn ghost sm" data-gh="30">+30 phút</button><button class="btn ghost sm" data-gh="60">+1 giờ</button><button class="btn ghost sm" data-gh="120">+2 giờ</button><input type="time" class="dv-tm"><button class="btn sm" data-gh="tm">Lưu</button></div>`; }
    h += `<div class="dv-nh" hidden><textarea rows="2" placeholder="Nội dung nhắn ${esc(x.k === 'qh' ? 'các bạn' : ten(j.done_by || j.staff_id))}…"></textarea><button class="btn sm" data-a="gui">Gửi thông báo</button></div>`;
    if (left.length > 1) h += `<button class="btn ghost wide" data-a="ke">Bỏ qua, xem mục kế ›</button>`;
    sh.el.innerHTML = h; if (x.k === 'ai') veHoc(sh.el, j.title);
  };
  const ids = x => x.k === 'qh' ? (x.j.grp ? [x.j] : x.L) : [x.j];
  const to = x => x.k === 'qh' ? (x.j.grp ? null : x.L.map(j => j.staff_id)) : [x.j.done_by || x.j.staff_id];
  const xong = msg => { sh.clean(); toast(msg, 'ok'); n++; left.splice(i, 1); draw(); };
  sh.el.addEventListener('click', async e => {
    const z = e.target.closest('[data-z]'); if (z) return zoom(z.dataset.z);
    const x = left[i]; if (!x) return; const j = x.j;
    const gh = e.target.closest('[data-gh]');
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a && !gh) return;
    const btn = e.target.closest('button'); btn.disabled = true;
    try {
      if (gh) { const v = gh.dataset.gh; let due;
        if (v === 'tm') { const t = sh.el.querySelector('.dv-tm').value; if (!t) { btn.disabled = false; return toast('Chọn giờ'); } due = new Date(j.day + 'T' + t + ':00+07:00'); }
        else due = new Date(Math.max(Date.now(), new Date(j.due_at).getTime()) + +v * 60e3);
        for (const y of ids(x)) await api.updateJob(y.id, { due_at: due.toISOString(), remind_at: null, overdue_at: null }, y.grp);
        return xong('Đã gia hạn đến ' + vnHM(due.toISOString())); }
      if (a === 'ke') { i = (i + 1) % left.length; return draw(); }
      if (a === 'gh') { sh.el.querySelector('.dv-gh').hidden = false; btn.disabled = false; return; }
      if (a === 'nhan') { const b = sh.el.querySelector('.dv-nh'); b.hidden = false; b.querySelector('textarea').focus(); btn.disabled = false; return; }
      if (a === 'gui') { const t = sh.el.querySelector('.dv-nh textarea').value.trim(); if (!t) { btn.disabled = false; return toast('Nhập nội dung'); }
        let dst = to(x); if (!dst) dst = (today || []).filter(y => y.grp === j.grp).map(y => y.staff_id);
        const r = await api.nhan(dst, '💬 Quản lý: ' + j.title, t, './#home'); toast(`Đã gửi ${r?.people ?? dst.length} người`, 'ok'); btn.disabled = false; sh.el.querySelector('.dv-nh').hidden = true; sh.el.querySelector('.dv-nh textarea').value = ''; sh.clean(); return; }
      if (a === 'hoc') { if (!await luuHoc(sh.el, j)) { btn.disabled = false; return toast('Nhập lời dạy trước'); } btn.disabled = false; toast('Đã dạy AI ✓', 'ok'); sh.el.querySelector('#dvhoc').value = ''; return veHoc(sh.el, j.title); }
      if (a === 'tathoc') { await api.nhoSet(+btn.dataset.id, { active: btn.dataset.on !== '1' }); btn.disabled = false; return veHoc(sh.el, j.title); }
      if (a === 'aiok' || a === 'lai') await luuHoc(sh.el, j);
      if (a === 'aiok') { await api.updateJob(j.id, { ai_status: 'ok_ql' }, j.grp); return xong('Đã cho qua · AI sẽ học'); }
      if (a === 'lai') { await api.updateJob(j.id, { status: 'todo', off_reason: null, done_at: null, done_by: null, late: false, photos: [], remind_at: null, overdue_at: null, pushed_at: null, ai_status: null, ai_note: null, ai_tries: 0, ai_pushed_at: null,
          due_at: new Date(Math.max(Date.now() + 3600e3, new Date(j.due_at).getTime())).toISOString() }, j.grp);
        await api.nhan([j.done_by || j.staff_id], '↩️ Nộp lại: ' + j.title, 'Quản lý yêu cầu nộp lại: ' + (j.ai_note || ''), './#home').catch(() => {});
        return xong('Đã yêu cầu nộp lại (hạn thêm 1 giờ)'); }
      if (a === 'tre') { await api.updateJob(j.id, { ai_status: 'ql_tre', late: true }, j.grp); return xong('Đã tính trễ'); }
      if (a === 'mok' || a === 'mno') { await api.mienDuyet(j.id, a === 'mok'); return xong(a === 'mok' ? 'Đã bỏ trễ' : 'Vẫn tính trễ'); }
      if (a === 'nhac') { let dst = to(x); if (!dst) dst = (today || []).filter(y => y.grp === j.grp).map(y => y.staff_id);
        await api.nhan(dst, '⏰ Nhắc: ' + j.title, `Đã quá hạn ${vnHM(j.due_at)} – bấm để nộp ngay`, './#home'); toast('Đã nhắc ' + dst.length + ' người', 'ok'); btn.disabled = false; return; }
      if (a === 'mien') { if (!await confirmBox('Bỏ việc này, không tính trễ cho ' + ids(x).length + ' lượt?', 'Không tính trễ')) { btn.disabled = false; return; } for (const y of ids(x)) await api.updateJob(y.id, { status: 'off', off_reason: 'QL miễn trễ' }, y.grp); return xong('Đã miễn, không tính trễ'); }
    } catch (err) { toast(errMsg(err), 'err'); btn.disabled = false; }
  });
  draw(); return sh;
}

/* duyệt hàng loạt từ khung Cần anh duyệt: nhắc hết việc quá hạn · cho qua hết mục AI báo lỗi */
export async function bulk(kind, it, today, after) {
  try {
    if (kind === 'nhac') { const L = it.filter(x => x.k === 'qh'); let n = 0;
      if (!await confirmBox(`Gửi nhắc cho người chưa nộp ở ${L.length} việc quá hạn?`, 'Nhắc hết')) return;
      for (const x of L) { const dst = x.j.grp ? (today || []).filter(y => y.grp === x.j.grp).map(y => y.staff_id) : x.L.map(j => j.staff_id);
        await api.nhan(dst, '⏰ Nhắc: ' + x.j.title, `Đã quá hạn ${vnHM(x.j.due_at)} – bấm để nộp ngay`, './#home'); n += dst.length; }
      return toast(`Đã nhắc ${L.length} việc · ${n} lượt`, 'ok'); }
    if (kind === 'aiok') { const L = it.filter(x => x.k === 'ai');
      if (!await confirmBox(`Cho qua cả ${L.length} báo cáo AI đang báo lỗi? (nên mở xem ảnh trước nếu chưa chắc)`, 'Cho qua hết')) return;
      for (const x of L) await api.updateJob(x.j.id, { ai_status: 'ok_ql' }, x.j.grp);
      toast(`Đã cho qua ${L.length} mục · AI sẽ học`, 'ok'); after && after(); }
  } catch (e) { toast(errMsg(e), 'err'); }
}

/* 🧠 lời dạy AI kiểm ảnh theo từng việc: lưu vào ai_nho (loai kiem_anh) với tiền tố [Việc: …] – máy chủ đưa vào lời nhắc khi AI soát ảnh */
const TIEN = t => `[Việc: ${t}]`;
async function luuHoc(el, j) { const t = el.querySelector('#dvhoc')?.value.trim(); if (!t) return false; await api.nhoAdd(`${TIEN(j.title)} ${t}`, 'kiem_anh'); return true; }
async function veHoc(el, title) {
  const box = el.querySelector('.dv-hl'); if (!box) return;
  try { const L = (await api.nhoList()).filter(x => x.loai === 'kiem_anh' && String(x.noi_dung || '').startsWith(TIEN(title)));
    box.innerHTML = L.length ? `<small class="mut">Đã dạy cho việc này (${L.length}):</small>` + L.map(x => `<div class="dv-hi ${x.active ? '' : 'tat'}"><span>${esc(String(x.noi_dung).slice(TIEN(title).length).trim())}</span><button class="btn sm ghost" data-a="tathoc" data-id="${x.id}" data-on="${x.active ? 1 : ''}">${x.active ? 'Tắt' : 'Bật lại'}</button></div>`).join('') : '';
  } catch (e) { box.innerHTML = ''; }
}
