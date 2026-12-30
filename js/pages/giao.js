/* 📋 Giao việc (QL): Hôm nay · Giao mới · Tờ rơi · Việc lặp lại · Thống kê */
import { api } from '../api.js';
import { S, workers, nameOf } from '../state.js';
import { esc, fmt, vnDate, addDays, dm, dayLabel, DOW, seg, card, empty, toast, errMsg, sheet, confirmBox, avatar, pct, cls } from '../ui.js';
import { stateOf, openSubmit, sortJobs, trungMau } from '../jobs.js';
import { go } from '../app.js';
import { RS, RS_NAM } from '../roadshow-routes.js';
import { shiftOf, weekDays } from '../state.js';

let TAB = 'hom', DAY = null;
export async function render(v, [sub]) {
  TAB = sub || (['hom', 'mau'].includes(TAB) ? TAB : 'hom'); DAY ||= vnDate(); const phu = { new: 'Giao việc mới', toroi: 'Tờ rơi · Roadshow', tk: 'Thống kê việc' }[TAB];
  v.innerHTML = (phu ? `<div data-seg="gv" class="gv-b"><button data-v="hom">‹ Theo ngày</button><b>${phu}</b></div>` : seg('gv', [['hom', 'Theo ngày'], ['mau', 'Việc cố định']], TAB)) + '<div id="gvv"></div>';
  v.querySelector('[data-seg="gv"]').onclick = e => { const b = e.target.closest('button'); if (b) { TAB = b.dataset.v; history.replaceState(null, '', '#giao/' + TAB); render(v, []); } };
  const w = v.querySelector('#gvv');
  await ({ hom, new: form, toroi, mau, tk })[TAB](w);
}

