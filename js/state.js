/* Trạng thái dùng chung + các phép tính từ kho số (dùng bộ máy E của web cũ) */
import { api } from './api.js';
import { E } from './engine.js';
import { fold, vnDate, addDays, mondayOf, dowOf } from './ui.js';
import { SLOTS } from './config.js';

export const S = { me: null, staff: [], kv: {}, settings: {}, loadedAt: 0 };

export async function loadAll(force) {
  if (!force && Date.now() - S.loadedAt < 30e3) return S;
  const [staff, kv, settings] = await Promise.all([api.staff(), api.kv(), api.settings().catch(() => ({}))]);
  S.staff = staff; S.kv = kv; S.settings = settings; S.loadedAt = Date.now();
  E.load(kv);
  return S;
}
export const isQL = () => S.me?.role === 'ql';
export const isPG = () => S.me?.role === 'pg';
export const isTT = () => S.me?.role === 'tt';   // 🎓 Nhân viên thực tập: chỉ học, không nhận việc
export const staffById = id => S.staff.find(s => s.id === id);
export const nameOf = id => staffById(id)?.ngan || id;
export const workers = () => S.staff.filter(s => s.role !== 'ql');

/* ---- Lũy kế (LKNV) ---- */
export function lk() { const s = E.lastLK(); return s ? E.calcLK(s) : null; }
export function myLK(c = lk(), id = S.me?.id) {
  if (!c) return null; const st = staffById(id); if (!st) return null;
  return c.nv.find(n => String(n.ma) === String(st.id)) || c.nv.find(n => fold(n.ten) === fold(st.ten)) || null;
}
/* Xếp hạng tổng = điểm thi đua (số môn dự kiến về đích ÷ tổng môn × 100) + điểm doanh thu (% dự kiến hoàn thành) */
export function ranking(c = lk()) {
  if (!c) return [];
  const tot = c.rows.length || 1;
  const list = c.nv.map(n => ({ ...n, dTD: n.somon / tot * 100, dDT: n.p, diem: n.somon / tot * 100 + n.p }));
  list.forEach(a => a.hang = 1 + list.filter(b => b.diem > a.diem + 1e-9).length);
  return list.sort((a, b) => a.hang - b.hang);
}

/* ---- Doanh thu trong ngày ---- */
export function today() { const rt = E.lastOf('rt'), bc = E.lastOf('bccn'); const t = vnDate();
  const r = bc && bc.ngay === t ? bc : rt && rt.ngay === t ? rt : null; if (!r) return null;
  return { r, x: E.calcDay(r, r === bc ? 'bccn' : 'rt'), kind: r === bc ? 'bccn' : 'rt' }; }

/* ---- Lịch ca ---- */
export function weekOf(L, day) { // trả chỉ số cột của ngày trong lịch tuần L (theo "dd/mm"), -1 nếu không có
  if (!L || !L.ngay) return -1; const k = day.slice(8, 10) + '/' + day.slice(5, 7); return L.ngay.findIndex(n => n.includes(k));
}
const slotTxt = a => { if (!a || !a.length) return null; const s = [...a].sort((x, y) => x - y); const parts = []; let st = s[0], pv = s[0];
  for (const x of s.slice(1).concat([99])) { if (x !== pv + 1) { parts.push(SLOTS[st][0] + '–' + SLOTS[pv][1]); st = x; } pv = x; } return parts.join(', '); };
// Lịch tuần chứa ngày d: khoá riêng từng tuần (lichNV|<thứ 2>) trước, không có thì khoá cũ đồng bộ từ kho số
export const lichOf = (kind, day) => S.kv[kind + '|' + mondayOf(day)] || (weekOf(S.kv[kind], day) >= 0 ? S.kv[kind] : null);
export const pgCa = v => { const x = String(v || '').trim(); return /^s/i.test(x) ? 'Sáng' : /^ch/i.test(x) ? 'Chiều' : /^g/i.test(x) ? 'Gãy' : /^(off|ngh)/i.test(x) ? 'Off' : x; };
export function shiftOf(staff, day) { // {off, txt, label}
  if (!staff) return null;
  if (staff.role === 'pg') {
    const L = lichOf('lichPG', day), i = weekOf(L, day); if (i < 0) return null;
    const row = L.pg.find(r => fold(r[0]) === fold(staff.ngan)); if (!row) return null;
    const v = row[1][i] || '', ca = pgCa(v); if (!v || ca === 'Off') return { off: true, label: 'OFF', txt: 'Nghỉ' };
    const gio = (v.match(/\((.*)\)/) || [])[1] || { 'Sáng': row[2], 'Chiều': row[3], 'Gãy': row[4] }[ca] || ''; return { off: false, label: ca, txt: gio || v };
  }
  const L = lichOf('lichNV', day), i = weekOf(L, day); if (i < 0) return null;
  const row = L.nv.find(r => fold(r[0]) === fold(staff.ten)); if (!row) return null;
  const a = row[2][i] || []; if (!a.length) return { off: true, label: 'OFF', txt: 'Nghỉ' };
  const k = [...a].sort().join(''); const label = k === '123' ? 'Sáng' : (k === '456' || k === '45') ? 'Chiều' : a.length >= 5 ? 'Cả ngày' : 'Ca ' + a.join(',');
  return { off: false, label, txt: slotTxt(a), slots: a };
}
export const weekDays = (day = vnDate()) => { const m = mondayOf(day); return [0, 1, 2, 3, 4, 5, 6].map(i => addDays(m, i)); };

