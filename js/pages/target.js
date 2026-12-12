/* 🎯 Cập nhật target tháng: QL gửi ảnh bảng thi đua (+ ô doanh thu) khi công ty đổi target
   → AI đọc tên môn, đơn vị, target, dấu ★ ưu tiên → so với target đang dùng → QL xem bảng tăng / giảm / mới → lưu tg|YYYY-MM */
import { api } from '../api.js';
import { S } from '../state.js';
import { E } from '../engine.js';
import { esc, toast, errMsg, sheet, vnDate } from '../ui.js';
import { parseJ, toB64, N } from '../so-nhap.js';

const promptTG = () => `Bạn đọc ảnh chụp màn hình app bán hàng Điện Máy Xanh, siêu thị ${E.cfg().sieuThi}, để lấy TARGET THÁNG.
Đọc CHÍNH XÁC số như hiển thị: dấu phẩy là phân cách hàng nghìn, dấu chấm là thập phân ("1,446.31" = 1446.31).
Trả về DUY NHẤT một JSON object, một trong các loại:
1. Bảng thi đua CHƯƠNG TRÌNH | THỰC HIỆN | TARGET | % HT ...: {"loai":"td_tg","rows":[{"ten": tên chương trình đúng như ảnh (ghép đủ các dòng xuống hàng),"donVi":"DT" hoặc "SL" (nhãn nhỏ cạnh tên),"tg": số cột TARGET,"sao": true nếu có ngôi sao ★ trước tên}]}.
2. Các ô chỉ số doanh thu (DT quy đổi, % HT target DT "Dự kiến · target X"...): {"loai":"dt_tg","tg": số target doanh thu X (triệu), "dt": số DT quy đổi}.
3. Khác: {"loai":"khac"}.
Tên chương trình đang dùng, nếu là cùng môn thì ghi đúng tên này: ${(E.cfg().mon || []).map(m => m.n).join(' | ')}.
Chỉ trả JSON viết liền, không giải thích.`;

