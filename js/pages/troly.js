/* ✨ Trợ lý AI của QL: nhắn / dán tin / ảnh → AI đề xuất (giao việc, đặt nhắc, sửa việc cố định, trả lời số liệu) → QL bấm ✅ mới làm */
import { api } from '../api.js';
import { S, lk, workers, nameOf } from '../state.js';
import { esc, sheet, toast, errMsg, compress } from '../ui.js';
import { trungMau } from '../jobs.js';

const HK = 'dmx4543-aiHist';
let HIST = (() => { try { return JSON.parse(localStorage.getItem(HK) || '[]') || []; } catch (e) { return []; } })();   // hội thoại – lưu trên máy, mở lại app vẫn còn
const luuHist = () => { try { HIST = HIST.slice(-80); localStorage.setItem(HK, JSON.stringify(HIST.map(h => ({ r: h.r, t: h.t, html: String(h.html || '').replace(/<img[^>]*src="blob:[^"]*"[^>]*>/g, '🖼️ ') })))); } catch (e) { } };
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const CHIPS = [['📋 Giao việc', 'Giao việc: '], ['🔔 Nhắc cả siêu thị', 'Nhắc cả siêu thị lúc '], ['👥 Ai đang làm', 'Hôm nay ai ca sáng, ai ca chiều, ai còn việc quá hạn?'], ['📊 Hỏi số', 'Hôm nay ']];

export function aiBox() {
  return `<section class="aib"><div class="aib-t">✨ Trợ lý AI <small>giao việc · nhắc · duyệt ảnh · hỏi lịch, số, ai trễ</small><button class="aib-hoc" data-ls>🕘 Lịch sử</button><button class="aib-hoc" data-hoc>🧠 Đã học</button></div>
    <div class="aib-in"><textarea rows="1" class="aib-x" placeholder="Nhắn việc cần giao, hỏi số…"></textarea>
    <label class="aib-b ph" title="Gửi ảnh">📷<input type="file" accept="image/*" hidden></label>${SR ? '<button class="aib-b mic" title="Nói">🎤</button>' : ''}<button class="aib-b go" title="Gửi">➤</button></div>
    <div class="aib-c">${CHIPS.map(([t, p]) => `<button data-chip="${esc(p)}">${t}</button>`).join('')}</div></section>`;
}

/* gắn sự kiện cho ô trên Bàn điều hành */
export function aiBind(root, after) {
  api.templates().then(t => { S.tpls = t; }).catch(() => {});
  const box = root.querySelector('.aib'); if (!box) return;
  const x = box.querySelector('.aib-x');
  const grow = () => { x.style.height = 'auto'; x.style.height = Math.min(140, x.scrollHeight) + 'px'; }; x.addEventListener('input', grow); x.addEventListener('focus', () => box.classList.add('open'));
  box.addEventListener('click', e => {
    if (e.target.closest('[data-hoc]')) return hocSheet();
    if (e.target.closest('[data-ls]')) return lsSheet();
    const c = e.target.closest('[data-chip]'); if (c) { x.value = c.dataset.chip; x.focus(); grow(); return; }
    if (e.target.closest('.go')) { const t = x.value.trim(); if (!t) return x.focus(); x.value = ''; grow(); chat(t, null, after); }
    if (e.target.closest('.mic')) mic(x, grow, e.target.closest('.mic'));
  });
  box.querySelector('input[type=file]').addEventListener('change', async ev => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    const t = x.value.trim(); x.value = ''; grow(); chat(t, f, after); });
}

function mic(x, grow, b) {
  if (!SR) return; const r = new SR(); r.lang = 'vi-VN'; r.interimResults = true; b.classList.add('on');
  const goc = x.value ? x.value + ' ' : '';
  r.onresult = e => { x.value = goc + [...e.results].map(z => z[0].transcript).join(' '); grow(); };
  r.onend = r.onerror = () => b.classList.remove('on'); r.start();
}

const ctxSo = () => { try { const c = lk(); if (!c) return '';
  const r1 = v => Math.round((+v || 0) * 10) / 10;
  return JSON.stringify({ den_ngay: c.s.den, sieu_thi: { dt_luy_ke_tr: r1(c.st.dt), target_tr: r1(c.st.tg), du_kien_pct: r1(c.st.p), can_moi_ngay_tr: r1(c.st.can) },
    mon_thi_dua: c.rows.filter(r => r.has).map(r => [r.n, r1(r.th), r1(r.tgN), r1(r.dk) + '%']),
    nhan_vien: c.nv.map(n => ({ ten: n.ten, dt_tr: r1(n.dt), du_kien_pct: r1(n.p), mon_ve_dich: n.somon, loc_nuoc_pct: r1(n.mln) })) }); } catch (e) { return ''; } };

const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
const allIds = () => workers().map(s => s.id);
const who = a => a === 'all' || !Array.isArray(a) || !a.length ? 'Cả siêu thị' : a.map(id => id === S.me.id ? 'Anh' : String(nameOf(id) || id).split(' ').pop()).join(', ');
const ngay = d => { const [y, m, dd] = String(d).split('-'); const w = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(d + 'T12:00:00+07:00').getDay()]; return `${w} ${dd}/${m}`; };
const luc = s => { const [d, t] = String(s).split('T'); return `${(t || '').slice(0, 5)} ${ngay(d)}`; };


/* AI trả "who" là danh sách mã NV / 'all' / 'nv', "ca" là sang/chieu (hoặc slots) → cột who + staff_ids + slots của việc cố định */
const CA = { sang: [1, 2], chieu: [4, 5, 6], toi: [5, 6] };
function nguoiCa(v) {
  const ds = Array.isArray(v.who) ? v.who.map(String).filter(id => S.staff.some(s => s.id === id && s.active !== false)) : [];
  const pg = ds.some(id => S.staff.find(s => s.id === id)?.role === 'pg');
  let sl = Array.isArray(v.slots) && v.slots.length ? v.slots.map(Number).filter(n => n >= 1 && n <= 6) : CA[v.ca] || null;
  if (!sl && v.ca !== 'moi') { const t = (v.title || '') + ' ' + (v.note || ''); sl = /ca s[aá]ng/i.test(t) ? CA.sang : /ca chi[eề]u/i.test(t) ? CA.chieu : null; }
  return { who: v.who === 'all' || pg ? 'all' : 'nv', staff_ids: ds.length ? ds : null, slots: sl && sl.length ? sl : null };
}
const caTxt = sl => !sl ? '' : sl.join() === '1,2' ? ' · chỉ ai có ca sáng' : sl.join() === '4,5,6' ? ' · chỉ ai có ca chiều' : ' · ca ' + sl.join(',');

let SH = null, LAST_HOI = '';
async function chat(text, file, after) {
  if (!SH || !document.body.contains(SH.el)) {
    SH = sheet(`<div class="aic"></div><div class="aic-f"><textarea rows="1" placeholder="Nhắn thêm để sửa…"></textarea><label class="aib-b ph">📷<input type="file" accept="image/*" hidden></label><button class="aib-b go">➤</button></div>
      <div class="mut sm c">AI chỉ làm khi anh bấm ✅ · tự nhớ điều anh dạy · <a href="#" data-hoc>🧠 Đã học & 📮 chờ nâng cấp</a> · <a href="#" data-ls>🕘 Lịch sử chat</a></div>`, { title: '✨ Trợ lý AI' });
    SH.el.addEventListener('click', e => { if (e.target.closest('[data-hoc]')) { e.preventDefault(); hocSheet(); } });
    const f = SH.el.querySelector('.aic-f'), x = f.querySelector('textarea');
    f.querySelector('.go').onclick = () => { const t = x.value.trim(); if (t) { x.value = ''; chat(t, null, after); } };
    f.querySelector('input').onchange = ev => { const g = ev.target.files[0]; ev.target.value = ''; if (g) { const t = x.value.trim(); x.value = ''; chat(t, g, after); } };
    if (HIST.length) { const b0 = SH.el.querySelector('.aic'); b0.insertAdjacentHTML('beforeend', `<div class="aic-cu">${HIST.filter(h => h.html).slice(-30).map(h => `<div class="${h.r === 'me' ? 'aic-me' : 'aic-bot'}">${h.html}</div>`).join('')}<div class="aic-sep">— tin cũ ở trên · <a href="#" data-lsxoa>xoá trên máy</a> —</div></div>`); }
    SH.el.addEventListener('click', e => { if (e.target.closest('[data-lsxoa]')) { e.preventDefault(); HIST = []; luuHist(); SH.el.querySelector('.aic-cu')?.remove(); } if (e.target.closest('[data-ls]')) { e.preventDefault(); lsSheet(); } });
  }
  LAST_HOI = text; const img = file ? URL.createObjectURL(file) : '';
  add('me', `${img ? `<img src="${img}" class="aic-img" alt="">` : ''}${esc(text).replace(/\n/g, '<br>')}`, text);
  const wait = add('bot', '<span class="dots"><i></i><i></i><i></i></span>');
  try {
    let im = null; if (file) im = { m: 'image/jpeg', b: await b64(await compress(file, 1600, 0.85)) };
    const r = await api.aiLenh({ text, img: im, hist: HIST.map(h => ({ r: h.r, t: h.t })).slice(-6), ctx: ctxSo() }, i => { if (i === 8) wait.innerHTML = '<span class="dots"><i></i><i></i><i></i></span> <small class="mut">AI đang soạn, anh chờ chút nhé…</small>'; });
    wait.remove(); show(r, after);
  } catch (e) { wait.remove(); add('bot', '⚠️ ' + esc(errMsg(e))); }
}
function add(r, html, t) {
  const box = SH.el.querySelector('.aic'); const d = document.createElement('div'); d.className = r === 'me' ? 'aic-me' : 'aic-bot'; d.innerHTML = html; box.appendChild(d);
  if (t !== undefined) { HIST.push({ r, t, html }); luuHist(); } d.scrollIntoView({ block: 'end', behavior: 'smooth' }); return d;
}

function show(r, after) {
  const A = [...(r.viec || []).map(v => ({ k: 'viec', v })), ...(r.nhac || []).map(v => ({ k: 'nhac', v })), ...(r.sua_mau || []).map(v => ({ k: 'sua', v })), ...(r.mau_moi || []).map(v => ({ k: 'moi', v })), ...(r.ho_so || []).map(v => ({ k: 'hs', v })), ...(r.huy_viec || []).map(v => ({ k: 'huy', v })), ...(r.gia_han || []).map(v => ({ k: 'gh', v })), ...(r.duyet_anh || []).map(v => ({ k: 'da', v })), ...(r.ghi_nho || []).map(v => ({ k: 'nho', v })), ...(r.nang_cap?.mo_ta ? [{ k: 'yc', v: r.nang_cap }] : [])];
  const tuNho = (r.da_nho || []).filter(x => x && x.noi_dung), tuYc = r.da_yc?.mo_ta ? r.da_yc : null;
  const tx = (r.tra_loi || '') + (r.hoi_lai ? (r.tra_loi ? '\n' : '') + '❓ ' + r.hoi_lai : '');
  HIST.push({ r: 'bot', t: tx + (A.length ? ' [đề xuất: ' + JSON.stringify(A.map(a => a.v)).slice(0, 1200) + ']' : ''), html: tx ? `<div>${esc(tx).replace(/\n/g, '<br>')}</div>` + (A.length ? `<div class="mut sm">${A.length} đề xuất</div>` : '') : '' }); luuHist();
  const item = (a, i) => { const v = a.v;
    if (a.k === 'viec') return `<label class="pv"><input type="checkbox" checked data-i="${i}"><span><b>${esc(v.icon || '📌')} ${esc(v.title)}</b>
      <small>👥 ${esc(who(v.ai))} · ${ngay(v.day)} · ${esc(v.open_hm || '00:00')}–${esc(v.due_hm || '')} · ${v.proof === 'tick' ? 'bấm xong' : 'nộp ảnh'}</small>${v.note ? `<small>📝 ${esc(v.note)}</small>` : ''}${(x => x.length ? `<small class="low-t">⚠️ Gần giống việc cố định: ${x.map(y => esc(y.title)).join(', ')}. Bỏ tick nếu trùng.</small>` : '')(trungMau(v.title, S.tpls))}</span></label>`;
    if (a.k === 'nhac') return `<label class="pv nh"><input type="checkbox" checked data-i="${i}"><span><b>🔔 ${esc(luc(v.at))}</b><small>${esc(who(v.ai))}: ${esc(v.title)}${v.body ? ' – ' + esc(v.body) : ''}</small></span></label>`;
    if (a.k === 'sua') { const t = (S.tpls || []).find(x => x.id === v.id), doi = ['title', 'open_hm', 'due_hm', 'ca', 'slots', 'dows'].some(k => v[k]) || typeof v.active === 'boolean' || Array.isArray(v.who) || v.who === 'all' || v.who === 'nv';
      if (!t || v.khong_thay || !doi) return `<label class="pv low"><input type="checkbox" disabled data-i="${i}"><span><b>⚠️ ${!t || v.khong_thay ? `AI chọn sai việc cố định (#${esc(v.id)} không có)` : `Sửa #${v.id} · ${esc(t.title)}: AI chưa ghi thay đổi gì`}</b><small>Bấm ✏️ Sửa để chỉnh tay, hoặc nhắn lại rõ tên việc.</small></span></label>`;
      return `<label class="pv"><input type="checkbox" checked data-i="${i}"><span><b>⚙️ Sửa việc cố định #${v.id}${t ? ' · ' + esc(t.title) : ''}</b>${v.sai_id ? `<small class="mut">AI ghi nhầm #${esc(v.sai_id)}, đã dò đúng theo tên việc</small>` : ''}
      <small>${[v.title && 'tên → ' + esc(v.title), v.open_hm && 'mở ' + esc(v.open_hm), v.due_hm && 'hạn ' + esc(v.due_hm), v.active === false && 'TẮT', v.active === true && 'BẬT', Array.isArray(v.who) && '👥 ' + esc(who(v.who)), (v.ca || v.slots) && caTxt(nguoiCa(v).slots).slice(3)].filter(Boolean).join(' · ')}${v.ly_do ? ' · ' + esc(v.ly_do) : ''}</small></span></label>`; }
    if (a.k === 'hs') return `<label class="pv"><input type="checkbox" checked data-i="${i}"><span><b>👤 Hồ sơ: ${esc(nameOf(v.staff_id) || v.staff_id)}</b>
      <small>${[v.ngay_sinh && '🎂 ' + esc(String(v.ngay_sinh).split('-').reverse().join('/')), v.sdt && '📞 ' + esc(v.sdt), v.email && '✉️ ' + esc(v.email)].filter(Boolean).join(' · ')}</small></span></label>`;
    if (a.k === 'gh') return `<label class="pv"><input type="checkbox" checked data-i="${i}"><span><b>⏩ Gia hạn việc có chữ "${esc(v.tim)}"</b><small>${esc(who(v.ai))} · ${ngay(v.ngay)} · hạn mới ${esc(v.due_hm)}</small></span></label>`;
    if (a.k === 'da') return `<label class="pv"><input type="checkbox" checked data-i="${i}"><span><b>${v.kq === 'lam_lai' ? '↩️ Bắt nộp lại' : '✅ Cho qua (AI báo nhầm)'}: "${esc(v.tim)}"</b><small>${esc(who(v.ai))}${v.ngay ? ' · ' + ngay(v.ngay) : ''}${v.ly_do ? ' · ' + esc(v.ly_do) : ''}</small></span></label>`;
    if (a.k === 'nho') return `<label class="pv nh"><input type="checkbox" checked data-i="${i}"><span><b>🧠 Ghi nhớ cho lần sau</b><small>${esc(v.noi_dung)}</small></span></label>`;
    if (a.k === 'yc') return `<label class="pv nh"><input type="checkbox" checked data-i="${i}"><span><b>📮 Gửi yêu cầu nâng cấp cho Claude</b><small>${esc(v.mo_ta)}</small></span></label>`;
    if (a.k === 'huy') return `<label class="pv"><input type="checkbox" checked data-i="${i}"><span><b>🚫 Huỷ việc có chữ "${esc(v.tim)}"</b>
      <small>${esc(who(v.ai))} · ${ngay(v.tu)}${v.den && v.den !== v.tu ? ' → ' + ngay(v.den) : ''} · chỉ việc chưa làm${v.ly_do ? ' · ' + esc(v.ly_do) : ''}</small></span></label>`;
    return `<label class="pv"><input type="checkbox" checked data-i="${i}"><span><b>🔁 Việc cố định mới: ${esc(v.icon || '')} ${esc(v.title)}</b>
      <small>${(v.dows || []).map(d => d === 7 ? 'CN' : 'T' + (d + 1)).join(', ')} · ${esc(v.open_hm || '')}–${esc(v.due_hm || '')} · ${(g => (g.staff_ids ? '👥 ' + esc(who(g.staff_ids)) : g.who === 'all' ? 'NV + PG' : 'Tất cả NV') + caTxt(g.slots))(nguoiCa(v))}</small></span></label>`; };
  const tuH = (tuNho.length || tuYc) ? `<div class="aic-tu">${tuNho.map(x => `<div class="tu-i" data-nid="${x.id}">🧠 <span><b>Đã tự nhớ${({ kiem_anh: ' (kiểm ảnh)', dang_bai: ' (đăng bài)', ten_cam: ' (tên shop khác – chặn tự đăng)' })[x.loai] || ''}:</b> ${esc(x.noi_dung)}</span><button class="btn ghost sm" data-bonho="${x.id}">Bỏ</button></div>`).join('')}${tuYc ? `<div class="tu-i">📮 <span><b>Đã gửi Claude nâng cấp:</b> ${esc(tuYc.mo_ta)}</span></div>` : ''}</div>` : '';
  const d = add('bot', `${tx ? `<div>${esc(tx).replace(/\n/g, '<br>')}</div>` : ''}${tuH}${A.length ? `<div class="pvs">${A.map(item).join('')}</div>
    <div class="aic-a"><button class="btn sm" data-ok ${A.some(a => !(a.k === 'sua' && (!(S.tpls || []).some(x => x.id === a.v.id) || a.v.khong_thay))) ? '' : 'disabled'}>✅ Làm ${A.length > 1 ? 'các mục đã chọn' : ''}</button><button class="btn ghost sm" data-ed>✏️ Sửa</button><button class="btn ghost sm danger" data-no>✖ Huỷ</button></div>` : ''}`);
  d.addEventListener('click', async e => {
    const bn = e.target.closest('[data-bonho]'); if (bn) { try { await api.nhoSet(+bn.dataset.bonho, { active: false }); bn.closest('.tu-i').innerHTML = '<span class="mut">Đã bỏ điều vừa nhớ.</span>'; api.aiLam(r._id, { bo_nho: true }).catch(() => {}); } catch (err) { toast(errMsg(err), 'err'); } return; }
    if (!A.length) return;
    if (e.target.closest('[data-no]')) { d.querySelector('.aic-a').outerHTML = '<div class="mut sm">Đã huỷ.</div>'; api.aiLam(r._id, { huy: true, de_xuat: A.map(a => a.k) }).catch(() => {}); return; }
    if (e.target.closest('[data-ed]')) { api.aiLam(r._id, { sua: true }).catch(() => {}); suaTay(d, A); return; }
    const pc = e.target.closest('[data-pc]'); if (pc) { e.preventDefault(); pc.classList.toggle('on'); return; }
    const ok = e.target.closest('[data-ok]'); if (!ok) return; ok.disabled = true; ok.textContent = 'Đang làm…';
    layTay(d, A);
    const chon = [...d.querySelectorAll('input[data-i]')].filter(c => c.checked).map(c => A[+c.dataset.i]); const kq = [];
    for (const a of chon) { const v = a.v;
      try {
        if (a.k === 'viec') { const ids = v.ai === 'all' || !Array.isArray(v.ai) || !v.ai.length ? allIds() : v.ai; const ph = v.proof !== 'tick';
          await api.assign({ title: v.title, icon: v.icon || '📌', cat: 'khac', staff: ids, days: [v.day], open_hm: v.open_hm || '00:00', due_hm: v.due_hm || '21:30', proof: ph ? 'photo' : 'tick', min_photos: ph ? 1 : 0, max_photos: ph ? 5 : 0, note: v.note || null });
          kq.push('✅ Giao: ' + v.title); }
        if (a.k === 'nhac') { const at = new Date(String(v.at).slice(0, 16) + ':00+07:00'), to = v.ai === 'all' || !Array.isArray(v.ai) || !v.ai.length ? 'all' : v.ai;
          if (isNaN(at) || at.getTime() < Date.now() + 3 * 60e3) { const r = await api.nhan(to, '🔔 ' + v.title, v.body || '', './#home'); kq.push(`🔔 Đã gửi ngay tới ${r?.people ?? ''} người: ${v.title}`); }
          else { await api.nhacAdd([{ at: at.toISOString(), staff_ids: to === 'all' ? null : to, title: v.title, body: v.body || null }]); kq.push('⏰ Hẹn nhắc ' + luc(v.at) + ': ' + v.title); } }
        if (a.k === 'hs') { const p = { staff_id: v.staff_id }; if (v.ngay_sinh) p.ngay_sinh = v.ngay_sinh; if (v.sdt) p.sdt = String(v.sdt).replace(/\s/g, ''); if (v.email) p.email = String(v.email).toLowerCase().trim();
          await api.hoSoSave(p); kq.push('👤 Đã cập nhật hồ sơ ' + (nameOf(v.staff_id) || v.staff_id)); }
        if (a.k === 'gh') { const n = await api.giaHan(v); kq.push(`⏩ Đã gia hạn ${n} việc "${v.tim}" đến ${v.due_hm}`); }
        if (a.k === 'nho') { await api.nhoAdd(v.noi_dung, v.loai); kq.push('🧠 Đã ghi nhớ: ' + v.noi_dung); }
        if (a.k === 'da') { const n = await api.duyetAnh(v); kq.push(n ? `${v.kq === 'lam_lai' ? '↩️ Đã bắt nộp lại' : '✅ Đã cho qua'} ${n} báo cáo "${v.tim}"${v.kq === 'lam_lai' ? '' : ' · AI kiểm ảnh đã học'}` : `⚠️ Không thấy báo cáo "${v.tim}" đang bị AI báo lỗi`); }
        if (a.k === 'yc') { await api.ycAdd(LAST_HOI, v.mo_ta); kq.push('📮 Đã gửi yêu cầu nâng cấp – Claude sẽ làm thêm'); }
        if (a.k === 'huy') { const n = await api.huyViec(v); kq.push(`🚫 Đã huỷ ${n} việc "${v.tim}"`); }
        if (a.k === 'sua') { const p = { id: v.id }; ['title', 'open_hm', 'due_hm'].forEach(k => v[k] && (p[k] = v[k])); if (Array.isArray(v.dows) && v.dows.length) p.dows = v.dows.map(Number); if (typeof v.active === 'boolean') p.active = v.active; if (v.who !== undefined || v.ca || v.slots) { const g = nguoiCa(v); if (Array.isArray(v.who) || v.who === 'all' || v.who === 'nv') { p.staff_ids = g.staff_ids; p.who = g.who; } if (v.ca || v.slots) p.slots = g.slots; }
          if (Object.keys(p).length < 2) throw new Error('chưa có gì để sửa');
          await api.saveTemplate(p); kq.push('⚙️ Đã sửa việc cố định #' + v.id); }
        if (a.k === 'moi') { const ph = v.proof !== 'tick';
          await api.saveTemplate({ title: v.title, icon: v.icon || '📌', cat: 'ca', ...nguoiCa(v), scope: 'each', nhom: v.nhom || 'Định kỳ tuần', dows: v.dows, open_hm: v.open_hm, due_hm: v.due_hm, proof: ph ? 'photo' : 'tick', min_photos: ph ? 1 : 0, max_photos: ph ? 3 : 0, note: v.note || null, active: true, sort: 900 });
          kq.push('🔁 Tạo việc cố định: ' + v.title); }
      } catch (err) { kq.push('⚠️ ' + (v.title || '') + ': ' + errMsg(err)); }
    }
    d.querySelector('.aic-a').outerHTML = `<div class="aic-kq">${kq.map(esc).join('<br>')}</div>`;
    const bo = A.filter(a => !chon.includes(a)).map(a => a.k);
    api.aiLam(r._id, { lam: chon.map(a => a.k), bo, loi: kq.filter(k => k.startsWith('⚠️')).length }).catch(() => {});
    d.querySelectorAll('input[data-i]').forEach(c => c.disabled = true);
    toast('Đã làm ' + kq.filter(k => !k.startsWith('⚠️')).length + '/' + chon.length + ' mục', 'ok'); after && after();
  });
}

/* 🧠 điều trợ lý đã học + 📮 yêu cầu chờ Claude nâng cấp */
export async function hocSheet() {
  const sh = sheet('<div class="loading"><i></i><i></i><i></i></div>', { title: '🧠 Trợ lý AI đã học' });
  const draw = async () => {
    const [N, Y] = await Promise.all([api.nhoList().catch(() => []), api.ycList().catch(() => [])]);
    const on = N.filter(x => x.active), moi = Y.filter(x => x.status === 'moi');
    const nhom = (l, tit) => l.length ? `<h3 class="hoc-h">${tit} · ${l.length}</h3><div class="hoc-l">${l.map(x => `<div class="hoc-i"><span>${x.nguon === 'tu_hoc' ? '🌙' : '🧠'} ${esc(x.noi_dung)}${x.nguon === 'tu_hoc' ? '<small>Tự học cuối ngày</small>' : ''}</span><button class="btn ghost sm" data-bo="${x.id}">Bỏ</button></div>`).join('')}</div>` : '';
    const tl = on.filter(x => !['kiem_anh', 'dang_bai', 'ten_cam'].includes(x.loai)), ka = on.filter(x => x.loai === 'kiem_anh'), db = on.filter(x => x.loai === 'dang_bai' || x.loai === 'ten_cam').map(x => x.loai === 'ten_cam' ? { ...x, noi_dung: '🚫 Tên shop khác – thấy là không tự đăng: ' + x.noi_dung } : x);
    sh.el.innerHTML = `<p class="mut sm">Trợ lý <b>tự nhớ</b> khi anh nhắn kiểu "từ nay…", "lần sau…", "nhớ là…" hoặc khi anh sửa lưng. 22h mỗi tối trợ lý tự xem lại cả ngày (đề xuất anh bỏ, ảnh AI báo nhầm) và học thêm (🌙). Điều nào sai anh bấm Bỏ.</p>
      ${nhom(tl, '✨ Trợ lý giao việc / trả lời')}${nhom(ka, '📷 AI kiểm ảnh báo cáo')}${nhom(db, '📣 Tự đăng bài fanpage / bài share')}${on.length ? '' : '<p class="mut">Chưa học điều nào.</p>'}
      <div class="hoc-add"><select id="hocl"><option value="tro_ly">Trợ lý</option><option value="kiem_anh">Kiểm ảnh</option><option value="dang_bai">Đăng bài</option><option value="ten_cam">Tên shop khác</option></select><input id="hocx" placeholder="Dạy thêm 1 điều (vd: giao vệ sinh thì hạn 9h)"><button class="btn sm" id="hocok">Thêm</button></div>
      <h3 class="hoc-h">📮 Chờ Claude nâng cấp · ${moi.length}</h3>
      <p class="mut sm">Việc trợ lý chưa làm được tự gửi vào đây. Lần sau anh mở chat với Claude, em đọc danh sách này và làm thêm chức năng.</p>
      <div class="hoc-l">${Y.filter(x => x.status !== 'bo').map(x => `<div class="hoc-i ${x.status}"><span>${x.status === 'xong' ? '✅' : '⏳'} ${esc(x.mo_ta)}${x.ghi_chu ? `<small>${esc(x.ghi_chu)}</small>` : ''}</span>${x.status === 'moi' ? `<button class="btn ghost sm" data-yb="${x.id}">Bỏ</button>` : ''}</div>`).join('') || '<p class="mut">Chưa có yêu cầu nào.</p>'}</div>`;
  };
  sh.el.addEventListener('click', async e => {
    try {
      const b = e.target.closest('[data-bo]'); if (b) { await api.nhoSet(+b.dataset.bo, { active: false }); toast('Đã bỏ', 'ok'); return draw(); }
      const y = e.target.closest('[data-yb]'); if (y) { await api.ycSet(+y.dataset.yb, { status: 'bo' }); return draw(); }
      if (e.target.id === 'hocok') { const t = sh.el.querySelector('#hocx').value.trim(); if (!t) return; await api.nhoAdd(t, sh.el.querySelector('#hocl').value); toast('Đã dạy thêm', 'ok'); return draw(); }
    } catch (err) { toast(errMsg(err), 'err'); }
  });
  draw().catch(err => sh.el.innerHTML = '<p class="mut">' + esc(errMsg(err)) + '</p>');
}

/* 🕘 Lịch sử chat với trợ lý (lưu trên máy chủ, mọi máy QL cùng xem) */
export async function lsSheet() {
  const sh = sheet('<div class="loading"><i></i><i></i><i></i></div>', { title: '🕘 Lịch sử chat Trợ lý AI' });
  try {
    const L = await api.aiLog(150); if (!L.length) { sh.el.innerHTML = '<p class="mut">Chưa có cuộc trò chuyện nào.</p>'; return; }
    const KN = { viec: 'giao việc', nhac: 'nhắc', sua: 'sửa việc cố định', moi: 'việc cố định mới', hs: 'hồ sơ', gh: 'gia hạn', da: 'duyệt ảnh', nho: 'ghi nhớ', yc: 'yêu cầu nâng cấp', huy: 'huỷ việc' };
    const kq = l => !l ? '<span class="ls-t cho">chưa bấm</span>' : l.huy ? '<span class="ls-t no">đã huỷ</span>' : l.lam?.length ? `<span class="ls-t ok">✅ đã làm: ${esc(l.lam.map(k => KN[k] || k).join(', '))}</span>` : l.sua ? '<span class="ls-t cho">sửa lại</span>' : '';
    let ng = '';
    sh.el.innerHTML = `<p class="mut sm">${L.length} tin gần nhất · lưu trên máy chủ, đổi máy vẫn xem được.</p><div class="ls">${L.map(x => { const t = x.tra && typeof x.tra === 'object' ? x.tra : {}, d = new Date(x.luc);
      const dd = d.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'short', day: '2-digit', month: '2-digit' }), hh = d.toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
      const n = ['viec', 'nhac', 'sua_mau', 'mau_moi', 'huy_viec', 'gia_han'].reduce((a, k) => a + ((t[k] || []).length), 0);
      const h = (dd !== ng ? `<h4 class="ls-d">${esc(dd)}</h4>` : '') + `<div class="ls-i"><div class="ls-q"><small>${hh}</small> ${esc(x.hoi || '(ảnh)')}</div>
        <div class="ls-a">${esc(t.tra_loi || t.hoi_lai || (n ? '' : '…'))}${n ? `<small> · ${n} đề xuất</small>` : ''} ${n ? kq(x.lam) : ''}</div></div>`; ng = dd; return h; }).join('')}</div>`;
  } catch (e) { sh.el.innerHTML = '<p class="mut">' + esc(errMsg(e)) + '</p>'; }
}

/* ✏️ Sửa tay đề xuất: tên, giờ, người, ca – không cần nhắn lại AI */
const NGUOI_K = ['viec', 'moi', 'sua'];
function suaTay(d, A) {
  if (d.querySelector('.st-f')) return;
  const nv = workers();
  A.forEach((a, i) => { if (!['viec', 'moi', 'sua', 'nhac'].includes(a.k)) return; const v = a.v, lb = d.querySelector(`input[data-i="${i}"]`)?.closest('.pv'); if (!lb) return;
    const t = a.k === 'sua' ? (S.tpls || []).find(x => x.id === v.id) : null;
    if (a.k === 'sua' && !t) { const sel = `<select class="st-id"><option value="">– chọn việc cần sửa –</option>${[...(S.tpls || [])].sort((x, y) => y.id - x.id).map(x => `<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select>`; lb.insertAdjacentHTML('afterend', `<div class="st-f" data-for="${i}"><label>Việc cố định cần sửa ${sel}</label></div>`); }
    const cur = Array.isArray(v.who) ? v.who.map(String) : Array.isArray(v.ai) ? v.ai.map(String) : (t?.staff_ids || []);
    const ca = v.ca || (v.slots ? (v.slots.join() === '1,2' ? 'sang' : 'chieu') : t?.slots ? (t.slots.join() === '1,2' ? 'sang' : 'chieu') : '');
    const f = `<div class="st-f" data-for="${i}">
      <label>Tên <input class="st-t" value="${esc(v.title || t?.title || '')}"></label>
      ${a.k === 'nhac' ? '' : `<div class="st-r"><label>Mở <input type="time" class="st-o" value="${esc(v.open_hm || t?.open_hm || '')}"></label><label>Hạn <input type="time" class="st-d" value="${esc(v.due_hm || t?.due_hm || '')}"></label>
      ${a.k === 'viec' ? '' : `<label>Ca <select class="st-c"><option value="">Mọi ca</option><option value="sang" ${ca === 'sang' ? 'selected' : ''}>Ca sáng</option><option value="chieu" ${ca === 'chieu' ? 'selected' : ''}>Ca chiều</option></select></label>`}</div>`}
      ${a.k === 'moi' || a.k === 'sua' ? (dw => `<div class="st-p"><span class="mut sm">Ngày trong tuần:</span>${[1, 2, 3, 4, 5, 6, 7].map(d => `<button class="st-pc st-dw ${dw.includes(d) ? 'on' : ''}" data-pc="dw${d}">${d === 7 ? 'CN' : 'T' + (d + 1)}</button>`).join('')}</div>`)((v.dows || t?.dows || [1, 2, 3, 4, 5, 6, 7]).map(Number)) : ''}
      ${NGUOI_K.includes(a.k) || a.k === 'nhac' ? `<div class="st-p"><span class="mut sm">Người (không chọn = tất cả):</span>${nv.map(s => `<button class="st-pc ${cur.includes(s.id) ? 'on' : ''}" data-pc="${s.id}">${esc(String(s.ngan || s.ten).split(' ').pop())}</button>`).join('')}</div>` : ''}</div>`;
    (d.querySelector(`.st-f[data-for="${i}"]`) || lb).insertAdjacentHTML('afterend', f);
    const cb = d.querySelector(`input[data-i="${i}"]`); cb.disabled = false; cb.checked = true; lb.classList.remove('low'); });
  d.querySelectorAll('.st-id').forEach(sel => sel.addEventListener('change', () => { const t = (S.tpls || []).find(x => x.id === +sel.value), f = sel.closest('.st-f').nextElementSibling; if (!t || !f) return;
    f.querySelector('.st-t').value = t.title || ''; f.querySelector('.st-o').value = t.open_hm || ''; f.querySelector('.st-d').value = t.due_hm || '';
    const c = f.querySelector('.st-c'); if (c) c.value = !t.slots ? '' : t.slots.join() === '1,2' ? 'sang' : 'chieu';
    f.querySelectorAll('.st-pc:not(.st-dw)').forEach(b => b.classList.toggle('on', (t.staff_ids || []).includes(b.dataset.pc)));
    f.querySelectorAll('.st-dw').forEach(b => b.classList.toggle('on', (t.dows || []).includes(+b.dataset.pc.slice(2)))); }));
  const ok = d.querySelector('[data-ok]'); if (ok) { ok.disabled = false; ok.textContent = '✅ Làm theo bản đã sửa'; }
  d.querySelector('.st-f input')?.focus();
}
function layTay(d, A) {
  d.querySelectorAll('.st-f[data-for]').forEach(f => { const a = A[+f.dataset.for]; if (!a) return; const v = a.v, q = c => f.querySelector(c);
    if (q('.st-id')) { if (!q('.st-id').value) { const cb = d.querySelector(`input[data-i="${f.dataset.for}"]`); if (cb) cb.checked = false; return; } v.id = +q('.st-id').value; delete v.khong_thay; }
    if (q('.st-t') && q('.st-t').value.trim()) v.title = q('.st-t').value.trim();
    if (q('.st-o') && q('.st-o').value) v.open_hm = q('.st-o').value;
    if (q('.st-d') && q('.st-d').value) v.due_hm = q('.st-d').value;
    if (q('.st-c')) { v.ca = q('.st-c').value; v.slots = v.ca ? null : []; if (!v.ca) v.ca = 'moi'; }
    if (f.querySelector('.st-dw')) { const dw = [...f.querySelectorAll('.st-dw.on')].map(b => +b.dataset.pc.slice(2)); if (dw.length) v.dows = dw; }
    const ps = [...f.querySelectorAll('.st-pc.on:not(.st-dw)')].map(b => b.dataset.pc);
    if (f.querySelector('.st-pc:not(.st-dw)')) { if (a.k === 'viec' || a.k === 'nhac') v.ai = ps.length ? ps : 'all'; else v.who = ps.length ? ps : 'nv'; }
  });
}