/* ---------- bảng hôm nay: từng NV, chip từng việc ---------- */
async function hom(w) {
  await api.generate(DAY);
  const jobs = await api.jobs(DAY);
  const qh = s => jobs.filter(j => j.staff_id === s.id && stateOf(j).k === 'over').length, ppl = workers().map(s => [s, qh(s)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  w.innerHTML = `<button class="btn wide" data-moi style="margin-bottom:12px">➕ Giao việc mới</button><div class="dnav"><button data-d="-1">‹</button><b>${dayLabel(DAY)}${DAY === vnDate() ? ' · Hôm nay' : ''}</b><button data-d="1">›</button></div>` +
    ppl.map(s => { const list = sortJobs(jobs.filter(j => j.staff_id === s.id)); const live = list.filter(j => j.status !== 'off');
      const n = live.filter(j => j.status === 'done').length, o = live.filter(j => stateOf(j).k === 'over').length;
      return `<section class="card pr"><div class="pr-h">${avatar(s.ngan, s.id)}<b>${esc(s.ngan)}</b><small>${n}/${live.length} xong${o ? ` · <b class="low-t">${o} quá hạn</b>` : ''}</small></div>
      <div class="names">${list.map(j => { const st = stateOf(j); return `<button class="nm ${st.c}" data-job="${j.id}">${esc(j.icon)} ${esc(j.title)}</button>`; }).join('') || '<span class="mut">Không có việc</span>'}</div></section>`; }).join('');
  w.onclick = e => {
    if (e.target.closest('[data-moi]')) return go('giao/new');
    const d = e.target.closest('[data-d]'); if (d) { DAY = addDays(DAY, +d.dataset.d); return hom(w); }
    const j = e.target.closest('[data-job]'); if (j) openSubmit(jobs.find(x => x.id == j.dataset.job), () => hom(w));
  };
}

/* ---------- giao việc mới ---------- */
const ICONS = ['📌', '🧹', '📣', '📄', '🏃', '📦', '🎯', '📸', '🛒', '📞'];
const PRESET = {
  roadshow_cu: { an: true, title: 'Roadshow', icon: '🏃', note: 'Chạy tuyến roadshow (~7 km, có vào kiệt). Up ảnh Strava sau khi chạy để kiểm tra đúng tuyến.', due: '09:30' },
  kiemke: { title: 'Kiểm kê', icon: '📦', note: '', due: '17:00' },
};
const quaHan = (day, hm) => day === vnDate() && new Date(day + 'T' + hm + ':00+07:00') < new Date();
async function form(w, pre = {}) {
  const ppl = workers(); const t = vnDate();
  w.innerHTML = `<section class="card"><div class="cb">
    <div class="chips">${Object.entries(PRESET).filter(([, p]) => !p.an).map(([k, p]) => `<button class="chip-b" data-pre="${k}">${p.icon} ${p.title}</button>`).join('')}</div>
    <label class="fl">Tên việc</label><input id="ft" value="${esc(pre.title || '')}" placeholder="vd: Dán poster khuyến mãi máy lạnh">
    <div class="icons">${ICONS.map(i => `<button class="${i === (pre.icon || '📌') ? 'on' : ''}" data-ic="${i}">${i}</button>`).join('')}</div>
    <label class="fl">Ai làm</label>
    <div class="chips"><button class="chip-b" data-all="nv">Tất cả NV</button><button class="chip-b" data-all="pg">Tất cả PG</button><button class="chip-b" data-all="all">Cả shop</button><button class="chip-b" data-all="none">Bỏ chọn</button></div>
    <div class="pick-ppl">${ppl.map(s => `<label><input type="checkbox" value="${s.id}" ${(pre.staff || []).includes(s.id) ? 'checked' : ''}><span>${avatar(s.ngan, s.id)}${esc(s.ngan)}</span></label>`).join('')}</div>
    <div class="row2"><div><label class="fl">Ngày</label><input id="fd" type="date" value="${pre.day || t}"></div><div><label class="fl">Lặp đến ngày</label><input id="fe" type="date" min="${t}"></div></div>
    <div id="fdw" hidden><label class="fl">Lặp vào các ngày</label><div class="dows">${[1, 2, 3, 4, 5, 6, 7].map(d => `<label><input type="checkbox" value="${d}" checked><span>${DOW[d]}</span></label>`).join('')}</div></div>
    <div class="row2"><div><label class="fl">Mở nộp từ</label><input id="fo" type="time"></div><div><label class="fl">Hạn hoàn thành</label><input id="fh" type="time" value="${pre.due || '21:00'}"></div></div>
    <label class="fl">Cách báo cáo</label>
    <div class="seg sm" id="fp"><button class="on" data-v="photo">📷 Nộp ảnh</button><button data-v="tick">☑️ Bấm xong</button></div>
    <p id="fpn" class="mut sm">Nhân viên nộp ít nhất 1 ảnh.</p>
    <label class="fl">Hướng dẫn</label><textarea id="fn" rows="3" placeholder="Làm gì, ở đâu, chụp ảnh thế nào">${esc(pre.note || '')}</textarea>
    <label class="fl">Link (tuỳ chọn)</label><input id="fl" value="${esc(pre.link || '')}" placeholder="https://…">
    <button class="btn wide" id="fs">Giao việc & báo ngay</button>
    <p class="mut sm c">NV được giao nhận thông báo ngay trên điện thoại, nhắc khi còn 30 phút và báo khi trễ hạn.</p></div></section>`;
  let icon = pre.icon || '📌', proof = 'photo';
  const box = w.querySelector('.pick-ppl');
  w.onclick = e => {
    const p = e.target.closest('[data-pre]'); if (p) { const x = PRESET[p.dataset.pre]; return form(w, { staff: [...box.querySelectorAll('input:checked')].map(i => i.value), day: w.querySelector('#fd').value, title: x.title, icon: x.icon, note: x.note, min: x.min, max: x.max, due: x.due }); }
    const g = e.target.closest('[data-go]'); if (g) { TAB = 'toroi'; return go(g.dataset.go); }
    const ic = e.target.closest('[data-ic]'); if (ic) { icon = ic.dataset.ic; w.querySelectorAll('[data-ic]').forEach(b => b.classList.toggle('on', b === ic)); }
    const a = e.target.closest('[data-all]'); if (a) box.querySelectorAll('input').forEach(i => { const s = ppl.find(x => x.id === i.value); i.checked = a.dataset.all === 'all' || s.role === a.dataset.all; });
    const pv = e.target.closest('#fp button'); if (pv) { proof = pv.dataset.v; w.querySelectorAll('#fp button').forEach(b => b.classList.toggle('on', b === pv)); w.querySelector('#fpn').hidden = proof !== 'photo'; }
  };
  w.querySelector('#fe').addEventListener('change', () => { const e2 = w.querySelector('#fe').value; w.querySelector('#fdw').hidden = !(e2 && e2 > w.querySelector('#fd').value); });
  w.querySelector('#fs').onclick = async ev => { const nut = ev.currentTarget;
    const staff = [...box.querySelectorAll('input:checked')].map(i => i.value), d0 = w.querySelector('#fd').value, d1 = w.querySelector('#fe').value;
    const dw = new Set([...w.querySelectorAll('#fdw input:checked')].map(i => +i.value)), lap = d1 && d1 > d0;
    const thu = d => { const x = new Date(d + 'T12:00:00Z').getUTCDay(); return x === 0 ? 7 : x; };   // 1=T2 … 7=CN như việc cố định
    const days = []; for (let d = d0; d && d <= (lap ? d1 : d0) && days.length < 31; d = addDays(d, 1)) if (!lap || dw.has(thu(d))) days.push(d);
    const p = { title: w.querySelector('#ft').value.trim(), icon, staff, days, open_hm: w.querySelector('#fo').value, due_hm: w.querySelector('#fh').value || '21:00', proof,
      min_photos: proof === 'photo' ? 1 : 0, max_photos: proof === 'photo' ? 20 : 0,
      note: w.querySelector('#fn').value.trim(), link: w.querySelector('#fl').value.trim(), cat: icon === '🏃' ? 'roadshow' : 'khac' };
    if (!p.title) return toast('Nhập tên việc', 'err'); if (!staff.length) return toast('Chọn người làm', 'err'); if (!days.length) return toast('Chọn ngày', 'err');
    if (quaHan(d0, p.due_hm)) return toast('Hạn ' + p.due_hm + ' hôm nay đã qua, chọn giờ khác', 'err');
    nut.disabled = true; const tr = trungMau(p.title, await api.templates().catch(() => []));
    if (tr.length && !await confirmBox(`"${esc(p.title)}" gần giống việc cố định đang chạy:<br><b>${tr.map(x => esc(x.title)).join('<br>')}</b><br>Nhân viên có thể phải nộp 2 lần. Vẫn giao?`, 'Vẫn giao')) { nut.disabled = false; return; }
    try { const r = await api.assign(p); toast(`Đã giao ${r.n} việc, đang báo NV`, 'ok'); TAB = 'hom'; DAY = d0; go('giao/hom'); } catch (e) { toast(errMsg(e), 'err'); nut.disabled = false; }
  };
}

/* ---------- tờ rơi: gợi ý tuyến lâu chưa phát (như web Tờ rơi), đổi được từng tuyến · roadshow ở dưới ---------- */
const TR = { staff: [], per: 1, day: null, due: '18:00', qty: 40, off: 0, pick: new Map(), ward: 'all' };
async function toroi(w) {
  const t = vnDate(); TR.day ||= t;
  const [rs, recent] = await Promise.all([api.routes(), api.jobsBy({ from: addDays(t, -120), cat: ['toroi', 'roadshow'] })]);
  const busy = new Set(recent.filter(j => j.cat === 'toroi' && j.status === 'todo' && j.route_id).map(j => j.route_id));
  const rsRuns = recent.filter(j => j.cat === 'roadshow');
  const age = r => r.last_date ? Math.round((new Date(t) - new Date(r.last_date)) / 864e5) : null;
  const cand = () => rs.filter(r => !busy.has(r.id) && (TR.ward === 'all' || r.phuong === TR.ward))
    .sort((a, b) => (!a.last_date !== !b.last_date ? (a.last_date ? 1 : -1) : (a.last_date || '').localeCompare(b.last_date || '')) || ((+a.km || 0) - (+b.km || 0)));
  const suggest = () => { TR.pick.clear(); const c = cand(); let k = TR.off;
    for (let i = 0; i < TR.per; i++) for (const s of TR.staff) if (k < c.length) TR.pick.set(c[k++].id, s); };
  const ppl = workers();
  const draw = () => {
    const c = cand(); const shown = [...c.filter(r => TR.pick.has(r.id)), ...c.filter(r => !TR.pick.has(r.id)).slice(0, 25)];
    const opt = sel => '<option value="">—</option>' + ppl.map(s => `<option value="${s.id}" ${sel === s.id ? 'selected' : ''}>${esc(s.ngan)}</option>`).join('');
    w.innerHTML = `<section class="card"><div class="band g"><span>📄 Lên lịch phát tờ rơi</span><small>${rs.length} tuyến · ${busy.size} đang giao</small></div><div class="cb">
      <label class="fl">1. Chọn người phát</label>
      <div class="pick-ppl" id="trp">${ppl.map(s => `<label><input type="checkbox" value="${s.id}" ${TR.staff.includes(s.id) ? 'checked' : ''}><span>${avatar(s.ngan, s.id)}${esc(s.ngan)}</span></label>`).join('')}</div>
      <div class="row2"><div><label class="fl">Số tuyến mỗi người</label><input id="trn" type="number" min="1" max="5" value="${TR.per}"></div><div><label class="fl">Số tờ mỗi tuyến</label><input id="trq" type="number" value="${TR.qty}"></div></div>
      <div class="row2"><div><label class="fl">Ngày phát</label><input id="trd" type="date" value="${TR.day}"></div><div><label class="fl">Hạn</label><input id="trh" type="time" value="${TR.due}"></div></div>
      <label class="fl">2. Tuyến gợi ý <span class="mut">(lâu chưa phát lên đầu, gần cửa hàng trước — bỏ tick / đổi người tuỳ ý)</span></label>
      <div class="seg sm" id="trw">${['all', 'Liên Chiểu', 'Hải Vân'].map(x => `<button class="${x === TR.ward ? 'on' : ''}" data-w="${x}">${x === 'all' ? 'Tất cả' : x}</button>`).join('')}</div>
      <div class="row2" style="margin-bottom:8px"><button class="btn ghost" id="tro">🔄 Gợi ý khác</button><button class="btn ghost" id="trs">✨ Gợi ý lại</button></div>
      <div class="routes">${shown.map(r => { const p = TR.pick.get(r.id), a = age(r); return `<div class="sug" data-r="${r.id}"><input type="checkbox" ${p ? 'checked' : ''}>
        <span><b>${esc(r.ten)}</b><small>${esc(r.phuong || '')} · ${fmt(r.km, 1)} km${r.so_nha ? ' · ~' + r.so_nha + ' nhà' : ''}</small><small class="${a == null || a > 30 ? 'low-t' : ''}">${a == null ? 'Chưa phát lần nào' : `Phát ${dm(r.last_date)}${r.last_by ? ' · ' + esc(r.last_by) : ''} · ${a} ngày trước`}</small></span>
        <select>${opt(p)}</select><a class="ib2" href="${esc(r.link)}" target="_blank" rel="noopener" title="Bản đồ">🗺️</a></div>`; }).join('') || empty('Không còn tuyến trống.')}</div>
      <div class="sticky-act"><button class="btn wide" id="tra">Giao ${TR.pick.size} tuyến · ~${TR.pick.size * TR.qty} tờ</button></div></div></section>
      <div class="sec-h">🏃 Roadshow <small class="mut">${RS.length} tuyến ~7 km, có vào kiệt</small></div>
      <button class="btn wide" id="rsw" style="margin-bottom:10px">🗓️ Xếp lịch roadshow tuần · 4 đợt/ngày · 2 bạn/đợt</button>
      ${RS.map(r => { const runs = rsRuns.filter(j => j.ref === r.id); const last = runs.filter(j => j.status === 'done').map(j => j.day).sort().pop(); const next = runs.filter(j => j.status === 'todo').map(j => j.day).sort()[0];
        return `<div class="rs"><h4>${r.id} · ${esc(r.n)}</h4><div class="m"><span>🛵 ${fmt(r.km, 1)} km</span><span>⏱ ~${r.min} phút</span><span>🏘 ${fmt(r.kiet, 1)} km kiệt</span><span>${last ? 'Chạy gần nhất ' + dm(last) : 'Chưa chạy'}</span>${next ? `<span class="ok-t">Đã lên lịch ${dm(next)}</span>` : ''}</div>
        ${r.spots.length ? `<div class="m">Đi qua: ${esc(r.spots.join(' · '))}</div>` : ''}<ol hidden>${r.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
        <div class="row3"><button class="btn ghost sm" data-st>📋 ${r.steps.length} bước</button><a class="btn ghost sm" href="${esc(r.gm)}" target="_blank" rel="noopener">🗺️ Bản đồ</a><button class="btn sm" data-rs="${r.id}">＋ Lên lịch</button></div></div>`; }).join('')}`;
  };
  if (!TR.pick.size && TR.staff.length) suggest(); draw();
  w.onchange = e => {
    if (e.target.closest('#trp')) { TR.staff = [...w.querySelectorAll('#trp input:checked')].map(i => i.value); TR.off = 0; suggest(); return draw(); }
    if (e.target.id === 'trn') { TR.per = Math.max(1, +e.target.value || 1); suggest(); return draw(); }
    if (e.target.id === 'trq') { TR.qty = +e.target.value || 40; return draw(); }
    if (e.target.id === 'trd') TR.day = e.target.value; if (e.target.id === 'trh') TR.due = e.target.value;
    const row = e.target.closest('[data-r]'); if (row) { const id = +row.dataset.r, sel = row.querySelector('select').value;
      if (e.target.type === 'checkbox') { if (e.target.checked) TR.pick.set(id, sel || TR.staff[0] || ''); else TR.pick.delete(id); }
      else { if (sel) TR.pick.set(id, sel); else TR.pick.delete(id); } draw(); }
  };
  w.onclick = async e => {
    const wd = e.target.closest('[data-w]'); if (wd) { TR.ward = wd.dataset.w; TR.off = 0; suggest(); return draw(); }
    if (e.target.closest('#tro')) { TR.off += Math.max(1, TR.staff.length * TR.per); if (TR.off >= cand().length) TR.off = 0; suggest(); return draw(); }
    if (e.target.closest('#trs')) { TR.off = 0; suggest(); return draw(); }
    const stb = e.target.closest('[data-st]'); if (stb) { const ol = stb.closest('.rs').querySelector('ol'); ol.hidden = !ol.hidden; return; }
    if (e.target.closest('#rsw')) return rsTuan(() => toroi(w));
    const rb = e.target.closest('[data-rs]'); if (rb) return rsForm(RS.find(r => r.id === rb.dataset.rs), () => toroi(w));
    if (e.target.closest('#tra')) {
      const list = [...TR.pick.entries()].filter(([, s]) => s); if (!list.length) return toast('Chọn người và tuyến', 'err');
      if (list.length < TR.pick.size) return toast('Còn tuyến chưa chọn người phát', 'err');
      if (quaHan(TR.day, TR.due)) return toast('Hạn ' + TR.due + ' hôm nay đã qua, chọn giờ khác', 'err');
      const b = e.target.closest('#tra'); b.disabled = true; b.textContent = 'Đang giao…';
      try { for (const [rid, sid] of list) { const r = rs.find(x => x.id === rid);
          await api.assign({ title: 'Phát tờ rơi: ' + r.ten, icon: '📄', cat: 'toroi', staff: [sid], days: [TR.day], due_hm: TR.due, proof: 'photo', min_photos: 1, max_photos: 20,
            note: `${TR.qty} tờ · ${r.phuong || ''} · ${fmt(r.km, 1)} km. Phát xong up ảnh (tối đa 30).`, link: r.link, route_id: r.id }); TR.pick.delete(rid); }
        toast(`Đã giao ${list.length} tuyến, đang báo NV`, 'ok'); TR.pick.clear(); TR.staff = []; TAB = 'hom'; DAY = TR.day; go('giao/hom');
      } catch (err) { toast('Còn ' + TR.pick.size + ' tuyến chưa giao được: ' + errMsg(err), 'err'); draw(); }
    }
  };
}
function rsForm(r, after) {
  const ppl = workers(); const t = vnDate();
  const sh = sheet(`<p><b>${r.id} · ${esc(r.n)}</b><br><span class="mut sm">${fmt(r.km, 1)} km · ~${r.min} phút · xuất phát ${esc(r.start)}</span></p>
    <div class="row2"><div><label class="fl">Ngày chạy</label><input id="rd" type="date" value="${t}"></div><div><label class="fl">Giờ chạy</label><input id="rt" type="time" value="06:50"></div></div>
    <div class="chips"><button class="chip-b" data-h="06:50">🌅 Ca sáng 6:50</button><button class="chip-b" data-h="16:30">🌇 Ca chiều 16:30</button></div>
    <label class="fl">Người chạy (nhiều người cùng chạy được)</label>
    <div class="pick-ppl">${ppl.map(s => `<label><input type="checkbox" value="${s.id}"><span>${avatar(s.ngan, s.id)}${esc(s.ngan)}</span></label>`).join('')}</div>
    <label class="fl">Ghi chú</label><textarea id="rn" rows="2" placeholder="vd: mang loa + bảng siêu thị, phát phiếu mua hàng"></textarea>
    <p class="mut sm">Mỗi người nhận 1 việc: chạy đúng tuyến rồi up ảnh Strava trong 2 giờ sau giờ chạy. Nhắc khi còn 30 phút.</p>
    <button class="btn wide" id="rg">Lên lịch & báo ngay</button>`, { title: '🏃 Lên lịch roadshow' });
  sh.el.addEventListener('click', e => { const h = e.target.closest('[data-h]'); if (h) sh.el.querySelector('#rt').value = h.dataset.h; });
  sh.el.querySelector('#rg').onclick = async ev => { const nut = ev.currentTarget;
    const who = [...sh.el.querySelectorAll('.pick-ppl input:checked')].map(i => i.value); if (!who.length) return toast('Chọn người chạy', 'err');
    const day = sh.el.querySelector('#rd').value, hm = sh.el.querySelector('#rt').value || '06:50';
    const [hh, mm] = hm.split(':').map(Number); const due = String(Math.min(hh + 2, 23)).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    if (quaHan(day, hm)) return toast('Giờ chạy đã qua, chọn giờ khác', 'err');
    nut.disabled = true; try { await api.assign({ title: `Roadshow ${r.id} · ${r.n}`, icon: '🏃', cat: 'roadshow', ref: r.id, staff: who, days: [day], open_hm: hm, due_hm: due, proof: 'photo', min_photos: 1, max_photos: 20,
        note: `Chạy tuyến ${r.id} (${fmt(r.km, 1)} km, có vào kiệt) lúc ${hm}. Xong up ảnh Strava để kiểm tra đúng tuyến.${sh.el.querySelector('#rn').value.trim() ? '\n' + sh.el.querySelector('#rn').value.trim() : ''}`, link: r.gm });
      toast('Đã lên lịch roadshow', 'ok'); sh.close(); after(); } catch (e) { toast(errMsg(e), 'err'); nut.disabled = false; }
  };
}

/* ---------- việc lặp lại ---------- */
const NHOM = ['Vào ca', 'Đầu ca sáng', 'Hằng ngày', 'Đầu ca chiều', 'Định kỳ tuần', 'Cuối ngày'];
async function mau(w) {
  const T = await api.templates();
  const by = {}; T.forEach(t => (by[t.nhom || 'Hằng ngày'] ||= []).push(t));
  w.innerHTML = `<p class="mut sm">Tool tự giao các việc này đúng ngày. <b>👥 Cả ca</b> = giao cho người làm ca đó (theo lịch tuần), 1 người nộp ảnh là xong. <b>👤 Mỗi người</b> = ai đi làm cũng phải nộp (OFF tự miễn). <b>🎯 Chỉ định</b> = chỉ giao cho người được chọn. Nhắc trước hạn 60 phút.</p>` +
    Object.keys(by).sort((a, b) => ((NHOM.indexOf(a) + 1 || 9) - (NHOM.indexOf(b) + 1 || 9))).map(k => `<div class="jg-h" style="margin-top:14px">${esc(k)}</div>` + by[k].map(t => `<button class="tpl ${t.active ? '' : 'dim'}" data-t="${t.id}"><span class="ji">${esc(t.icon)}</span><span><b>${esc(t.title)}</b>
      <small>${t.open_hm}–${t.due_hm} · ${t.dows.length === 7 ? 'Hằng ngày' : t.dows.map(d => DOW[d]).join(' ')}${t.active ? '' : ' · Đang tắt'}</small>
      <span class="tchips">${t.staff_ids?.length ? `<span class="cd">🎯 ${t.staff_ids.map(x => esc(nameOf(x))).join(', ')}</span><span>${t.scope === 'shift' && t.staff_ids.length > 1 ? '1 người nộp là xong' : 'Mỗi người nộp'}</span>` : `<span>${t.scope === 'shift' ? '👥 Cả ca' + (t.slots ? ' ' + t.slots.join(', ') : '') : '👤 Mỗi người'}</span><span>${t.who === 'all' ? 'NV + PG' : t.who === 'nv' ? 'NV' : t.who === 'ql' ? 'Quản lý' : 'PG'}</span>`}${t.ai_check ? '<span>🤖 AI xem ảnh</span>' : ''}</span></span><i>›</i></button>`).join('')).join('') +
    `<button class="btn wide" data-t="new">➕ Thêm việc cố định</button>`;
  w.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; tplForm(b.dataset.t === 'new' ? null : T.find(x => x.id == b.dataset.t), () => mau(w)); };
}
function tplForm(t, after) {
  t ||= { title: '', icon: '📌', cat: 'khac', who: 'nv', scope: 'shift', slots: [1, 2], nhom: 'Hằng ngày', dows: [1, 2, 3, 4, 5, 6, 7], open_hm: '08:00', due_hm: '21:00', proof: 'photo', min_photos: 1, max_photos: 20, note: '', link: '', active: true, ai_check: true, ai_hint: '' };
  const segB = (id, opts, cur) => `<div class="seg sm" id="${id}">${opts.map(([v, l]) => `<button class="${cur === v ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const sh = sheet(`<label class="fl">Tên việc</label><input id="a1" value="${esc(t.title)}">
    <div class="icons">${ICONS.concat(['⛔', '🌙', '🚚', '🔧', '📋']).map(i => `<button class="${i === t.icon ? 'on' : ''}" data-ic="${i}">${i}</button>`).join('')}</div>
    <label class="fl">Nhóm</label><select id="a0">${NHOM.map(n => `<option ${n === (t.nhom || 'Hằng ngày') ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <label class="fl">Ai làm</label>${segB('a2', [['nv', 'Chỉ NV'], ['all', 'NV + PG'], ['pg', 'Chỉ PG'], ['ql', 'Quản lý'], ['rieng', '🎯 Chọn người']], t.staff_ids?.length ? 'rieng' : t.who)}
    <div id="arieng" ${t.staff_ids?.length ? '' : 'hidden'}><div class="pick-ppl">${workers().filter(s => s.role !== 'tt').map(s => `<label><input type="checkbox" value="${s.id}" ${(t.staff_ids || []).includes(s.id) ? 'checked' : ''}><span>${avatar(s.ngan, s.id)}${esc(s.ngan)}</span></label>`).join('')}</div>
      <p class="mut sm">Chỉ những người được chọn nhận việc này, không xét ca. Ai có lịch OFF hôm đó thì được miễn.</p></div>
    <label class="fl">Cách hoàn tất</label>${segB('ascope', [['shift', '👥 1 người trong ca'], ['each', '👤 Mỗi người']], t.scope || 'each')}
    <div id="aslots" ${t.scope === 'shift' && !t.staff_ids?.length ? '' : 'hidden'}><label class="fl">Giao cho người làm ca (HRM)</label><div class="dows">${[1, 2, 3, 4, 5, 6].map(d => `<label><input type="checkbox" value="${d}" ${(t.slots || []).includes(d) ? 'checked' : ''}><span>Ca ${d}</span></label>`).join('')}</div>
      <p class="mut sm">Ca 1 7:30–9 · 2 9–12 · 3 12–15 · 4 15–18 · 5 18–21 · 6 21–22. Không ai khớp ca → giao mọi người đi làm hôm đó.</p></div>
    <label class="fl">Ngày trong tuần</label><div class="dows">${[1, 2, 3, 4, 5, 6, 7].map(d => `<label><input type="checkbox" value="${d}" ${t.dows.includes(d) ? 'checked' : ''}><span>${DOW[d]}</span></label>`).join('')}</div>
    <div class="row2"><div><label class="fl">Mở nộp / nhắc việc lúc</label><input id="a3" type="time" value="${t.open_hm}"></div><div><label class="fl">Hạn</label><input id="a4" type="time" value="${t.due_hm}"></div></div>
    <label class="fl">Cách báo cáo</label>${segB('apf', [['photo', '📷 Nộp ảnh'], ['tick', '☑️ Bấm xong']], t.proof === 'tick' ? 'tick' : 'photo')}
    ${t.due_mode === 'vao_ca' ? '<p class="note">Hạn của việc này là giờ vào ca của từng người theo lịch (không có giờ cụ thể: sáng 9h, chiều 15h). Ô "Hạn" chỉ dùng khi không xác định được giờ vào ca.</p>' : ''}
    <label class="fl">Hướng dẫn</label><textarea id="a7" rows="3">${esc(t.note || '')}</textarea>
    <label class="sw"><input type="checkbox" id="aai" ${t.ai_check ? 'checked' : ''}> 🤖 AI xem ảnh có đúng việc không</label>
    <label class="fl">Ảnh đúng phải thể hiện gì (cho AI)</label><input id="ah" value="${esc(t.ai_hint || '')}" placeholder="vd: ảnh màn hình danh sách chuyển kho online">
    <label class="fl">Link</label><input id="a8" value="${esc(t.link || '')}">
    <label class="sw"><input type="checkbox" id="a9" ${t.active ? 'checked' : ''}> Đang dùng</label>
    <div class="row2">${t.id ? '<button class="btn ghost danger" id="ad">Xoá</button>' : '<span></span>'}<button class="btn" id="as">Lưu</button></div>
    <p class="mut sm" id="adoi"></p>`, { title: t.id ? 'Sửa việc cố định' : 'Việc cố định mới' });
  let icon = t.icon, who = t.staff_ids?.length ? 'rieng' : t.who, scope = t.scope || 'each', pf = t.proof === 'tick' ? 'tick' : 'photo';
  const doi = () => { const r = who === 'rieng'; sh.el.querySelector('#arieng').hidden = !r; sh.el.querySelector('#aslots').hidden = r || scope !== 'shift'; sh.el.querySelector('#ascope [data-v=shift]').textContent = r ? '👥 1 người nộp là xong' : '👥 1 người trong ca'; sh.el.querySelector('#adoi').textContent = r ? 'Đổi người áp dụng ngay hôm nay nếu chưa quá hạn. Đổi giờ áp dụng từ ngày mai.' : 'Đổi giờ áp dụng từ ngày mai (việc hôm nay đã tạo giữ nguyên).'; };
  doi();
  sh.el.addEventListener('click', e => { if (e.target.closest('[data-ic],#a2 button,#apf button,#ascope button')) sh.dirty(); const ic = e.target.closest('[data-ic]'); if (ic) { icon = ic.dataset.ic; sh.el.querySelectorAll('[data-ic]').forEach(b => b.classList.toggle('on', b === ic)); }
    const wv = e.target.closest('#a2 button'); if (wv) { who = wv.dataset.v; sh.el.querySelectorAll('#a2 button').forEach(b => b.classList.toggle('on', b === wv)); doi(); }
    const pb = e.target.closest('#apf button'); if (pb) { pf = pb.dataset.v; sh.el.querySelectorAll('#apf button').forEach(b => b.classList.toggle('on', b === pb)); }
    const sv = e.target.closest('#ascope button'); if (sv) { scope = sv.dataset.v; sh.el.querySelectorAll('#ascope button').forEach(b => b.classList.toggle('on', b === sv)); doi(); } });
  sh.el.querySelector('#as').onclick = async () => {
    const rieng = who === 'rieng', chon = [...sh.el.querySelectorAll('#arieng input:checked')].map(i => i.value); if (rieng && !chon.length) return toast('Chọn ít nhất 1 người', 'err');
    const vai = chon.map(id => workers().find(s => s.id === id)?.role), mn = pf === 'photo' ? 1 : 0; const slots = [...sh.el.querySelectorAll('#aslots input:checked')].map(i => +i.value);
    const x = { ...(t.id ? { id: t.id } : {}), title: sh.el.querySelector('#a1').value.trim(), icon, who: !rieng ? who : vai.every(v => v === 'pg') ? 'pg' : vai.includes('pg') ? 'all' : 'nv', staff_ids: rieng ? chon : null, scope, slots: !rieng && scope === 'shift' && slots.length ? slots : null, nhom: sh.el.querySelector('#a0').value,
      open_hm: sh.el.querySelector('#a3').value || '00:00', due_hm: sh.el.querySelector('#a4').value || '21:00', proof: pf, min_photos: mn, max_photos: mn ? (t.id && t.max_photos ? t.max_photos : 20) : 0,
      note: sh.el.querySelector('#a7').value.trim() || null, link: sh.el.querySelector('#a8').value.trim() || null, active: sh.el.querySelector('#a9').checked,
      ai_check: sh.el.querySelector('#aai').checked, ai_hint: sh.el.querySelector('#ah').value.trim() || null,
      cat: t.id ? t.cat : icon === '🧹' ? 'vesinh' : icon === '📣' ? 'share' : scope === 'shift' ? 'ca' : 'khac' };
    x.dows = [...new Set([...sh.el.querySelectorAll('.dows')].filter(d => !d.closest('#aslots')).flatMap(d => [...d.querySelectorAll('input:checked')].map(i => +i.value)))];
    if (!x.title || !x.dows.length) return toast('Nhập tên và chọn ngày', 'err');
    try { await api.saveTemplate(x); if (rieng || t.staff_ids?.length) await api.generate(vnDate()); toast(rieng ? 'Đã lưu, giao cho ' + chon.map(nameOf).join(', ') : 'Đã lưu', 'ok'); sh.close(); after(); } catch (e) { toast(errMsg(e), 'err'); }
  };
  const del = sh.el.querySelector('#ad'); if (del) del.onclick = async () => { if (!await confirmBox('Xoá việc cố định này? Việc đã giao giữ nguyên.', 'Xoá')) return; try { await api.deleteTemplate(t.id); sh.close(); after(); } catch (e) { toast(errMsg(e), 'err'); } };
}

/* ---------- thống kê ---------- */
let RANGE = 7;
async function tk(w) {
  const to = vnDate(), from = addDays(to, -(RANGE - 1)); const jobs = await api.jobs(from, to); const now = Date.now();
  const rows = workers().map(s => { const l = jobs.filter(j => j.staff_id === s.id && j.status !== 'off' && !(j.grp && j.status === 'done' && j.done_by !== s.id));
    const due = l.filter(j => new Date(j.due_at) < now || j.status === 'done');
    const ontime = due.filter(j => j.status === 'done' && !j.late).length, late = due.filter(j => j.status === 'done' && j.late).length, miss = due.filter(j => j.status !== 'done').length;
    return { s, n: due.length, ontime, late, miss, p: due.length ? ontime / due.length * 100 : null }; }).sort((a, b) => (b.p ?? -1) - (a.p ?? -1));
  w.innerHTML = `<div class="seg sm" id="tr">${[7, 30].map(x => `<button class="${x === RANGE ? 'on' : ''}" data-r="${x}">${x} ngày</button>`).join('')}</div>
    ${card(`${dm(from)} → ${dm(to)}`, `<table class="tb"><thead><tr><th class="l">Người</th><th>Tới hạn</th><th>Đúng hạn</th><th>Trễ</th><th>Bỏ lỡ</th><th>%</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td class="l"><b>${esc(r.s.ngan)}</b></td><td>${r.n}</td><td>${r.ontime}</td><td>${r.late || ''}</td><td>${r.miss ? `<b class="low-t">${r.miss}</b>` : ''}</td><td><span class="pl ${cls(r.p)}">${pct(r.p)}</span></td></tr>`).join('')}</tbody></table>
    <div class="mut sm">Chỉ tính việc đã tới hạn, bỏ việc được miễn / OFF. Việc chung của ca: người nộp được tính, ca không ai nộp thì cả ca bị tính bỏ lỡ.</div>`, 'g')}`;
  w.onclick = e => { const b = e.target.closest('[data-r]'); if (b) { RANGE = +b.dataset.r; tk(w); } };
}
export { nameOf };

/* 🗓️ 30/12 (Kha): lịch roadshow tuần – mỗi ngày 4 đợt, mỗi đợt 2 bạn đi chung 1 tuyến.
   Ca chiều đi 14h30, ca sáng đi 15h00, hạn 18h00. Bốc ngẫu nhiên theo lịch làm việc, chia đều lượt, không lặp tuyến cho cùng 1 bạn trong tuần. */
const RS_GIO = { chieu: '14:30', sang: '15:00' };
function caRS(s, d) { const sh = shiftOf(s, d); if (!sh || sh.off) return null;
  if (s.role === 'pg') return sh.label === 'Sáng' ? 'sang' : (sh.label === 'Chiều' || sh.label === 'Gãy') ? 'chieu' : null;
  const a = sh.slots || []; return a.includes(1) && !(a.includes(1) && a.includes(5) && !a.includes(3)) ? 'sang' : a.some(x => x >= 4) ? 'chieu' : null; }
function xepRS(days) {
  const tuyen = RS.filter(r => !RS_NAM.includes(r.id)), dem = {}, daDi = {}, out = {}, loi = []; let k = Math.floor(Math.random() * tuyen.length);
  const ppl = workers().filter(s => s.role === 'nv' || s.role === 'pg');
  const boc = (pool, n) => pool.map(s => [s, (dem[s.id] || 0) + Math.random()]).sort((a, b) => a[1] - b[1]).slice(0, n).map(x => x[0]);
  for (const d of days) { out[d] = [];
    for (const ca of ['chieu', 'sang']) {
      const pool = ppl.filter(s => caRS(s, d) === ca), chon = boc(pool, 4);
      if (chon.length < 4) loi.push(`${dm(d)} ca ${ca === 'sang' ? 'sáng' : 'chiều'} chỉ có ${pool.length} người`);
      for (let i = 0; i + 1 < chon.length; i += 2) { const doi = [chon[i], chon[i + 1]];
        let r = null; for (let t = 0; t < tuyen.length; t++) { const c = tuyen[(k + t) % tuyen.length]; if (!doi.some(s => (daDi[s.id] || []).includes(c.id)) && !out[d].some(x => x.r.id === c.id)) { r = c; k = (k + t + 1) % tuyen.length; break; } }
        if (!r) { r = tuyen[k % tuyen.length]; k++; }
        doi.forEach(s => { dem[s.id] = (dem[s.id] || 0) + 1; (daDi[s.id] ||= []).push(r.id); });
        out[d].push({ ca, gio: RS_GIO[ca], r, doi }); } } }
  return { out, loi, dem };
}
function rsTuan(after) {
  const t = vnDate(), now = new Date(), gioVN = (now.getUTCHours() + 7) % 24;
  const nay = weekDays(t).filter(d => d > t || (d === t && gioVN < 14)), sau = weekDays(addDays(t, 7));
  let W = nay.length ? 'nay' : 'sau', X = null;
  const sh = sheet('<div id="rsb"></div>', { title: '🗓️ Lịch roadshow tuần' }), box = sh.el.querySelector('#rsb');
  const ve = () => { const days = W === 'nay' ? nay : sau; if (!X) X = xepRS(days);
    const tong = Object.values(X.dem), it = tong.length ? Math.min(...tong) : 0, nh = tong.length ? Math.max(...tong) : 0;
    box.innerHTML = `<div class="seg sm" id="rsk">${nay.length ? `<button class="${W === 'nay' ? 'on' : ''}" data-k="nay">Tuần này (${dm(nay[0])}–${dm(nay[nay.length - 1])})</button>` : ''}<button class="${W === 'sau' ? 'on' : ''}" data-k="sau">Tuần sau (${dm(sau[0])}–${dm(sau[6])})</button></div>
      <p class="mut sm">Ca chiều đi <b>14h30</b> · ca sáng đi <b>15h00</b> · hạn <b>18h00</b> · chạy ≥ 20 phút, ≤ 20 km/h · nộp tối đa 5 ảnh / clip ≤ 5 giây. Mỗi bạn ${it}–${nh} lượt/tuần.</p>
      ${X.loi.length ? `<div class="note warn">⚠️ ${X.loi.length > 6 ? 'Nhiều ngày chưa có lịch làm việc / thiếu người – cập nhật lịch tuần trước khi xếp' : X.loi.map(esc).join(' · ') + ' – đợt thiếu người sẽ bỏ bớt'}.</div>` : ''}
      ${days.map(d => `<div class="rsd"><div class="rsd-n">${esc(dayLabel(d))}</div><div class="rsd-g">${(X.out[d] || []).map(x => `<div class="rsd-c"><b>${x.gio.replace(':', 'h')}</b> <span class="rsd-r">${x.r.id}</span><br><small>${x.doi.map(s => esc(s.ngan)).join(' + ')}</small></div>`).join('') || '<span class="mut sm">Chưa có lịch làm việc</span>'}</div></div>`).join('')}
      <div class="row2" style="margin-top:10px"><button class="btn ghost" id="rsx">🔀 Xếp lại ngẫu nhiên</button><button class="btn" id="rsc">✅ Chốt & gửi NV</button></div>`; };
  ve();
  box.onclick = async e => { const kk = e.target.closest('[data-k]'); if (kk) { W = kk.dataset.k; X = null; return ve(); }
    if (e.target.closest('#rsx')) { X = null; return ve(); }
    const c = e.target.closest('#rsc'); if (!c) return;
    const L = Object.entries(X.out).flatMap(([d, a]) => a.map(x => ({ d, ...x })));
    if (!L.length) return toast('Chưa có đợt nào để giao', 'err');
    if (!await confirmBox(`Giao ${L.length} đợt roadshow (${L.length * 2} việc) và báo nhân viên?`, 'Chốt & gửi')) return;
    c.disabled = true; let n = 0;
    for (const x of L) { c.textContent = `Đang giao ${++n}/${L.length}…`;
      const ban = x.doi.map(s => s.ngan).join(' + ');
      try { await api.assign({ title: `Roadshow ${x.gio.replace(':', 'h')} · ${x.r.id}`, icon: '🏍', cat: 'roadshow', ref: x.r.id, staff: x.doi.map(s => s.id), days: [x.d], open_hm: x.gio, due_hm: '18:00', proof: 'photo', min_photos: 1, max_photos: 5, cap: '1', link: x.r.gm,
        note: `Tuyến ${x.r.id} · ${x.r.n}\n👥 Đi chung: ${ban}\n⏱ Chạy tối thiểu 20 phút, tốc độ ≤ 20 km/h, len thêm các kiệt quanh trục chính.\n📷 Nộp tối đa 5 ảnh hoặc clip ≤ 5 giây: ảnh Strava (thời gian + km + bản đồ) và ảnh / clip đang di chuyển. 1 bạn nộp là cả đôi xong.` }); }
      catch (er) { toast(`Đợt ${dm(x.d)} ${x.gio}: ${errMsg(er)}`, 'err'); } }
    toast(`Đã giao ${L.length} đợt roadshow`, 'ok'); sh.close(); after && after(); };
}
