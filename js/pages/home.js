/* 🏠 Ca của tôi (NV + PG) */
import { api, treTu } from '../api.js';
import { S, isPG, lk, myLK, ranking, shiftOf, weekDays, today as todayDT, roundInfo, soldIn } from '../state.js';
import { esc, fmt, pct, vnDate, dayLabel, DOWL, dowOf, dm, kpi, card, bar, cls, toast, errMsg, avatar, empty, sheet } from '../ui.js';
import { jobCard, openSubmit, sortJobs, stateOf, isPending } from '../jobs.js';
import { pushCard } from '../push.js';
import { commitCard, commitClick } from './commit.js';
import { go } from '../app.js';

export async function render(v) {
  const t = vnDate(), me = S.me;
  await api.generate(t);
  const [jobs, off, rounds, tre] = await Promise.all([api.jobs(t), api.isOff(t).catch(() => false), api.rounds().catch(() => []), api.treThang().catch(() => null)]);
  const mine = sortJobs(jobs.filter(j => j.staff_id === me.id));
  api.seen(mine.filter(j => !j.seen_at).map(j => j.id)).catch(() => {});
  const sh = shiftOf(me, t);
  const next = mine.find(isPending);
  const doneN = mine.filter(j => j.status === 'done').length, needN = mine.filter(j => j.status !== 'off').length;
  const c = lk(), my = isPG() ? null : myLK(c);
  const rk = my ? ranking(c).find(x => x.ten === my.ten) : null;

  let h = treBar(tre, t) + `<section class="hero">
    <div class="hr1">${avatar(me.ngan, me.id)}<div><div class="hi">Chào ${esc(me.ngan)} 👋</div>
    <div class="hs">${DOWL[dowOf(t)]}, ${dm(t)} · ${sh ? (sh.off ? '<b>Hôm nay OFF</b>' : `Ca <b>${esc(sh.label)}</b> ${esc(sh.txt || '')}`) : 'Chưa có lịch ca tuần này'}</div></div></div>
    <div class="hr2"><div><b>${doneN}/${needN}</b><span>Việc xong</span></div>
      ${my ? `<div><b>${pct(my.p)}</b><span>DT dự kiến</span></div><div><b>${my.somon}/${c.rows.length}</b><span>môn về đích</span></div><div><b>#${rk?.hang ?? '–'}</b><span>hạng tổng</span></div>`
        : `<div><b>${mine.filter(j => stateOf(j).k === 'over').length}</b><span>Quá hạn</span></div>`}</div></section>`;

  h += await pushCard();

  if (next) { const st = stateOf(next);
    h += `<section class="next ${st.k}"><div class="nx-l"><span class="nx-tag">Việc tiếp theo</span><b>${esc(next.icon)} ${esc(next.title)}</b><small>${esc(st.t)}</small></div>
      <button class="btn" data-job="${next.id}">${next.proof === 'photo' ? '📷 Nộp ngay' : '✅ Xong'}</button></section>`; }

  const NH = ['Vào ca', 'Đầu ca sáng', 'Hằng ngày', 'Đầu ca chiều', 'Định kỳ tuần', 'Cuối ngày'];
  const todo = mine.filter(j => j.status !== 'done' && j.status !== 'off');
  const groups = {}; todo.forEach(j => (groups[j.nhom || (j.template_id ? 'Hằng ngày' : 'Việc được giao')] ||= []).push(j));
  const keys = Object.keys(groups).sort((a, b) => ((NH.indexOf(a) + 1 || 9) - (NH.indexOf(b) + 1 || 9)));
  h += card('Việc hôm nay', (todo.length ? keys.map(k => `<div class="jg"><div class="jg-h">${esc(k)}<small>Còn ${groups[k].length}</small></div><div class="jobs">${groups[k].map(j => jobCard(j)).join('')}</div></div>`).join('') : empty(needN ? 'Đã xong hết việc hôm nay 👍' : 'Hôm nay chưa có việc.'))
    + `<button class="link-btn" id="off">${off ? '↩️ Bỏ "Hôm nay nghỉ"' : '🌙 Hôm nay nghỉ (không tính trễ)'}</button>`, 'g', `Còn ${todo.length} việc`);

  // mọi kỳ đang chạy / sắp chạy mà mình thuộc danh sách (QL có thể mở nhiều kỳ cho từng nhóm NV)
  if (!isPG()) for (const r of rounds.filter(x => !roundInfo(x).ended && (!x.nv || !x.nv.length || x.nv.map(String).includes(String(S.me.id))))) h += await commitCard(r).catch(e => card('🎯 Cam kết số', empty('Lỗi tải cam kết: ' + esc(errMsg(e))), 'p'));

  const days = weekDays(t);
  h += card('🗓️ Lịch tuần của tôi', `<div class="wk">${days.map(d => { const s = shiftOf(me, d);
    return `<div class="wd ${d === t ? 'now' : ''} ${s?.off ? 'off' : ''}"><span>${dayLabel(d).split(' ')[0]}</span><b>${d.slice(8)}</b><small>${s ? esc(s.off ? 'OFF' : s.label) : '–'}</small></div>`; }).join('')}</div>
    <button class="link-btn" data-go="lich">Xem lịch cả shop ›</button>`, 'p');

  v.innerHTML = h;
  v.onclick = async e => {
    if (await commitClick(e, () => render(v))) return;
    const j = e.target.closest('[data-job]'); if (j) { const job = jobs.find(x => x.id == j.dataset.job); return openSubmit(job, () => render(v)); }
    const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
    if (e.target.closest('[data-tre]') && tre) return treSheet(tre, t);
    if (e.target.closest('#off')) { try { await api.dayOff(!off); toast(off ? 'Đã bỏ nghỉ' : 'Đã ghi nhận hôm nay nghỉ', 'ok'); render(v); } catch (err) { toast(errMsg(err), 'err'); } }
  };
}
const pctPill = p => `<span class="pl ${cls(p)}">${pct(p)}</span>`;

/* ⏰ Top 3 trễ việc tháng này (cả shop đều thấy) — nộp sau hạn + quá hạn chưa nộp */
const rkOf = (L, x) => 1 + L.filter(y => y.so > x.so).length;   // bằng số trễ thì cùng hạng
function treBar(L, t) {
  if (!L || !L.length) return '';
  const top = L.filter(x => x.so > 0).slice(0, 3), th = +t.slice(5, 7);
  return `<section class="trebar" data-tre>${top.length
    ? `<div class="tb-t">⏰ Trễ việc nhiều nhất<small>${treTu(t).endsWith('-01') ? 'Tháng ' + th : 'Từ ' + dm(treTu(t))} · bấm xem thêm ›</small></div><div class="tb-cs">${top.map(x => { const r = rkOf(L, x); return `<span class="tb-c"><i class="r${r}">${r}</i>${esc(x.ngan)}<em>${x.so}</em></span>`; }).join('')}</div>`
    : `<div class="tb-t ok">🎉 Tháng ${th} chưa ai trễ việc<small>Giữ vững nhé!</small></div>`}</section>`;
}
async function treSheet(L, t) {
  const me = S.me, th = +t.slice(5, 7), mine = L.find(x => x.id === me.id);
  let h = `<div class="tb-ls">${L.map(x => { const r = rkOf(L, x); return `<div class="tb-r${x.id === me.id ? ' me' : ''}"><i class="${x.so && r <= 3 ? 'r' + r : 'r0'}">${r}</i><b>${esc(x.ten)}</b><small>${x.tre} nộp trễ · ${x.qh} quá hạn</small><em>${x.so}</em></div>`; }).join('')}</div>
    <p class="mut sm">Tính từ ${dm(treTu(t))} đến hôm nay · trễ = nộp sau hạn + quá hạn chưa nộp · ngày nghỉ, việc tắt không tính.</p>`;
  const sh = sheet(h + (mine ? '<div class="mut sm c">Đang tải việc trễ của bạn…</div>' : ''), { title: `⏰ Trễ việc tháng ${th}` });
  if (!mine) return;
  const now = new Date(), js = (await api.jobsBy({ from: treTu(t) }).catch(() => []))
    .filter(j => j.staff_id === me.id && j.day <= t && ((j.status === 'done' && j.late) || (j.status === 'todo' && new Date(j.due_at) < now))).sort((a, b) => b.day.localeCompare(a.day));
  const b = sh.el; if (!b) return;
  b.innerHTML = h + `<div class="sec-t">Việc trễ của bạn (${js.length})</div>` + (js.length ? `<div class="tb-my">${js.map(j => `<div><span>${dm(j.day)}</span><b>${esc(j.icon || '')} ${esc(j.title)}</b><small class="${j.status === 'done' ? 'mid-t' : 'low-t'}">${j.status === 'done' ? 'nộp trễ' : 'quá hạn'}</small></div>`).join('')}</div>` : empty('Bạn không trễ việc nào tháng này 👍'));
}
