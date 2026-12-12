/* 🏠 Ca của tôi (NV + PG) */
import { api } from '../api.js';
import { S, isPG, lk, myLK, ranking, shiftOf, weekDays, today as todayDT, roundInfo, soldIn } from '../state.js';
import { esc, fmt, pct, vnDate, dayLabel, DOWL, dowOf, dm, kpi, card, bar, cls, toast, errMsg, avatar, empty } from '../ui.js';
import { jobCard, openSubmit, sortJobs, stateOf, isPending } from '../jobs.js';
import { pushCard } from '../push.js';
import { commitCard, commitClick } from './commit.js';
import { go } from '../app.js';

export async function render(v) {
  const t = vnDate(), me = S.me;
  await api.generate(t);
  const [jobs, off, rounds] = await Promise.all([api.jobs(t), api.isOff(t).catch(() => false), api.rounds().catch(() => [])]);
  const mine = sortJobs(jobs.filter(j => j.staff_id === me.id));
  api.seen(mine.filter(j => !j.seen_at).map(j => j.id)).catch(() => {});
  const sh = shiftOf(me, t);
  const next = mine.find(isPending);
  const doneN = mine.filter(j => j.status === 'done').length, needN = mine.filter(j => j.status !== 'off').length;
  const c = lk(), my = isPG() ? null : myLK(c);
  const rk = my ? ranking(c).find(x => x.ten === my.ten) : null;

  let h = `<section class="hero">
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

  const r = rounds.find(x => !roundInfo(x).ended);
  if (r && !isPG()) h += await commitCard(r);

  if (my) {
    const tday = todayDT(); const nt = tday ? tday.x.nv.find(n => n.ten === my.ten) : null;
    h += card('🎯 Chỉ tiêu của tôi', `<div class="kps k3">${kpi('DT lũy kế', fmt(my.dt, 1) + '<small> tr</small>')}${kpi('% dự kiến tháng', pct(my.p), cls(my.p))}${kpi('Cần mỗi ngày', fmt(my.tday, 1) + '<small> tr</small>')}</div>
      ${bar(my.p, c.dq / c.N * 100)}<div class="mut sm">Target tháng ${fmt(c.nvT, 0)} tr (nâng 120%) · vạch đứng = tiến độ chuẩn hôm nay · số đến hết ${dm(c.s.den)}</div>
      ${nt ? `<div class="today-row"><span>Hôm nay ${tday.kind === 'rt' ? '(realtime ' + tday.r.gio + ')' : '(chốt cuối ngày)'}</span><b>${fmt(nt.dt, 1)} / ${fmt(nt.tg, 1)} tr</b>${pctPill(nt.pDay)}</div>` : ''}
      <div class="kps k3">${kpi('Môn về đích', my.somon + '<small>/' + c.rows.length + '</small>', 'ok')}${kpi('Hạng doanh thu', '#' + my.hDT, my.hDT >= 5 ? 'low' : '')}${kpi('Hạng thi đua', '#' + my.hTD, my.hTD >= 5 ? 'low' : '')}</div>
      <div class="row2"><button class="btn ghost" data-go="dt">💰 Doanh thu</button><button class="btn ghost" data-go="dt/td">🏁 Thi đua</button></div>`, 'b');
  }

  const days = weekDays(t);
  h += card('🗓️ Lịch tuần của tôi', `<div class="wk">${days.map(d => { const s = shiftOf(me, d);
    return `<div class="wd ${d === t ? 'now' : ''} ${s?.off ? 'off' : ''}"><span>${dayLabel(d).split(' ')[0]}</span><b>${d.slice(8)}</b><small>${s ? esc(s.off ? 'OFF' : s.label) : '–'}</small></div>`; }).join('')}</div>
    <button class="link-btn" data-go="lich">Xem lịch cả shop ›</button>`, 'p');

  v.innerHTML = h;
  v.onclick = async e => {
    if (await commitClick(e, () => render(v))) return;
    const j = e.target.closest('[data-job]'); if (j) { const job = jobs.find(x => x.id == j.dataset.job); return openSubmit(job, () => render(v)); }
    const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
    if (e.target.closest('#off')) { try { await api.dayOff(!off); toast(off ? 'Đã bỏ nghỉ' : 'Đã ghi nhận hôm nay nghỉ', 'ok'); render(v); } catch (err) { toast(errMsg(err), 'err'); } }
  };
}
const pctPill = p => `<span class="pl ${cls(p)}">${pct(p)}</span>`;
