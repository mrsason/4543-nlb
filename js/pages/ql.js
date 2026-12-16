/* 🏠 Bàn điều hành (QL) */
import { api } from '../api.js';
import { S, lk, today as todayDT, workers, nameOf, roundInfo } from '../state.js';
import { esc, fmt, pct, vnDate, vnHM, dm, DOWL, dowOf, kpi, card, bar, cls, empty } from '../ui.js';
import { stateOf, openSubmit, jobCard, sortJobs } from '../jobs.js';
import { statusOf } from './commit.js';
import { go } from '../app.js';
import { vinhDanh, treBar, treSheet } from './home.js';
import { dangShare } from './bai.js';

const baiCard = L => { if (!L) return ''; const g = L.filter(b => b.status === 'giu').length, d = dangShare(L).length;
  return `<button class="note bs-qc" data-go="bai"><span>📣 <b>Bài share</b> · ${d} bài NV đang share${g ? ` · <b class="low-t">⚠️ ${g} bài chờ duyệt</b>` : ''}</span><b>›</b></button>`; };
let XEM = null;   // null: việc đang diễn ra · 'over': chỉ việc quá hạn · 'all': tất cả việc
export async function render(v) {
  const t = vnDate(); await api.generate(t);
  const [jobs, ps, rounds, tre, bai] = await Promise.all([api.jobs(t), api.pushStatus().catch(() => []), api.rounds().catch(() => []), api.treThang().catch(() => null), api.baiList().catch(() => null)]);
  const seenG = new Set(); const live = jobs.filter(j => j.status !== 'off' && (!j.grp || (!seenG.has(j.grp) && seenG.add(j.grp))));
  const over = live.filter(j => stateOf(j).k === 'over'), done = live.filter(j => j.status === 'done');
  const noPush = workers().filter(s => !(ps.find(p => p.staff_id === s.id)?.n > 0));
  let h = `<div class="upd">${DOWL[dowOf(t)]}, ${dm(t)}</div>${vinhDanh(lk()) + treBar(tre, t)}${baiCard(bai)}
  <div class="hot"><button class="h1 ${over.length ? 'low' : 'ok'} ${XEM === 'over' ? 'on' : ''}" data-xem="over"><b>${over.length}</b><span>Việc quá hạn</span></button>
    <button class="h2 ${XEM === 'all' ? 'on' : ''}" data-xem="all"><b>${done.length}/${live.length}</b><span>Việc đã xong</span></button>
    <button class="h3 ${noPush.length ? 'mid' : 'ok'}" data-go="nv"><b>${noPush.length}</b><span>Chưa bật thông báo</span></button></div>`;

  // bảng việc lặp lại theo nhóm: việc mỗi người (tên tô màu) · việc chung ca (ai đã nộp)
  const NH = ['Vào ca', 'Đầu ca sáng', 'Hằng ngày', 'Đầu ca chiều', 'Định kỳ tuần', 'Cuối ngày'];
  // lọc: mặc định chỉ việc đang diễn ra / quá hạn; bấm ô số để xem quá hạn hoặc tất cả
  const dang = j => ['over', 'soon', 'open'].includes(stateOf(j).k);
  const hien = XEM === 'all' ? () => true : XEM === 'over' ? j => stateOf(j).k === 'over' : dang;
  const groups = {}; jobs.filter(j => j.template_id).forEach(j => (groups[j.template_id] ||= []).push(j));
  Object.keys(groups).forEach(k => { const l = groups[k]; if (!l.some(hien)) delete groups[k]; else if (XEM === 'over' && !l[0].grp) groups[k] = l.filter(hien); });
  const byNhom = {}; Object.values(groups).forEach(l => (byNhom[l[0].nhom || 'Hằng ngày'] ||= []).push(l));
  const ord = S.staff.map(s => s.id);
  const tplRows = Object.keys(byNhom).sort((a, b) => ((NH.indexOf(a) + 1 || 9) - (NH.indexOf(b) + 1 || 9))).map(nh => `<div class="jg-h">${esc(nh)}</div>` +
    byNhom[nh].sort((a, b) => a[0].due_at.localeCompare(b[0].due_at)).map(list => {
      const j0 = list[0]; list.sort((a, b) => ord.indexOf(a.staff_id) - ord.indexOf(b.staff_id));
      if (j0.grp) { const st = stateOf(j0), d = j0.status === 'done';
        return `<div class="tg"><div class="tg-h"><b>${esc(j0.icon)} ${esc(j0.title)}</b><small>Hạn ${vnHM(j0.due_at)}</small></div>
          <div class="names"><button class="nm ${st.c}" data-job="${j0.id}">${d ? (j0.ai_status === 'bad' ? '🤖⚠️ ' : '✓ ') + esc(nameOf(j0.done_by)) + ' ' + vnHM(j0.done_at) : esc(st.t)}</button>
          ${list.map(j => `<span class="nm ${d && j.staff_id === j0.done_by ? 'ok me' : ''}">${esc(nameOf(j.staff_id))}</span>`).join('')}</div></div>`; }
      const n = list.filter(j => j.status === 'done').length, m = list.filter(j => j.status !== 'off').length;
      return `<div class="tg"><div class="tg-h"><b>${esc(j0.icon)} ${esc(j0.title)}</b><small>Hạn ${vnHM(j0.due_at)} · ${n}/${m}</small></div>
        <div class="names">${list.map(j => { const st = stateOf(j); return `<button class="nm ${st.c}" data-job="${j.id}" title="${esc(st.t)}">${esc(nameOf(j.staff_id))}</button>`; }).join('')}</div></div>`;
    }).join('')).join('');
  const TEN = { over: '⛔ Việc quá hạn', all: '📋 Tất cả việc hôm nay' };
  const bo = XEM ? `<button class="btn ghost wide sm" data-xem="">‹ Về việc đang diễn ra</button>` : '';
  h += card(TEN[XEM] || '📋 Việc đang diễn ra', bo + (tplRows || empty(XEM === 'over' ? 'Không có việc quá hạn 🎉' : XEM ? 'Chưa có việc hôm nay.' : 'Không có việc nào đang mở hoặc quá hạn.')) + `<div class="legend"><span class="nm ok">Xong</span><span class="nm open">Đang mở</span><span class="nm mid">Trễ / sắp hết hạn</span><span class="nm low">Quá hạn / ảnh cần xem</span><span class="nm">Chưa tới / miễn</span></div>`, 'g');

  const manual = sortJobs(jobs.filter(j => !j.template_id && (XEM === 'all' || hien(j))));
  h += card('📌 Việc giao riêng hôm nay', (manual.length ? `<div class="jobs">${manual.map(j => jobCard(j, { who: true })).join('')}</div>` : empty('Không có.')) + `<button class="btn wide" data-go="giao/new">➕ Giao việc</button>`, 'g');

  const c = lk(), td = todayDT();
  if (c) h += card('💰 Doanh thu', `<div class="kps k2">${td ? kpi(td.kind === 'rt' ? 'Hôm nay · ' + td.r.gio : 'Hôm nay (chốt)', fmt(td.r.stDT, 0) + `<small> / ${fmt(td.x.stT, 0)} tr</small>`, cls(td.r.stDT * td.x.Kh / td.x.stT * 100)) : kpi('Hôm nay', '–')}${kpi('% dự kiến tháng', pct(c.st.p), cls(c.st.p))}${kpi('Lũy kế', fmt(c.st.dt, 0) + '<small> tr</small>')}${kpi('Môn dự kiến về đích', c.st.monDK + '<small>/' + c.rows.length + '</small>')}</div>
    ${bar(c.st.p, c.dq / c.N * 100)}<button class="link-btn" data-go="so">Xem chi tiết số liệu ›</button>`, 'b', 'Đến ' + dm(c.s.den));

  const r = rounds.find(x => !roundInfo(x).ended);
  if (r) { const cs = await api.commitments([r.id]); const nv = workers().filter(s => s.role === 'nv');
    const st = nv.map(s => statusOf(r, cs.find(x => x.staff_id === s.id), s));
    h += card('🎯 Cam kết doanh thu', `<div class="kps k4">${kpi('Đã cam kết', cs.length + '/' + nv.length)}${kpi('Đạt', st.filter(x => x.k === 'dat').length, 'ok')}${kpi('Kịp', st.filter(x => x.k === 'kip').length, 'ok')}${kpi('Chậm', st.filter(x => x.k === 'cham').length, 'mid')}</div><button class="link-btn" data-go="so/cm">Xem từng người ›</button>`, 'p', `${dm(r.from_d)} → ${dm(r.to_d)}`);
  } else h += card('🎯 Cam kết doanh thu', `<p class="mut">Chưa có kỳ cam kết đang chạy.</p><button class="btn wide ghost" data-go="so/cm">Mở kỳ cam kết</button>`, 'p');

  v.innerHTML = h;
  v.onclick = e => {
    const x = e.target.closest('[data-xem]'); if (x) { const n = x.dataset.xem || null; XEM = XEM === n ? null : n; return render(v).then(() => v.querySelector('.hot + .card')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }
    const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
    if (e.target.closest('[data-tre]') && tre) return treSheet(tre, t);
    const j = e.target.closest('[data-job]'); if (j) openSubmit(jobs.find(x => x.id == j.dataset.job), () => render(v));
  };
}
