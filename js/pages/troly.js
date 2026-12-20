/* ✨ Trợ lý AI của QL: nhắn / dán tin / ảnh → AI đề xuất (giao việc, đặt nhắc, sửa việc cố định, trả lời số liệu) → QL bấm ✅ mới làm */
import { api } from '../api.js';
import { S, lk, workers, nameOf } from '../state.js';
import { esc, sheet, toast, errMsg, compress } from '../ui.js';

let HIST = [];   // hội thoại trong phiên
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const CHIPS = [['📋 Giao việc', 'Giao việc: '], ['🔔 Nhắc cả siêu thị', 'Nhắc cả siêu thị lúc '], ['⚙️ Sửa việc cố định', 'Sửa việc cố định: '], ['📊 Hỏi số', 'Hôm nay ']];

export function aiBox() {
  return `<section class="aib"><div class="aib-t">✨ Trợ lý AI <small>giao việc · nhắc lịch · sửa cài đặt · hỏi số</small></div>
    <div class="aib-in"><textarea rows="1" class="aib-x" placeholder="Nhắn việc cần giao, hỏi số…"></textarea>
    <label class="aib-b ph" title="Gửi ảnh">📷<input type="file" accept="image/*" hidden></label>${SR ? '<button class="aib-b mic" title="Nói">🎤</button>' : ''}<button class="aib-b go" title="Gửi">➤</button></div>
    <div class="aib-c">${CHIPS.map(([t, p]) => `<button data-chip="${esc(p)}">${t}</button>`).join('')}</div></section>`;
}

