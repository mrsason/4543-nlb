/* nút giữa thanh dưới: NV chọn việc để nộp · QL mở thẳng mục đang chờ duyệt */
import { api } from '../api.js';
import { S, isQL } from '../state.js';
import { esc, vnDate, toast, sheet, errMsg } from '../ui.js';
import { openSubmit, openPhieu, nhomPhieu, sortJobs, isPending, jobCard } from '../jobs.js';
import { gom, duyetSheet } from './duyet.js';
import { go, refresh } from '../app.js';

async function hop() { const t = vnDate(), [jobs, can, bai] = await Promise.all([api.jobs(t), api.canDuyet(), api.baiList()]); return { jobs, IT: gom(jobs, can, bai) }; }
let LUC = 0, SO = 0;
/* số mục chờ duyệt trên nút giữa (QL), tối đa 1 phút tính lại 1 lần */
export async function huyHieu(ep) { if (!isQL()) return; if (ep || Date.now() - LUC > 60e3) { LUC = Date.now(); try { SO = (await hop()).IT.length; } catch (e) { return; } }
  const b = document.querySelector('.tabbar a.plus'); if (!b) return; let i = b.querySelector('i'); if (!i) { i = document.createElement('i'); b.appendChild(i); } i.hidden = !SO; i.textContent = SO > 9 ? '9+' : SO; }
export async function run() {
  try {
    if (isQL()) { const { jobs, IT } = await hop(); if (!IT.length) { huyHieu(true); return toast('Đã duyệt xong, không còn mục nào chờ 👍', 'ok'); }
      return duyetSheet(IT, 0, jobs, () => { huyHieu(true); refresh(); }); }
    const t = vnDate(), jobs = sortJobs((await api.jobs(t)).filter(j => j.staff_id === S.me.id));
    const L = jobs.filter(isPending), PH = nhomPhieu(jobs); if (!L.length) return toast('Không còn việc nào cần nộp 🎉', 'ok');
    if (L.length === 1) return openSubmit(L[0], refresh);
    const trong = new Set(Object.values(PH).flat().map(j => j.id)), le = L.filter(j => !trong.has(j.id));
    const sh = sheet(Object.entries(PH).map(([k, x]) => `<button class="btn wide ph-n" data-ph="${esc(k)}">📋 ${esc(k)} · nộp chung ${x.length} việc</button>`).join('') + `<div class="jobs">${le.map(x => jobCard(x)).join('')}</div>`, { title: `Chọn việc để nộp (${L.length})` });
    sh.el.addEventListener('click', e => { const p = e.target.closest('[data-ph]'); if (p) { sh.close(); return openPhieu(p.dataset.ph, t, refresh); }
      const b = e.target.closest('[data-job]'); if (!b) return; sh.close(); openSubmit(L.find(x => x.id == b.dataset.job), refresh); });
  } catch (e) { toast(errMsg(e), 'err'); }
}
