/* nút Nộp giữa thanh dưới (NV, PG): chọn việc để nộp */
import { api } from '../api.js';
import { S } from '../state.js';
import { esc, vnDate, toast, sheet, errMsg } from '../ui.js';
import { openSubmit, openPhieu, nhomPhieu, sortJobs, isPending, jobCard } from '../jobs.js';
import { refresh } from '../app.js';

export async function run() {
  try {
    const t = vnDate(), jobs = sortJobs((await api.jobs(t)).filter(j => j.staff_id === S.me.id));
    const L = jobs.filter(isPending), PH = nhomPhieu(jobs); if (!L.length) return toast('Không còn việc nào cần nộp 🎉', 'ok');
    if (L.length === 1) return openSubmit(L[0], refresh);
    const trong = new Set(Object.values(PH).flat().map(j => j.id)), le = L.filter(j => !trong.has(j.id));
    const sh = sheet(Object.entries(PH).map(([k, x]) => `<button class="btn wide ph-n" data-ph="${esc(k)}">📋 ${esc(k)} · nộp chung ${x.length} việc</button>`).join('') + `<div class="jobs">${le.map(x => jobCard(x)).join('')}</div>`, { title: `Chọn việc để nộp (${L.length})` });
    sh.el.addEventListener('click', e => { const p = e.target.closest('[data-ph]'); if (p) { sh.close(); return openPhieu(p.dataset.ph, t, refresh); }
      const b = e.target.closest('[data-job]'); if (!b) return; sh.close(); openSubmit(L.find(x => x.id == b.dataset.job), refresh); });
  } catch (e) { toast(errMsg(e), 'err'); }
}