/* ---- Cam kết doanh thu: đã bán trong kỳ ----
   Chính: LKNV (lũy kế tháng) cuối − LKNV hết ngày trước kỳ. Ngày chưa có LKNV thì cộng BCCN ngày đó, hôm nay lấy realtime mới nhất.
   Thiếu LKNV đầu kỳ → quay về cộng BCCN từng ngày như cũ. */
const lkDays = () => Object.keys(S.kv).filter(k => /^lk\|\d{4}-\d{2}-\d{2}$/.test(k)).map(k => k.slice(3)).sort();
const dtOf = (r, staff) => { if (!r || !r.nv) return null; const k = Object.keys(r.nv).find(n => fold(n) === fold(staff.ten)); return k ? (+r.nv[k].dt || 0) : 0; };
export function soldIn(staff, from, to) {
  const t = vnDate(), cap = to < t ? to : addDays(t, -1), L = lkDays();
  const mo = d => d.slice(0, 7), dau = from.slice(8) === '01';
  let sum = 0, days = 0, last = null, base = 0, endD = null, nguon = [];
  const ends = L.filter(d => d >= from && d <= cap && mo(d) === mo(from));
  if (ends.length && (dau || L.includes(addDays(from, -1)))) {
    endD = ends[ends.length - 1]; base = dau ? 0 : dtOf(S.kv['lk|' + addDays(from, -1)], staff);
    sum = dtOf(S.kv['lk|' + endD], staff) - base;
    // kỳ sang tháng mới: cộng thêm lũy kế tháng sau (nếu tháng trước đã có LKNV tới cuối tháng)
    const cuoiT = addDays(mo(addDays(mo(endD) + '-28', 5)) + '-01', -1);
    if (endD === cuoiT) { const sau = L.filter(d => d > endD && d <= cap); if (sau.length) { endD = sau[sau.length - 1]; sum += dtOf(S.kv['lk|' + endD], staff); } }
    days = Math.round((new Date(endD) - new Date(from)) / 864e5) + 1; last = endD; nguon.push('LKNV hết ' + endD.slice(8) + '/' + endD.slice(5, 7));
  }
  let bc = 0; const thieu = [];
  for (let d = endD ? addDays(endD, 1) : from; d <= to && d <= t; d = addDays(d, 1)) {
    let r = S.kv['bccn|' + d], rt = false;
    if (!r && d === t) { const x = E.lastOf('rt'); if (x && x.ngay === t) { r = x; rt = true; } }
    if (!r || !r.nv) { if (d < t) thieu.push(d); continue; }
    sum += dtOf(r, staff); days++; last = d; if (rt) nguon.push('realtime hôm nay'); else bc++;
  }
  if (bc) nguon.push(bc + ' ngày BCCN');
  return { sum: Math.round(sum * 10) / 10, days, last, nguon: nguon.join(' + '), lk: !!endD, thieu, endD };
}
export function roundInfo(r) {
  const t = vnDate(); const total = Math.round((new Date(r.to_d) - new Date(r.from_d)) / 864e5) + 1;
  const left = t > r.to_d ? 0 : Math.round((new Date(r.to_d) - new Date(t > r.from_d ? t : r.from_d)) / 864e5) + 1;
  return { total, left, running: t >= r.from_d && t <= r.to_d, upcoming: t < r.from_d, ended: t > r.to_d };
}
/* Gợi ý doanh thu cam kết (Kha 28/12):
   • NV đang dự kiến < 100% target tháng → số cần bán từ sau LKNV tới hết kỳ để cuối kỳ dự kiến tháng lên 100%
   • Đã ≥ 100% → đưa dự kiến bằng mức dự kiến trung bình siêu thị, không thấp hơn sức bán hiện tại của chính NV
   Dự kiến tuyến tính: (lũy kế ÷ số ngày đã qua) × số ngày tháng. Kỳ sang tháng sau: các ngày tháng sau tính theo target tháng chia đều. */
export function suggestInfo(staff, r) {
  const c = lk(), me = myLK(c, staff.id); if (!c || !me || me.thieu || !c.nvT) return null;
  const den = c.s.den, N = c.N, dq = c.dq, ym = den.slice(0, 7), tu = addDays(den, 1) > r.from_d ? addDays(den, 1) : r.from_d;
  if (tu > r.to_d) return null;
  const e = r.to_d.slice(0, 7) === ym ? +r.to_d.slice(8) : N, sau = r.to_d.slice(0, 7) > ym ? +r.to_d.slice(8) : 0;
  const tren = me.p >= 100 - 1e-9, goal = tren ? c.st.p : 100, ngayKy = Math.max(0, e - dq) + sau;
  let x = Math.max(0, goal / 100 * c.nvT * e / N - me.dt) + goal / 100 * c.nvT / N * sau;
  const nhip = dq ? me.dt / dq * ngayKy : 0, giu = tren && nhip > x; if (giu) x = nhip;
  const so = Math.ceil(x); if (!(so > 0)) return null;
  const pc = v => Math.round(v) + '%', d2 = den.slice(8) + '/' + den.slice(5, 7);
  const txt = tren ? `Bạn đã dự kiến ${pc(me.p)} target tháng · gợi ý ${giu ? 'giữ sức bán hiện tại (' + (Math.round(me.dt / dq * 10) / 10) + ' tr/ngày)' : 'đưa dự kiến bằng trung bình siêu thị ' + pc(goal)}`
    : `Để dự kiến tháng của bạn từ ${pc(me.p)} lên 100% target`;
  return { so, txt: txt + ` · theo LKNV hết ${d2}`, ngay: ngayKy };
}
export function suggestCommit(staff, r) { const g = suggestInfo(staff, r); return g ? g.so : null; }
export { E, dowOf };