/* gắn sự kiện cho ô trên Bàn điều hành */
export function aiBind(root, after) {
  const box = root.querySelector('.aib'); if (!box) return;
  const x = box.querySelector('.aib-x');
  const grow = () => { x.style.height = 'auto'; x.style.height = Math.min(140, x.scrollHeight) + 'px'; }; x.addEventListener('input', grow); x.addEventListener('focus', () => box.classList.add('open'));
  box.addEventListener('click', e => {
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

let SH = null;
async function chat(text, file, after) {
  if (!SH || !document.body.contains(SH.el)) {
    SH = sheet(`<div class="aic"></div><div class="aic-f"><textarea rows="1" placeholder="Nhắn thêm để sửa…"></textarea><label class="aib-b ph">📷<input type="file" accept="image/*" hidden></label><button class="aib-b go">➤</button></div>
      <div class="mut sm c">AI chỉ làm khi anh bấm ✅ · có ghi nhật ký</div>`, { title: '✨ Trợ lý AI' });
    const f = SH.el.querySelector('.aic-f'), x = f.querySelector('textarea');
    f.querySelector('.go').onclick = () => { const t = x.value.trim(); if (t) { x.value = ''; chat(t, null, after); } };
    f.querySelector('input').onchange = ev => { const g = ev.target.files[0]; ev.target.value = ''; if (g) { const t = x.value.trim(); x.value = ''; chat(t, g, after); } };
    HIST.forEach(h => add(h.r, h.html));
  }
  const img = file ? URL.createObjectURL(file) : '';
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
  if (t !== undefined) HIST.push({ r, t, html }); d.scrollIntoView({ block: 'end', behavior: 'smooth' }); return d;
}

function show(r, after) {
  const A = [...(r.viec || []).map(v => ({ k: 'viec', v })), ...(r.nhac || []).map(v => ({ k: 'nhac', v })), ...(r.sua_mau || []).map(v => ({ k: 'sua', v })), ...(r.mau_moi || []).map(v => ({ k: 'moi', v })), ...(r.ho_so || []).map(v => ({ k: 'hs', v })), ...(r.huy_viec || []).map(v => ({ k: 'huy', v }))];
  const tx = (r.tra_loi || '') + (r.hoi_lai ? (r.tra_loi ? '\n' : '') + '❓ ' + r.hoi_lai : '');
  HIST.push({ r: 'bot', t: tx + (A.length ? ' [đề xuất: ' + JSON.stringify(A.map(a => a.v)).slice(0, 1200) + ']' : ''), html: '' });
  const item = (a, i) => { const v = a.v;
    if (a.k === 'viec') return `<label class="pv"><input type="checkbox" checked data-i="${i}"><span><b>${esc(v.icon || '📌')} ${esc(v.title)}</b>
      <small>👥 ${esc(who(v.ai))} · ${ngay(v.day)} · ${esc(v.open_hm || '00:00')}–${esc(v.due_hm || '')} · ${v.proof === 'tick' ? 'bấm xong' : 'nộp ảnh'}</small>${v.note ? `<small>📝 ${esc(v.note)}</small>` : ''}</span></label>`;
    if (a.k === 'nhac') return `<label class="pv nh"><input type="checkbox" checked data-i="${i}"><span><b>🔔 ${esc(luc(v.at))}</b><small>${esc(who(v.ai))}: ${esc(v.title)}${v.body ? ' – ' + esc(v.body) : ''}</small></span></label>`;
    if (a.k === 'sua') { const t = (S.tpls || []).find(x => x.id === v.id); return `<label class="pv"><input type="checkbox" checked data-i="${i}"><span><b>⚙️ Sửa việc cố định #${v.id}${t ? ' · ' + esc(t.title) : ''}</b>
      <small>${[v.title && 'tên → ' + esc(v.title), v.open_hm && 'mở ' + esc(v.open_hm), v.due_hm && 'hạn ' + esc(v.due_hm), v.active === false && 'TẮT', v.active === true && 'BẬT'].filter(Boolean).join(' · ')}${v.ly_do ? ' · ' + esc(v.ly_do) : ''}</small></span></label>`; }
    if (a.k === 'hs') return `<label class="pv"><input type="checkbox" checked data-i="${i}"><span><b>👤 Hồ sơ: ${esc(nameOf(v.staff_id) || v.staff_id)}</b>
      <small>${[v.ngay_sinh && '🎂 ' + esc(String(v.ngay_sinh).split('-').reverse().join('/')), v.sdt && '📞 ' + esc(v.sdt), v.email && '✉️ ' + esc(v.email)].filter(Boolean).join(' · ')}</small></span></label>`;
    if (a.k === 'huy') return `<label class="pv"><input type="checkbox" checked data-i="${i}"><span><b>🚫 Huỷ việc có chữ "${esc(v.tim)}"</b>
      <small>${esc(who(v.ai))} · ${ngay(v.tu)}${v.den && v.den !== v.tu ? ' → ' + ngay(v.den) : ''} · chỉ việc chưa làm${v.ly_do ? ' · ' + esc(v.ly_do) : ''}</small></span></label>`;
    return `<label class="pv"><input type="checkbox" checked data-i="${i}"><span><b>🔁 Việc cố định mới: ${esc(v.icon || '')} ${esc(v.title)}</b>
      <small>${(v.dows || []).map(d => d === 7 ? 'CN' : 'T' + (d + 1)).join(', ')} · ${esc(v.open_hm || '')}–${esc(v.due_hm || '')} · ${v.who === 'all' ? 'NV + PG' : 'NV'}</small></span></label>`; };
  const d = add('bot', `${tx ? `<div>${esc(tx).replace(/\n/g, '<br>')}</div>` : ''}${A.length ? `<div class="pvs">${A.map(item).join('')}</div>
    <div class="aic-a"><button class="btn sm" data-ok>✅ Làm ${A.length > 1 ? 'các mục đã chọn' : ''}</button><button class="btn ghost sm" data-ed>✏️ Sửa</button><button class="btn ghost sm danger" data-no>✖ Huỷ</button></div>` : ''}`);
  if (!A.length) return;
  d.addEventListener('click', async e => {
    if (e.target.closest('[data-no]')) { d.querySelector('.aic-a').outerHTML = '<div class="mut sm">Đã huỷ.</div>'; return; }
    if (e.target.closest('[data-ed]')) { const x = SH.el.querySelector('.aic-f textarea'); x.placeholder = 'Anh muốn sửa gì? (vd: đổi nhắc sang 16h, chỉ giao ca sáng…)'; x.focus(); return; }
    const ok = e.target.closest('[data-ok]'); if (!ok) return; ok.disabled = true; ok.textContent = 'Đang làm…';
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
        if (a.k === 'huy') { const n = await api.huyViec(v); kq.push(`🚫 Đã huỷ ${n} việc "${v.tim}"`); }
        if (a.k === 'sua') { const p = { id: v.id }; ['title', 'open_hm', 'due_hm'].forEach(k => v[k] && (p[k] = v[k])); if (typeof v.active === 'boolean') p.active = v.active;
          await api.saveTemplate(p); kq.push('⚙️ Đã sửa việc cố định #' + v.id); }
        if (a.k === 'moi') { const ph = v.proof !== 'tick';
          await api.saveTemplate({ title: v.title, icon: v.icon || '📌', cat: 'ca', who: v.who === 'all' ? 'all' : 'nv', scope: 'each', nhom: v.nhom || 'Định kỳ tuần', dows: v.dows, open_hm: v.open_hm, due_hm: v.due_hm, proof: ph ? 'photo' : 'tick', min_photos: ph ? 1 : 0, max_photos: ph ? 3 : 0, note: v.note || null, active: true, sort: 900 });
          kq.push('🔁 Tạo việc cố định: ' + v.title); }
      } catch (err) { kq.push('⚠️ ' + (v.title || '') + ': ' + errMsg(err)); }
    }
    d.querySelector('.aic-a').outerHTML = `<div class="aic-kq">${kq.map(esc).join('<br>')}</div>`;
    d.querySelectorAll('input[data-i]').forEach(c => c.disabled = true);
    toast('Đã làm ' + kq.filter(k => !k.startsWith('⚠️')).length + '/' + chon.length + ' mục', 'ok'); after && after();
  });
}
