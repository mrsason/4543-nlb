/* ➕ nút giữa thanh dưới: NV mở việc cần nộp gần nhất; QL mở giao việc mới */
import { api } from '../api.js';
import { S, isQL } from '../state.js';
import { vnDate, toast, sheet } from '../ui.js';
import { openSubmit, sortJobs, isPending, jobCard } from '../jobs.js';
import { go, refresh } from '../app.js';

export async function run() {
  if (isQL()) return go('giao/new');
  const t = vnDate(); const jobs = sortJobs((await api.jobs(t)).filter(j => j.staff_id === S.me.id));
  const L = jobs.filter(isPending), j = L[0];
  if (!j) return toast('Không còn việc nào cần nộp 🎉', 'ok');
  if (L.length === 1) return openSubmit(j, refresh);
  const sh = sheet(`<div class="jobs">${L.map(x => jobCard(x)).join('')}</div>`, { title: `Chọn việc để nộp (${L.length})` });
  sh.el.addEventListener('click', e => { const b = e.target.closest('[data-job]'); if (!b) return; sh.close(); openSubmit(L.find(x => x.id == b.dataset.job), refresh); });
}
