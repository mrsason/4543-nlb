/* ➕ nút giữa thanh dưới: NV mở việc cần nộp gần nhất; QL mở giao việc mới */
import { api } from '../api.js';
import { S, isQL } from '../state.js';
import { vnDate, toast } from '../ui.js';
import { openSubmit, sortJobs, isPending } from '../jobs.js';
import { go, refresh } from '../app.js';

export async function run() {
  if (isQL()) return go('giao/new');
  const t = vnDate(); const jobs = sortJobs((await api.jobs(t)).filter(j => j.staff_id === S.me.id));
  const j = jobs.find(isPending);
  if (!j) return toast('Không còn việc nào cần nộp 🎉', 'ok');
  openSubmit(j, refresh);
}