const thangNay = () => vnDate().slice(0, 7);
const thangSau = () => { const [y, m] = thangNay().split('-').map(Number); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`; };
const f2 = v => v == null ? '–' : E.fmt(v, v % 1 ? 2 : 0);

export function openTarget(onSaved) {
  let thang = thangNay(), files = [], busy = false, doc = null, boMat = false, doiSao = true, tgDT = null;
  const sh = sheet('', { title: '🎯 Cập nhật target tháng' });
  const box = sh.el;

  // so sánh ảnh vừa đọc với target tháng đang dùng
  function soSanh() {
    E.useM(thang + '-01'); const cf = E.cfg(), cu = cf.mon || [];
    const rows = [], seen = new Set();
    for (const r of doc.rows) {
      const ten = String(r.ten || '').replace(/\s+/g, ' ').trim(); const tg = N(r.tg); if (!ten || tg == null) continue;
      if ((cf.bo || []).some(b => E.nrm(b) === E.nrm(ten)) || ['baohiemtong', 'topzone'].includes(E.nrm(ten))) continue;   // shop không tính
      const m = E.matchMon(ten) || null, o = m && cu.find(x => x.n === m);
      const n = o ? o.n : ten; if (seen.has(n)) continue; seen.add(n);
      const u = /SL/i.test(r.donVi) ? 'SL' : 'DT';
      rows.push({ n, u: o ? o.u || u : u, cu: o ? o.tg : null, moi: tg, sao: !!r.sao, the: o ? (Math.abs((o.tg || 0) - tg) < 0.005 ? 'giu' : tg > (o.tg || 0) ? 'tang' : 'giam') : 'moi', alias: o && o.alias });
    }
    const mat = cu.filter(o => !seen.has(o.n));
    return { rows, mat, cf };
  }

  function draw() {
    let h = `<div class="seg">${[[thangNay(), 'Tháng này ' + thangNay().slice(5)], [thangSau(), 'Tháng sau ' + thangSau().slice(5)]].map(([k, t]) => `<button class="${k === thang ? 'on' : ''}" data-th="${k}">${t}</button>`).join('')}</div>`;
    h += `<p class="mut sm">Chụp <b>bảng thi đua siêu thị</b> (đủ các môn, thường 2 ảnh) và nếu có thì <b>ô % HT target DT</b>. AI đọc target từng môn + dấu ★ ưu tiên, so với target đang dùng để anh duyệt.</p>
      <label class="pick">📷 Chọn ảnh target <small>${files.length ? `Đã chọn ${files.length} ảnh` : 'Tối đa 4 ảnh'}</small><input id="tgf" type="file" accept="image/*" multiple hidden></label>`;
    if (files.length) h += `<ol class="upl">${files.map(f => `<li><span>${esc(f.name.slice(-28))}</span><span class="${f.err ? 't-err' : f.ok ? 't-ok' : 'mut'}">${esc(f.st || 'chờ đọc')}</span></li>`).join('')}</ol>
      <button class="btn wide" id="tgdoc" ${busy ? 'disabled' : ''}>${busy ? '🤖 AI đang đọc…' : '🤖 AI đọc target'}</button>`;
    if (doc) {
      const { rows, mat, cf } = soSanh();
      const dem = k => rows.filter(r => r.the === k).length, tag = { tang: '▲ tăng', giam: '▼ giảm', moi: '✚ mới', giu: '= giữ' };
      const sao = rows.filter(r => r.sao).map(r => r.n);
      h += `<div class="sep"></div><b>Tháng ${thang.slice(5)}/${thang.slice(0, 4)}: ${rows.length} môn đọc được</b>
        <div class="tgk"><span class="tang">▲ ${dem('tang')} tăng</span><span class="giam">▼ ${dem('giam')} giảm</span><span class="moi">✚ ${dem('moi')} mới</span><span>= ${dem('giu')} giữ</span></div>
        <table class="tb sm tgt"><thead><tr><th class="l">Môn</th><th>Cũ</th><th>Mới</th><th></th></tr></thead><tbody>${rows.map(r => `<tr class="${r.the}"><td class="l">${r.sao ? '★ ' : ''}${esc(r.n)} <small class="mut">${r.u}</small></td><td>${f2(r.cu)}</td><td><b>${f2(r.moi)}</b></td><td>${tag[r.the]}${r.cu ? ` <small>${r.moi >= r.cu ? '+' : ''}${E.fmt((r.moi / r.cu - 1) * 100, 0)}%</small>` : ''}</td></tr>`).join('')}</tbody></table>`;
      if (mat.length) h += `<label class="chk"><input type="checkbox" id="bomat" ${boMat ? 'checked' : ''}><span>Bỏ ${mat.length} môn không có trong ảnh<br><small class="mut">${esc(mat.map(o => o.n).join(' · '))}</small></span></label>
        <p class="mut sm">Không tick = giữ nguyên các môn đó (khi ảnh chưa chụp đủ).</p>`;
      if (sao.length) h += `<label class="chk"><input type="checkbox" id="doisao" ${doiSao ? 'checked' : ''}><span>Môn ưu tiên theo dấu ★: ${esc(sao.join(' · '))}<br><small class="mut">đang dùng: ${esc((cf.uuTien || []).join(' · ') || '–')}</small></span></label>`;
      const stCu = cf.tgDT || (cf.mtNV || 0) * ((cf.nv || []).length || 7);
      h += `<label class="fld">Target doanh thu siêu thị tháng (triệu, trước khi nâng 120%)<input id="tgdt" type="number" step="0.01" inputmode="decimal" value="${tgDT ?? (cf.tgDT || '')}" placeholder="đang tính ${E.fmt(stCu, 0)} = MT × số NV"></label>
        <button class="btn wide" id="tgluu">💾 Lưu target tháng ${thang.slice(5)}</button>`;
    }
    box.innerHTML = h;
  }

  sh.el.addEventListener('change', e => {
    if (e.target.id === 'tgf') { files = [...e.target.files].slice(0, 4).map(f => ({ f, name: f.name })); doc = null; draw(); }
    if (e.target.id === 'bomat') boMat = e.target.checked;
    if (e.target.id === 'doisao') doiSao = e.target.checked;
    if (e.target.id === 'tgdt') tgDT = N(e.target.value);
  });
  sh.el.addEventListener('click', async e => {
    const th = e.target.closest('[data-th]'); if (th) { thang = th.dataset.th; return draw(); }
    if (e.target.id === 'tgdoc' && !busy) {
      busy = true; draw(); const rows = [];
      await Promise.all(files.map(async F => {
        try { F.st = 'AI đang đọc…'; F.err = F.ok = 0; draw();
          const it = parseJ(await api.soDoc(promptTG(), await toB64(F.f)));
          it.forEach(x => { if (x.loai === 'td_tg') rows.push(...(x.rows || [])); if (x.loai === 'dt_tg' && N(x.tg)) tgDT = N(x.tg); });
          F.ok = 1; F.st = '✔ ' + it.map(x => x.loai === 'td_tg' ? (x.rows || []).length + ' môn' : x.loai === 'dt_tg' ? 'target DT ' + E.fmt(N(x.tg), 0) : 'ảnh khác').join(', ');
        } catch (err) { F.err = 1; F.st = errMsg(err); }
      }));
      busy = false; doc = rows.length ? { rows } : null; if (!rows.length && tgDT == null) toast('Chưa đọc được bảng target nào', 'err');
      if (!rows.length && tgDT != null) doc = { rows: [] };
      return draw();
    }
    if (e.target.id === 'tgluu') {
      const b = e.target; b.disabled = true; b.textContent = 'Đang lưu…';
      try {
        const { rows, mat, cf } = soSanh(), cuRec = S.kv['tg|' + thang] || {};
        const giu = boMat ? [] : mat.map(o => ({ ...o }));
        const mon = [...rows.map(r => ({ n: r.n, u: r.u, tg: r.moi, ...(r.alias ? { alias: r.alias } : {}) })), ...giu];
        if (!mon.length) throw new Error('Chưa có môn nào để lưu');
        const sao = rows.filter(r => r.sao).map(r => r.n);
        const val = { ...cuRec, thang, mon, uuTien: doiSao && sao.length ? sao : (cuRec.uuTien || cf.uuTien || []), capNhat: new Date().toISOString() };
        if (tgDT) val.tgDT = tgDT;
        await api.soLuu('tg|' + thang, val);
        S.kv = { ...S.kv, ['tg|' + thang]: val }; E.load(S.kv);
        const dem = k => rows.filter(r => r.the === k).length;
        toast(`Đã lưu target tháng ${thang.slice(5)}: ${dem('tang')} tăng · ${dem('giam')} giảm · ${dem('moi')} mới${boMat && mat.length ? ` · bỏ ${mat.length}` : ''}`, 'ok');
        sh.close(); onSaved && onSaved();
      } catch (err) { toast(errMsg(err), 'err'); b.disabled = false; b.textContent = '💾 Lưu target tháng'; }
    }
  });
  draw();
}
