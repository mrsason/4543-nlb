/* Lớp dữ liệu: Supabase thật, hoặc bản xem thử (?demo) chạy trong máy với số liệu mẫu */
import { SUPABASE_URL, SUPABASE_ANON, QL_LOGIN, TRE_TU } from './config.js';
export const treTu = (t = vnDate()) => { const m = t.slice(0, 8) + '01'; return m > TRE_TU ? m : TRE_TU; };
import { fold, vnDate, addDays, compress } from './ui.js';
import { ganQC } from './qc.js';

const DEMO = new URLSearchParams(location.search).has('demo') || SUPABASE_URL.startsWith('__');
export const isDemo = DEMO;
let DEMO_IN = null;

const emailOf = id => id === QL_LOGIN.id ? 'ql23989@dmx4543.app' : 'nv' + fold(id) + '@dmx4543.app';
const pwOf = (id, input) => 'dmx4543#' + fold(input);
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(new Error('Không đọc được ảnh')); r.readAsDataURL(blob); });
/* đăng nhập bằng mật khẩu chung của quản lý → bật quyền quản lý trong tài khoản Thực tập (lưu trên máy này) */
export const MASTER_KEY = 'dmx4543-qlpw';
/* 🏍 việc đi đôi (roadshow, grp "cap:…"): gắn j.ban = mã các bạn đi chung để thẻ việc ghi tên */
const ganBan = L => { const N = {}; for (const j of L) if (String(j.grp || '').startsWith('cap:') && j.status !== 'off') (N[j.grp] ||= []).push(j.staff_id);
  for (const j of L) if (String(j.grp || '').startsWith('cap:')) j.ban = (N[j.grp] || []).filter(id => id !== j.staff_id); return L; };
const masterFlag = on => { try { on ? localStorage.setItem(MASTER_KEY, '1') : localStorage.removeItem(MASTER_KEY); } catch (e) { } };
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

/* =====================================================================
   Supabase thật
   ===================================================================== */
async function real() {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm');
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON, { auth: { persistSession: true, storageKey: 'dmx4543-auth' } });
  const chk = ({ data, error }) => { if (error) throw error; return data; };
  let ME = null;
  const api = {
    sb,
    async session() {
      const { data } = await sb.auth.getSession(); if (!data.session) return null;
      const em = data.session.user.email;
      ME = chk(await sb.from('staff').select('*').eq('email', em).maybeSingle());
      return ME;
    },
    async login(id, input) {
      masterFlag(false);
      const { error } = await sb.auth.signInWithPassword({ email: emailOf(id), password: pwOf(id, input) });
      if (error) {
        if (!/Invalid login/i.test(error.message)) throw new Error(error.message);
        // thử mật khẩu chung của quản lý
        const r = await fetch(SUPABASE_URL + '/functions/v1/push', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON, Authorization: 'Bearer ' + SUPABASE_ANON }, body: JSON.stringify({ mode: 'master', id, pw: input }) });
        const j = await r.json().catch(() => ({}));
        if (!j.token_hash) throw new Error(r.status === 429 ? j.error : 'Sai mật khẩu');
        const v = await sb.auth.verifyOtp({ token_hash: j.token_hash, type: 'magiclink' });
        if (v.error) throw new Error(v.error.message);
        masterFlag(true);   // vào bằng mật khẩu chung của quản lý (dùng cho quyền QL trong tài khoản Thực tập)
      }
      const me = await api.session(); if (!me) { await sb.auth.signOut(); throw new Error('Tài khoản chưa được kích hoạt'); }
      return me;
    },
    // ---- lịch tuần ----
    async fn(mode, body = {}) { // gọi máy chủ, trả lỗi tiếng Việt rõ ràng
      const { data: ss } = await sb.auth.getSession();
      let r; try { r = await fetch(SUPABASE_URL + '/functions/v1/push', { method: 'POST', signal: AbortSignal.timeout ? AbortSignal.timeout(170e3) : undefined, headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON, Authorization: 'Bearer ' + (ss.session?.access_token || SUPABASE_ANON) }, body: JSON.stringify({ mode, ...body }) }); }
      catch (e) { throw new Error(e?.name === 'TimeoutError' || e?.name === 'AbortError' ? 'Máy chủ trả lời quá lâu – anh bấm lại giúp em' : 'Mạng chập chờn, chưa gửi được lên máy chủ – anh bấm lại giúp em'); }
      const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || 'Máy chủ lỗi ' + r.status); return j;
    },
    // 📸 ảnh đăng fanpage: tải thẳng lên kho ảnh (không nhồi base64 vào yêu cầu) → trả đường dẫn cho anh_dang
    async anhUp(blob) { const path = `repost/tay_${Date.now()}.jpg`;
      chk(await sb.storage.from('proof').upload(path, blob, { contentType: 'image/jpeg', upsert: false })); return path; },
    // 📌 link ghim: ảnh minh hoạ + tiêu đề / nội dung (AI đọc từ ảnh chụp màn hình bài)
    async ghimAnh(blob) { const path = `ghim/g_${Date.now()}.jpg`; chk(await sb.storage.from('proof').upload(path, blob, { contentType: 'image/jpeg', upsert: false }));
      return `${SUPABASE_URL}/storage/v1/object/public/proof/${path}`; },
    async ghimNd(k, t, tt, img) { return chk(await sb.rpc('bai_ghim_nd', { p_k: k, p_t: t, p_tt: tt || null, p_img: img || null })); },
    async anhLog(mode, loi, kb) { try { await sb.from('anh_log').insert({ mode, ok: !loi, loi: loi ? String(loi).slice(0, 500) : null, kb: kb || null, by: ME?.id || null }); } catch (e) { } },
    async lichPG(force) { return api.fn('lich_pg', { force: !!force }); },
    // ---- số liệu: AI đọc 1 ảnh (b64 JPEG) → chữ JSON thô; lưu số đã kiểm ----
    // AI Google quá tải (503/429/mạng chập chờn) → tự chờ rồi thử lại tối đa 4 lần; onWait(giây còn, lần) để hiện đếm ngược
    async soDoc(prompt, b64, onWait) { for (let k = 0; ; k++) { try { return (await api.fn('so_doc', { prompt, img: { m: 'image/jpeg', b: b64 } })).txt; } catch (e) {
      if (k >= 4 || !QT.test(String(e?.message || e))) throw e;
      for (let s = [8, 15, 25, 40][k]; s > 0; s--) { onWait?.(s, k + 1); await new Promise(r => setTimeout(r, 1000)); } } } },
    async inGui(ten, pages) { return chk(await sb.rpc('in_gui', { p_ten: ten, p_pages: pages })); },
    async inTt(id) { return chk(await sb.rpc('in_tt', { p_id: id ?? null })); },
    async popupAnh(b64) { return (await api.fn('popup_anh', { img: { m: 'image/jpeg', b: b64 } })).items || []; },
    async soLuu(key, val) { return chk(await sb.rpc('so_luu', { p_key: key, p_val: val })); },
    async soGs(key, warn) { return api.fn('so_gs', { key, warn }); },
    async heSoGs(dt, td) { return api.fn('so_heso', { dt, td }); },
    async soAnh(p) { return api.fn('so_anh', p); },
    async gsNoiLai() { return chk(await sb.rpc('gs_noi_lai')); },
    async lichAnh(kind, files) {
      const imgs = [];
      for (const f of files) { const b = await compress(f, 2000, 0.85); imgs.push({ m: 'image/jpeg', b: await b64(b) }); }
      return api.fn('lich_anh', { kind, imgs });
    },
    async lichLuu(kind, monday, val) { return chk(await sb.rpc('lich_luu', { p_kind: kind, p_monday: monday, p_val: val, p_nguon: 'anh' })); },
    async lichVe() { return chk(await sb.rpc('lich_ve')); },
    async imgUpload(kind, file) {
      const blob = await compress(file, 1800, 0.85); // ảnh báo cáo cần nét chữ
      const path = `baocao/${kind}-${Date.now()}.jpg`;
      chk(await sb.storage.from('proof').upload(path, blob, { contentType: 'image/jpeg', upsert: false }));
      chk(await sb.rpc('img_set', { p_kind: kind, p_url: sb.storage.from('proof').getPublicUrl(path).data.publicUrl, p_name: file.name || null }));
    },
    async changePw(pw) { const { error } = await sb.auth.updateUser({ password: 'dmx4543#' + fold(pw), data: { pw_doi: true } }); if (error) throw new Error(error.message); },
    // 29/12: NV / PG chưa tự đặt mật khẩu riêng → bắt đặt 4 số (vào bằng mật khẩu chung của QL thì bỏ qua)
    async canDoiMk() { try { if (localStorage.getItem(MASTER_KEY) === '1') return false; } catch (e) { }
      const { data } = await sb.auth.getUser(); return !!data?.user && data.user.user_metadata?.pw_doi !== true; },
    async logout() { masterFlag(false); await sb.auth.signOut(); ME = null; },
    async loginList() { return chk(await sb.rpc('login_list')) || []; },
    async staff() { return chk(await sb.from('staff').select('*').eq('active', true).neq('role', 'tt').order('sort')); },
    async staffAll() { return chk(await sb.from('staff').select('*').in('role', ['nv', 'pg']).order('sort')); },
    // 🎓 Nhân viên thực tập: danh sách nghiệp vụ (_ds) + tiến độ từng bạn (nv|<tên>) · AI trả lời từ tài liệu
    async ttAll() { return chk(await sb.from('tt_hoc').select('key,val')); },
    async ttSet(key, val) { chk(await sb.from('tt_hoc').upsert({ key, val, updated_at: new Date().toISOString() })); },
    async ttDel(key) { chk(await sb.from('tt_hoc').delete().eq('key', key)); },
    async ttHoi(q, doc) { return api.fn('tt_hoi', { q, doc }); },
    async settings() { const r = chk(await sb.from('settings').select('key,val')); return Object.fromEntries(r.map(x => [x.key, x.val])); },
    async kv() {
      const t = vnDate(), m2 = addDays(t, -62);
      const [a, b, c, d] = await Promise.all([
        sb.from('kv').select('key,val').not('key', 'like', 'lk|%').not('key', 'like', 'rt|%').not('key', 'like', 'bccn|%').not('key', 'like', 'arch|%'),
        // lọc bằng like (không dùng khoảng 'lk|' … 'lk|~': máy chủ so chuỗi bỏ qua ký tự | và ~ nên trả về 0 dòng)
        sb.from('kv').select('key,val').like('key', 'lk|%'),
        sb.from('kv').select('key,val').like('key', 'bccn|%'),
        sb.from('kv').select('key,val').like('key', 'rt|%'),
      ]);
      const giu = (k, from) => k.slice(k.indexOf('|') + 1, k.indexOf('|') + 11) >= from;
      const o = {}; for (const x of chk(a)) o[x.key] = x.val;
      for (const x of chk(b)) if (giu(x.key, m2)) o[x.key] = x.val;
      for (const x of chk(c)) if (giu(x.key, m2)) o[x.key] = x.val;
      for (const x of chk(d)) if (giu(x.key, addDays(t, -2))) o[x.key] = x.val;
      return o;
    },
    async generate(day) { try { await sb.rpc('rt_generate', { p_day: day }); } catch (e) { /* không chặn */ } },
    async jobs(from, to = from) { return ganBan(chk(await sb.from('jobs').select('*').gte('day', from).lte('day', to).order('due_at'))); },
    async seen(ids) { if (ids.length) await sb.rpc('job_seen', { p_ids: ids }); },
    async submit(job, files, note, onStep) {
      const photos = []; let tk = null;
      if (files.length) try { tk = chk(await sb.rpc('upload_ticket', { p_id: job.id })); } catch (e) { tk = null; }
      const one = async (f, i) => {
        const vid = /^video/.test(f.type), blob = vid ? f : f.type === 'image/jpeg' && f.size < 120e3 ? f : await compress(f);
        if (vid && !(tk && tk.url)) throw new Error('Clip chỉ lưu được vào Drive – báo quản lý kiểm Cài đặt lưu ảnh');
        if (tk && tk.url) { // lưu thẳng vào Google Drive của quản lý (đúng thư mục)
          const b = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
          const res = await (await fetch(tk.url, { method: 'POST', body: JSON.stringify({ m: tk.m, h: tk.h, i, b, ...(vid ? { mt: f.type || 'video/mp4' } : {}) }) })).json();
          if (vid && res.ok) return { u: 'https://drive.google.com/file/d/' + res.id + '/view', f: res.id, t: new Date().toISOString(), v: 1 };
          if (!res.ok) throw new Error('Lưu Drive lỗi: ' + res.error);
          return { u: res.u, f: res.id, t: new Date().toISOString() };
        }
        const path = `${job.staff_id}/${job.day}/${uid()}.jpg`;
        chk(await sb.storage.from('proof').upload(path, blob, { contentType: 'image/jpeg', upsert: false }));
        return { u: sb.storage.from('proof').getPublicUrl(path).data.publicUrl, t: new Date().toISOString() };
      };
      let done = 0; const list = [...files]; const res = new Array(list.length);
      await Promise.all([0, 1, 2].map(async w => { for (let i = w; i < list.length; i += 3) { res[i] = await one(list[i], i); onStep && onStep(++done, list.length); } }));
      photos.push(...res);
      return chk(await sb.rpc('job_submit', { p_id: job.id, p_photos: photos, p_note: note || null }));
    },
    /* 📸 biên bản cam kết đã ký → Drive (07_DU_LIEU / Biên bản cam kết 4543 / <mã> - <họ tên>) */
    async bbLuu(staff, from, to, files, onStep) {
      const tk = chk(await sb.rpc('bb_ticket', { p_staff: staff, p_from: from, p_to: to })); if (!tk?.url) throw new Error('Chưa cài thư mục Drive');
      const out = []; let i = 0;
      for (const f of files) { const pdf = f.type === 'application/pdf'; if (pdf && f.size > 7.5e6) throw new Error('File PDF quá 7,5 MB');
        const blob = pdf ? f : await compress(f, 2400, 0.85);
        const b = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
        const res = await (await fetch(tk.url, { method: 'POST', body: JSON.stringify({ m: tk.m, h: tk.h, i, b, mt: pdf ? 'application/pdf' : 'image/jpeg' }) })).json();
        if (!res.ok) throw new Error('Lưu Drive lỗi: ' + res.error);
        const row = { staff_id: staff, from_d: from, to_d: to, u: res.u, f: res.id, dir: res.dir, mt: pdf ? 'pdf' : 'jpg' };
        chk(await sb.from('bb_luu').insert(row)); out.push(row); i++; onStep && onStep(i, files.length); }
      return out;
    },
    async bbList(from) { return chk(await sb.from('bb_luu').select('*').eq('from_d', from).order('at')); },
    async dayOff(on, day) { chk(await sb.rpc('day_off', { p_day: day || null, p_on: on })); },
    async isOff(day) { return !!chk(await sb.from('day_offs').select('day').eq('staff_id', ME.id).eq('day', day)).length; },
    async assign(p) { const r = chk(await sb.rpc('job_assign', { p: ganQC(p) })); api.notify(r.batch).catch(() => {}); return r; },
    async notify(batch) { return sb.functions.invoke('push', { body: { mode: 'notify', batch } }); },
    async updateJob(id, patch, grp) { chk(grp ? await sb.from('jobs').update(patch).eq('grp', grp) : await sb.from('jobs').update(patch).eq('id', id)); },
    async setSetting(key, val) { chk(await sb.from('settings').upsert({ key, val, updated_at: new Date().toISOString() })); },
    async setPrivate(key, val) { chk(await sb.rpc('set_private', { p_key: key, p_val: val })); },
    async privateStatus() { return chk(await sb.rpc('private_status')) || {}; },
    async kdSheet(link) { return api.fn('kd_sheet', { link }); },
    async kdLuu(p) { return chk(await sb.rpc('kd_luu', { p })); },
    async treThang() {   // ưu tiên hàm SQL tre_thang; chưa có thì tự đếm (NV được xem việc cả shop)
      const r = await sb.rpc('tre_thang'); if (!r.error) return r.data;
      const t = vnDate(), now = new Date().toISOString();
      const [st, js] = await Promise.all([api.staff(), sb.from('jobs').select('staff_id,status,late').gte('day', treTu(t)).lte('day', t)
        .or(`and(status.eq.done,late.eq.true),and(status.eq.todo,due_at.lt.${now})`).limit(5000).then(chk)]);
      return st.filter(s => s.role === 'nv').map(s => { const m = js.filter(j => j.staff_id === s.id), tre = m.filter(j => j.status === 'done').length;
        return { id: s.id, ngan: s.ngan, ten: s.ten, so: m.length, tre, qh: m.length - tre }; }).sort((a, b) => b.so - a.so || 0);
    },
    async jobsBy(f) { const out = [];   // tải theo trang 1.000 dòng, không cắt ở 500
      for (let i = 0; i < 20; i++) { let q = sb.from('jobs').select('*').gte('day', f.from); if (f.cat) q = Array.isArray(f.cat) ? q.in('cat', f.cat) : q.eq('cat', f.cat); if (f.staff) q = q.eq('staff_id', f.staff);
        const r = chk(await q.order('day', { ascending: false }).order('id').range(i * 1000, i * 1000 + 999)); out.push(...r); if (r.length < 1000) break; }
      return out; },
    async deleteJob(id) { chk(await sb.from('jobs').delete().eq('id', id)); },
    /* huỷ việc từ ngày này về sau: việc cố định → tắt luôn mẫu; việc giao riêng → cùng tên (1 NV hoặc tất cả) */
    async huyTuNay(j, all, ly) { let q = sb.from('jobs').update({ status: 'off', off_reason: ly }).gte('day', j.day).eq('status', 'todo');
      if (j.template_id) q = q.eq('template_id', j.template_id); else { q = q.is('template_id', null).eq('title', j.title); if (!all) q = q.eq('staff_id', j.staff_id); }
      const r = chk(await q.select('id')); if (j.template_id) chk(await sb.from('job_templates').update({ active: false }).eq('id', j.template_id)); return r.length; },
    async templates() { return chk(await sb.from('job_templates').select('*').order('sort')); },
    async saveTemplate(t) { const { id, ...rest } = ganQC(t); if (id) { const r = chk(await sb.from('job_templates').update(rest).eq('id', id).select('id')); if (!r || !r.length) throw new Error('Không tìm thấy việc cố định #' + id); } else chk(await sb.from('job_templates').insert(rest)); },
    async deleteTemplate(id) { chk(await sb.from('job_templates').delete().eq('id', id)); },
    async routes() { return chk(await sb.from('routes').select('*').eq('active', true).order('km')); },
    async sinhNhat() { return chk(await sb.rpc('sinh_nhat')) || []; },
    async snChuc(id) { chk(await sb.from('sn_chuc').upsert({ day: vnDate(), staff_id: id, by: ME.id }, { onConflict: 'day,staff_id,by', ignoreDuplicates: true })); },
    async snChucList() { return chk(await sb.from('sn_chuc').select('staff_id,by').eq('day', vnDate())); },
    async hoSo() { return chk(await sb.from('staff_hs').select('*')); },
    async hoSoSave(r) { chk(await sb.from('staff_hs').upsert({ ...r, updated_at: new Date().toISOString() })); },
    async baiList() { return chk(await sb.from('bai_share').select('*').order('lay_at', { ascending: false }).limit(60)); },
    async baiXet(k, act) { chk(await sb.rpc('bai_xet', { p_k: k, p_act: act })); },
    async baiGhim(u, t) { return chk(await sb.rpc('bai_ghim', { p_u: u, p_t: t || null })); },
    async baiLay() { return api.fn('bai_lay'); },
    async repostList() { return chk(await sb.from('repost').select('id,page,src_url,src_time,goc,bai,imgs,status,ly_do,fb_url,lay_at,xet_by').not('status', 'in', '(cu,moi)').order('lay_at', { ascending: false }).limit(30)); },
    async repostDang(id, bai) { return api.fn('repost_dang', { id, bai }); },
    async repostBo(id) { return api.fn('repost_bo', { id }); },
    /* Trợ lý AI chạy nền trên máy chủ: lấy số phiếu rồi hỏi lại kết quả → mất sóng, tắt màn hình, chuyển app vẫn không mất câu trả lời */
    async aiLenh(p, onWait) {
      const t0 = new Date(Date.now() - 5000).toISOString(); let id = null;
      try { id = (await api.fn('ai_lenh', { ...p, bg: true })).id; }
      catch (e) { if (/Chỉ quản lý|Nhập nội dung|khoá/.test(e.message || '')) throw e; }   // lỗi mạng: máy chủ có thể vẫn đã nhận → tìm phiếu theo nội dung
      for (let i = 0; i < 90; i++) {
        await new Promise(r => setTimeout(r, i < 5 ? 1500 : 2500)); onWait && onWait(i);
        let q = sb.from('ai_log').select('id,tra');
        q = id ? q.eq('id', id) : q.eq('by', ME.id).gte('luc', t0).like('hoi', String(p.text || '').slice(0, 2000).replace(/[%_]/g, '') + '%').order('id', { ascending: false }).limit(1);
        const { data } = await q; const r = data?.[0]; if (r) id = r.id;
        if (r?.tra) { if (r.tra.loi) throw new Error(r.tra.loi); return { ...r.tra, _id: r.id }; }
      }
      throw new Error('Trợ lý AI trả lời quá lâu, anh thử lại giúp em');
    },
    async giaHan(v) { const L = chk(await (() => { let q = sb.from('jobs').select('id,day').eq('status', 'todo').eq('day', v.ngay).ilike('title', '%' + String(v.tim || '').replace(/[%_]/g, '') + '%');
        if (Array.isArray(v.ai) && v.ai.length) q = q.in('staff_id', v.ai); return q; })());
      if (L.length) chk(await sb.from('jobs').update({ due_at: new Date(v.ngay + 'T' + v.due_hm + ':00+07:00').toISOString(), remind_at: null, overdue_at: null }).in('id', L.map(j => j.id))); return L.length; },
    async nhoList() { return chk(await sb.from('ai_nho').select('*').order('id')); },
    async nhoAdd(t, loai) { chk(await sb.from('ai_nho').insert({ noi_dung: t, loai: ['kiem_anh', 'dang_bai', 'ten_cam'].includes(loai) ? loai : 'tro_ly' })); }, async nhoSet(id, p) { chk(await sb.from('ai_nho').update(p).eq('id', id)); },
    async aiLam(id, lam) { if (id) await sb.from('ai_log').update({ lam }).eq('id', id); },
    async aiLog(n = 120) { return chk(await sb.from('ai_log').select('id,luc,hoi,tra,lam').order('id', { ascending: false }).limit(n)); },
    /* QL bảo AI: ảnh AI báo lỗi là đúng (cho qua, AI kiểm ảnh tự học) hoặc bắt nộp lại */
    async duyetAnh(v) { let q = sb.from('jobs').select('id,grp').eq('status', 'done').eq('ai_status', 'bad').ilike('title', '%' + String(v.tim || '').replace(/[%_]/g, '') + '%');
      if (v.ngay) q = q.eq('day', v.ngay); else q = q.gte('day', addDays(vnDate(), -7));
      if (Array.isArray(v.ai) && v.ai.length) q = q.in('staff_id', v.ai);
      const L = chk(await q), seen = new Set(), ds = L.filter(j => !j.grp || (!seen.has(j.grp) && seen.add(j.grp)));
      for (const j of ds) { if (v.kq === 'lam_lai') await api.yeuCau(j.id, v.ly_do || 'Quản lý yêu cầu nộp lại', true); else await api.updateJob(j.id, { ai_status: 'ok_ql' }, j.grp); }
      return ds.length; },
    async ycList() { return chk(await sb.from('ai_yc').select('*').order('id', { ascending: false }).limit(50)); },
    async ycAdd(hoi, mo_ta) { chk(await sb.from('ai_yc').insert({ hoi, mo_ta })); }, async ycSet(id, p) { chk(await sb.from('ai_yc').update(p).eq('id', id)); },
    async huyViec(v) { let q = sb.from('jobs').update({ status: 'off', off_reason: 'QL huỷ (Trợ lý AI): ' + (v.ly_do || '') }).eq('status', 'todo').ilike('title', '%' + String(v.tim || '').replace(/[%_]/g, '') + '%').gte('day', v.tu).lte('day', v.den || v.tu);
      if (Array.isArray(v.ai) && v.ai.length) q = q.in('staff_id', v.ai); return chk(await q.select('id')).length; },
    /* 💬 Fanpage Chat: đọc thẳng bảng fp_* (chỉ NV + QL), mọi thao tác qua máy chủ fanpage */
    async fp(mode, body = {}) { const { data: ss } = await sb.auth.getSession(); let r;
      try { r = await fetch(SUPABASE_URL + '/functions/v1/fanpage', { method: 'POST', signal: AbortSignal.timeout ? AbortSignal.timeout(120e3) : undefined, headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON, Authorization: 'Bearer ' + (ss.session?.access_token || SUPABASE_ANON) }, body: JSON.stringify({ mode, ...body }) }); } catch (e) { throw new Error('Mạng chập chờn, chưa gửi được. Bấm lại giúp em'); }
      const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || 'Máy chủ lỗi ' + r.status); return j; },
    async fpDoc(k, id) { const T = t => sb.from('fp_' + t), cfg = async () => (chk(await T('cfg').select('v').eq('k', 'cfg').maybeSingle()))?.v || {}, tu = addDays(vnDate(), -6);
      if (k === 'mo') { const [a, b] = await Promise.all([T('khach').select('*').eq('id', id).maybeSingle(), T('tin').select('*').eq('kh', id).order('at', { ascending: false }).limit(80)]); return { k: chk(a), tin: chk(b).reverse() }; }
      const [c, g] = await Promise.all([cfg(), T('gia').select('*').gte('d', tu).order('d', { ascending: false })]), gia = chk(g), o = { cfg: c, giaCho: gia.filter(x => !x.ok && !x.bad && (!x.t || x.t >= vnDate())).length };
      if (k === 'tin') { o.khach = chk(await T('khach').select('id,ten,st,boss,nguy,why,phone,cho_tu,by,by_ten,unr,nhap,last_at,last_txt').eq('thu', false).order('last_at', { ascending: false }).limit(80)); o.cho = o.khach.filter(x => x.st === 'wait' || x.st === 'call' || x.unr || x.nhap).length; }
      if (k === 'gia') { o.gia = gia; o.ts = chk(await T('ts').select('*').order('at', { ascending: false })); }
      if (k === 'xuka') { const [b, d, t] = await Promise.all([T('bc').select('*').order('day', { ascending: false }).limit(1).maybeSingle(), T('day').select('*').order('id', { ascending: false }), ME.role === 'ql' ? T('tin').select('mid,vai,txt').eq('kh', 'thu_' + ME.id).order('at').limit(200) : { data: [] }]); o.bc = chk(b); o.day = chk(d); o.thu = chk(t); }
      return o; },
    async fpCho() { return chk(await sb.from('fp_khach').select('id').eq('thu', false).or('st.in.(wait,call),unr.gt.0,nhap.not.is.null')).length; },
    async nhan(to, title, body, url) { return api.fn('nhan', { to, title, body, url }); },
    async nhacAdd(rows) { chk(await sb.from('nhac').insert(rows)); },
    async canDuyet() { return chk(await sb.from('jobs').select('*').gte('day', addDays(vnDate(), -7)).or('and(ai_status.eq.bad,status.eq.done),and(xin_mien.not.is.null,xin_kq.is.null)').order('day', { ascending: false }).limit(60)); },
    async xinMien(id, ly) { chk(await sb.rpc('job_xin_mien', { p_id: id, p_ly: ly })); },
    async yeuCau(id, note, lai) { return chk(await sb.rpc('job_yeu_cau', { p_id: id, p_note: note, p_lai: !!lai })); },
    async baoLai(id) { return chk(await sb.rpc('job_bao_lai', { p_id: id })); },
    async ycCu(tpl, cat) { const r = await sb.rpc('yc_cu', { p_template: tpl || null, p_cat: cat || null }); return r.error ? [] : r.data || []; },
    async mienDuyet(id, ok) { chk(await sb.rpc('job_mien_duyet', { p_id: id, p_ok: ok })); },
    async rounds() { return chk(await sb.from('commit_rounds').select('*').gte('to_d', addDays(vnDate(), -45)).order('from_d', { ascending: false })); },
    async commitments(ids) { return ids.length ? chk(await sb.from('commitments').select('*').in('round_id', ids)) : []; },
    async commitSave(round, target, plan, td = []) { chk(await sb.rpc('commit_save', { p_round: round, p_target: target, p_plan: plan, p_td: td })); },
    async roundSave(r) { const { id, ...rest } = r; return chk(id ? await sb.from('commit_rounds').update(rest).eq('id', id).select().single() : await sb.from('commit_rounds').insert({ ...rest, created_by: ME.id }).select().single()); },
    async roundDelete(id) { chk(await sb.from('jobs').update({ status: 'off', off_reason: 'QL xoá kỳ cam kết' }).eq('cm_round', id).eq('status', 'todo')); chk(await sb.from('commit_rounds').delete().eq('id', id)); },
    /* dọn việc báo cáo cam kết của kỳ đã xoá (còn sót) → huỷ, không tính trễ */
    async cmDon() { const L = chk(await sb.from('jobs').select('id,cm_round').eq('cat', 'camket').eq('status', 'todo').not('cm_round', 'is', null).gte('day', addDays(vnDate(), -3)));
      const ids = [...new Set(L.map(j => j.cm_round))]; if (!ids.length) return 0;
      const co = new Set(chk(await sb.from('commit_rounds').select('id').in('id', ids)).map(r => r.id)), mo = ids.filter(i => !co.has(i)); if (!mo.length) return 0;
      const n = L.filter(j => mo.includes(j.cm_round)).length;
      chk(await sb.from('jobs').update({ status: 'off', off_reason: 'QL xoá kỳ cam kết' }).in('cm_round', mo).eq('status', 'todo')); return n; },
    async pushKey() { const s = await api.settings(); return s.VAPID_PUBLIC || null; },
    async pushSave(sub) { const j = sub.toJSON(); chk(await sb.rpc('push_subscribe', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_ua: navigator.userAgent.slice(0, 120) })); },
    async pushTest() { return sb.functions.invoke('push', { body: { mode: 'test' } }); },
    async luotMo(trang) { try { await sb.rpc('luot_mo', { p_trang: trang }); } catch (e) { /* không chặn */ } },
    async notifs() { return chk(await sb.from('push_log').select('*').eq('staff_id', ME.id).gte('created_at', new Date(Date.now() - 30 * 864e5).toISOString()).order('created_at', { ascending: false }).limit(100)); },
    async notifRead(id) { await sb.rpc('notif_read', { p_id: id || null }); },
    async pushStatus() { return chk(await sb.rpc('push_status')); },
    async syncSecret() { return chk(await sb.rpc('get_sync_secret')); },
    async nvSo(id, ten, on) { return chk(await sb.rpc('nv_so', { p_id: id, p_ten: ten, p_on: !!on })); },
    async staffSave(s) { chk(await sb.rpc('staff_save', { p_id: s.id, p_ten: s.ten, p_ngan: s.ngan, p_role: s.role, p_active: s.active !== false })); },
    async resetPw(id) { chk(await sb.rpc('staff_reset_pw', { p_id: id })); },
    url: SUPABASE_URL,
  };
  return api;
}

const FPD = (() => { const n = Date.now(), at = m => new Date(n - m * 60e3).toISOString(), t = vnDate(); return { cfg: { noi: true, che_do: 'nhap', ten_trang: 'Fanpage mẫu' },
  khach: [{ id: 'a', ten: 'Trần Thanh Tâm', st: 'wait', why: 'KHÁCH MUỐN MUA: máy giặt LG 9 kg; Địa chỉ: k12 Âu Cơ', phone: '0900 000 456', cho_tu: at(1), tt: { ph: { mua: [{ t: 'máy giặt LG 9 kg', sl: 1 }], dc: 'k12 Âu Cơ', khac: ['Hỏi quà máy giặt'] } }, last_txt: 'lấy 1 cái' }, { id: 'b', ten: 'Minh Tuấn', st: 'ai', nhap: 'Dạ chào anh Tuấn. Shop mở từ 7h30 tới 22h ạ.', last_txt: 'mấy giờ mở cửa', why: '' }, { id: 'c', ten: 'Ngọc Lan', st: 'call', why: 'Hỏi giá máy sấy', phone: '0900 000 128', last_txt: '0900 000 128' }, { id: 'd', ten: 'Thu Hà', st: 'ai', why: '', last_txt: 'Ok em' }],
  tin: [{ mid: '1', kh: 'a', vai: 'k', txt: 'máy giặt lg 9kg bn em', at: at(6) }, { mid: '2', kh: 'a', vai: 'ai', ten: 'Xuka', txt: 'Dạ chào anh/chị Tâm. Máy giặt LG 9 kg giá 7.490.000đ, áp dụng tới hết 25/12.', at: at(5) }, { mid: '3', kh: 'a', vai: 'k', txt: 'lấy 1 cái, k12 âu cơ 0900000456', at: at(1) }, { mid: '4', kh: 'b', vai: 'k', txt: 'mấy giờ mở cửa', at: at(1) }],
  gia: [{ id: 1, n: 'Máy giặt LG 9 kg', m: 'FV1409S4W', v: 7490000, f: t, t: addDays(t, 3), d: t, ok: true, url: 'https://www.facebook.com/' }, { id: 2, n: 'iPhone 18 Pro Max 256GB', v: 41490000, f: t, t: null, d: t, ok: false, trich: 'Giá chỉ 41.490.000đ' }, { id: 3, n: 'Robot hút bụi Ecovacs T30C Prime Omni', v: 7990000, f: t, t: addDays(t, 5), d: t, ok: false }],
  ts: [{ ma: 'FV1409S4W', ten: 'Máy giặt LG 9 kg FV1409S4W', url: 'https://www.dienmayxanh.com/may-giat/lg-fv1409s4w', ok: false, muc: [{ t: 'Cân nặng', v: '62 kg' }, { t: 'Kích thước', v: 'cao 85 cm, ngang 60 cm, sâu 63 cm' }] }],
  bc: { day: t, so: { khach: 18, xuka: 41, nhanh: 22, tre: 2, muon_mua: 4, con_cho: 1, bao_sai: 1, sua: 2 }, hoi: [{ id: 'h1', ten: 'Minh Tuấn', khach: 'shop có chỗ đậu ô tô ko', xuka: 'Dạ em kiểm tra và báo nhân viên phản hồi anh liền nha.', cau: 'Lần sau khách hỏi chỗ đậu xe thì em trả lời sao ạ?' }] }, day: [{ id: 1, khi: 'chủ nhật có mở không', tra: 'Dạ chủ nhật shop vẫn mở {p} nha.', active: true }], thu: [] }; })();

/* =====================================================================
   Bản xem thử: dữ liệu trong máy (không lưu), số liệu mẫu từ kho số
   ===================================================================== */
async function demo() {
  let KV = {};
  try { KV = (await import('./demo-data.js')).default; } catch (e) { KV = {}; }
  const today = vnDate();
  const S = [
    ['nv1', 'Nhân viên A', 'An', 'nv'], ['nv2', 'Nhân viên B', 'Bình', 'nv'], ['nv3', 'Nhân viên C', 'Chi', 'nv'],
    ['nv4', 'Nhân viên D', 'Dũng', 'nv'], ['pg-a', 'PG E', 'Em', 'pg'], ['ql', 'Quản lý', 'QL', 'ql'], ['thuctap', 'Nhân viên thực tập', 'Thực tập', 'tt'],
  ].map(([id, ten, ngan, role], i) => ({ id, ten, ngan, role, active: true, sort: i }));
  const T = [
    { id: 1, title: 'Share bài ca sáng', icon: '📣', cat: 'share', who: 'all', dows: [1, 2, 3, 4, 5, 6, 7], open_hm: '09:00', due_hm: '11:00', proof: 'photo', min_photos: 1, max_photos: 3, note: 'Share 5 bài mới nhất + bài ghim, mỗi bài 10 lần. Up ảnh chụp màn hình đã share.', link: 'https://www.facebook.com/profile.php?id=61583970256246', sort: 1, active: true },
    { id: 2, title: 'Share bài ca chiều', icon: '📣', cat: 'share', who: 'all', dows: [1, 2, 3, 4, 5, 6, 7], open_hm: '13:30', due_hm: '19:00', proof: 'photo', min_photos: 1, max_photos: 3, note: 'Share các bài mới + bài ghim, mỗi bài 10 lần.', link: 'https://www.facebook.com/profile.php?id=61583970256246', sort: 2, active: true },
    { id: 3, title: 'Vệ sinh siêu thị', icon: '🧹', cat: 'vesinh', who: 'all', dows: [1, 2, 3, 4, 5, 6, 7], open_hm: '07:30', due_hm: '21:30', proof: 'photo', min_photos: 1, max_photos: 3, note: 'Vệ sinh khu vực phụ trách, up ảnh sau khi làm xong.', link: null, sort: 3, active: true },
    { id: 4, title: 'Up hình tác phong', icon: '👔', cat: 'tacphong', who: 'all', dows: [1, 2, 3, 4, 5, 6, 7], open_hm: '06:00', due_hm: '09:00', proof: 'photo', min_photos: 1, max_photos: 3, due_mode: 'vao_ca', active: true, note: 'Chụp ảnh tác phong lúc vào ca: đầu tóc gọn gàng, đeo bảng tên, quần áo thẳng; nữ đánh son. Hạn là giờ vào ca theo lịch (không có giờ cụ thể: sáng 9h, chiều 15h).' },
  ];
  const CA = [['Chuyển kho Online / Giao hàng qua đối tác', '⛔', 'Đầu ca sáng', '07:30', '08:00', [1, 2]], ['Thay đổi giá · Sắp tủ Phone & khoá tủ', '⛔', 'Đầu ca sáng', '07:30', '08:30', [1, 2]],
    ['Dọn quầy, sàn sau HTKT · Tắt đèn kho, bật tivi',  '📌', 'Đầu ca sáng', '07:30', '09:00', [1, 2]],
    ['Chuyển kho Online / Giao hàng qua đối tác (ca chiều)', '⛔', 'Đầu ca chiều', '14:00', '15:30', [4]],
    ['Sắp tủ Phone, khoá tủ · Dọn quầy, sàn sau HTKT (ca chiều)', '⛔', 'Đầu ca chiều', '14:00', '15:30', [4]],
    ['Cuối ngày · Up hình máy cũ', '🌙', 'Cuối ngày', '20:30', '21:50', [5, 6]],
    ['Cuối ngày · Chuyển kho online + Job chuyển kho, Job tồn', '🌙', 'Cuối ngày', '20:30', '21:50', [5, 6]], ['Cuối ngày · Dọn dẹp quầy bàn ghế', '🌙', 'Cuối ngày', '20:30', '21:50', [5, 6]]];
  CA.forEach(([title, icon, nhom, open_hm, due_hm, slots], i) => T.push({ id: 10 + i, title, icon, cat: 'ca', who: 'nv', scope: 'shift', slots, nhom, dows: [1, 2, 3, 4, 5, 6, 7], open_hm, due_hm, proof: 'photo', min_photos: 1, max_photos: 3, note: 'Up ảnh để hoàn tất. Chỉ cần 1 người trong ca nộp.', ai_check: true, sort: 10 + i, active: true }));
  T.slice(0, 3).forEach(t => { t.nhom = 'Hằng ngày'; t.scope = 'each'; }); T[3].nhom = 'Vào ca'; T[3].scope = 'each';
  const ts = (d, hm) => new Date(d + 'T' + hm + ':00+07:00').toISOString();
  const ph = (t, c) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="${c}"/><text x="150" y="200" font-family="Arial" font-size="22" fill="#fff" text-anchor="middle">${t}</text></svg>`);
  let J = [], seq = 1; const YC = [];
  const nowHM = new Date();
  for (const d of [addDays(today, -1), today]) for (const t of T.filter(x => x.scope !== 'shift')) for (const s of S.filter(x => x.role !== 'ql')) {
    const due = ts(d, t.due_hm), past = new Date(due) < nowHM, k = (s.sort * 7 + t.id * 3) % 10;
    const done = past ? k < 8 : (new Date(ts(d, t.open_hm)) < nowHM && k < 4);
    J.push({ id: seq++, title: t.title, icon: t.icon, cat: t.cat, staff_id: s.id, day: d, open_at: ts(d, t.open_hm), due_at: due, proof: 'photo', min_photos: 1, max_photos: 3, note: t.note, link: t.link, template_id: t.id,
      status: s.id === 'pg-lan' && d === today ? 'off' : done ? 'done' : 'todo', off_reason: s.id === 'pg-lan' && d === today ? 'Lịch OFF' : null,
      done_at: done ? new Date(new Date(ts(d, t.open_hm)).getTime() + (k * 17 + 10) * 60000).toISOString() : null, late: done && k === 7,
      nhom: t.nhom || 'Hằng ngày', photos: done ? [{ u: ph(t.icon === '🧹' ? 'Ảnh vệ sinh' : 'Ảnh share', t.icon === '🧹' ? '#7b1e3a' : '#1f4e9c') }] : [] });
  }
  const SANG = ['nv1', 'nv2'], CHIEU = ['nv3', 'nv4'];
  for (const d of [addDays(today, -1), today]) for (const t of T.filter(x => x.scope === 'shift')) {
    const mem = t.slots[0] <= 2 ? SANG : CHIEU, grp = 'tpl:' + t.id + ':' + d, due = ts(d, t.due_hm), past = new Date(due) < nowHM;
    const k = (t.id * 5 + (d === today ? 1 : 3)) % 7, done = past ? k !== 3 : (new Date(ts(d, t.open_hm)) < nowHM && k < 3), by = mem[k % mem.length];
    for (const sid of mem) J.push({ id: seq++, title: t.title, icon: t.icon, cat: 'ca', nhom: t.nhom, grp, staff_id: sid, day: d, open_at: ts(d, t.open_hm), due_at: due, proof: 'photo', min_photos: 1, max_photos: 3, note: t.note, template_id: t.id,
      status: done ? 'done' : 'todo', done_by: done ? by : null, done_at: done ? new Date(new Date(due).getTime() - (k + 2) * 6e5).toISOString() : null, late: false, ai_check: true,
      ai_status: done ? (k === 1 ? 'bad' : 'ok') : null, ai_note: done && k === 1 ? 'Ảnh không thấy tủ điện thoại' : null,
      photos: done ? [{ u: ph('Ảnh ' + t.icon, '#0f7c8c') }] : [] });
  }
  J.push({ id: seq++, title: 'Phát tờ rơi: Trần Tân', icon: '📄', cat: 'toroi', staff_id: 'nv3', day: today, open_at: ts(today, '00:00'), due_at: ts(today, '18:00'), proof: 'photo', min_photos: 1, max_photos: 10, note: '40 tờ · Hải Vân · 2,5 km', link: 'https://maps.app.goo.gl/2FcGFPUBhzyrgNp87', status: 'todo', photos: [], batch: 'b1' });
  J.push({ id: seq++, title: 'Kiểm kê kho phụ kiện', icon: '📦', cat: 'khac', staff_id: 'nv3', day: today, open_at: ts(today, '00:00'), due_at: ts(today, '16:00'), proof: 'tick', min_photos: 0, max_photos: 0, note: 'Đếm lại kệ ốp lưng, cáp sạc. Ghi số lệch vào ghi chú.', status: 'todo', photos: [], batch: 'b2' });
  const routes = [
    ['Liên Chiểu', 'Kiệt khu Bàu Mạc - Phan Văn Định, gần Kiệt 14 Bùi Chát', 60, 1.6, null], ['Hải Vân', 'Kiệt khu TDP Xuân Thiều 1, gần Kiệt 14 Bùi Chát / Nguyễn Lương Bằng', 55, 1.6, null],
    ['Liên Chiểu', 'Phan Văn Định', 50, 1.7, null], ['Liên Chiểu', 'K72 Phan Văn Định', 50, 1.7, null], ['Hải Vân', 'Hàm Trung 4, 5, 6', 50, 2.4, null],
    ['Hải Vân', 'Trần Tân', 50, 2.5, null], ['Liên Chiểu', 'Bàu Vàng 1, 2, 3 - Phạm Văn Ngôn', 55, 0.1, '2026-11-17'], ['Liên Chiểu', 'Bàu Mạc 2, 3', 30, 1.3, '2026-12-02'],
    ['Hải Vân', 'Xuân Thiều 2, 3, 5 Chợ Nam Ô', 50, 3.4, null], ['Hải Vân', 'Kiệt 884 Nguyễn Lương Bằng', 50, 3.4, null],
  ].map(([phuong, ten, so_nha, km, last_date], i) => ({ id: i + 1, phuong, ten, so_nha, km, last_date, last_by: last_date ? 'Ẩn' : null, link: 'https://maps.google.com', active: true }));
  const pic = (e, c1, c2) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="160" height="160" fill="url(#a)"/><text x="80" y="102" font-size="72" text-anchor="middle">${e}</text></svg>`);
  const BAI = [
    { k: 'p9', t: 'Máy giặt cửa ngang – quà tặng', tt: 'Máy giặt 9kg inverter, tặng bộ nồi, giao lắp trong ngày.', u: 'https://www.facebook.com/', img: pic('🧺', '#c43a66', '#ffb36b'), src: 'auto', status: 'giu', hien: true, ly_do: 'Ảnh có địa chỉ "ĐMX 120 Tôn Đức Thắng" – shop khác', luc: today + ' 09:00', xet_by: 'ai' },
    { k: 'pin1', t: 'Tuyển đồng đội – thu nhập 10–20 triệu', u: 'https://www.facebook.com/share/p/1K3pAQgMEj/', src: 'ghim', status: 'dang', hien: true, luc: today + ' 08:00' },
    { k: 'p8', t: 'Tivi 55 inch giảm sâu cuối năm', tt: 'Tivi 4K 55 inch giá ưu đãi, tặng giá treo, trả chậm 0%.', u: 'https://www.facebook.com/', img: pic('📺', '#1f4e9c', '#5aa0ff'), src: 'auto', status: 'dang', hien: true, luc: today + ' 09:00', xet_by: 'ai' },
    { k: 'p7', t: 'Máy lọc nước RO – lắp tận nhà', tt: 'Máy lọc nước 10 lõi nóng lạnh, trả chậm 0%.', u: 'https://www.facebook.com/', img: pic('💧', '#0b6b33', '#7fd8a3'), src: 'auto', status: 'dang', hien: true, luc: today + ' 09:00', xet_by: 'ai' },
    { k: 'p6', t: 'Tủ lạnh inverter giá tốt', tt: 'Tủ lạnh 2 cánh inverter, giảm thêm khi trả chậm.', u: 'https://www.facebook.com/', img: pic('❄️', '#6a3fb5', '#c9a6ff'), src: 'auto', status: 'dang', hien: true, luc: addDays(today, -1) + ' 13:00', xet_by: 'ai' },
    { k: 'p5', t: 'Loa karaoke ưu đãi', u: 'https://www.facebook.com/', img: pic('🔊', '#2c6f8f', '#9fe0f5'), src: 'auto', status: 'go', hien: false, luc: addDays(today, -2) + ' 09:00', xet_by: 'ai' }];
  const RP = [
    { id: 'r1', page: 'Cửa Hàng Điện Máy Điện Thắng Bắc', src_url: 'https://www.facebook.com/', bai: '🧊 TỦ LẠNH INVERTER 2 CÁNH – TIẾT KIỆM ĐIỆN\nNgăn đá lớn, làm lạnh nhanh, vận hành êm.\n💰 Giá chỉ 8.990.000đ\nGhé shop xem máy và nhận tư vấn.\n📍 Điện Máy Xanh – 251 Nguyễn Lương Bằng (Ngã 3 Nguyễn Chánh), P. Liên Chiểu, Đà Nẵng\n🗺️ Dẫn đường: https://maps.app.goo.gl/44cs4Fyzo4LKq88q6',
      imgs: [{ u: pic('❄️', '#6a3fb5', '#c9a6ff') }, { u: pic('🏪', '#c43a66', '#ffb36b'), bo: '144 Ngô Thì Nhậm, TP. Đà Nẵng' }], status: 'giu', ly_do: 'Ảnh có tên / địa chỉ / SĐT shop khác – ảnh 2: 144 Ngô Thì Nhậm', lay_at: new Date().toISOString() },
    { id: 'r2', page: 'cuahangdientugiatot.dn', bai: '📺 TIVI 4K 55 INCH – HÌNH ẢNH SẮC NÉT\n💰 Giá 9.990.000đ', imgs: [{ u: pic('📺', '#1f4e9c', '#5aa0ff') }], status: 'dang', fb_url: 'https://www.facebook.com/', xet_by: 'ai', lay_at: new Date(Date.now() - 3600e3).toISOString() },
    { id: 'r3', page: 'cuahangdientugiatot.dn', status: 'bo', ly_do: 'Bài video', lay_at: new Date(Date.now() - 7200e3).toISOString() }];
  const rounds = [{ id: 1, from_d: addDays(today, -1), to_d: addDays(today, 2), deadline: ts(addDays(today, -1), '10:00'), note: 'Kỳ thử', created_by: 'ql', dt: true, tdt: true, mon: ['Máy lọc nước'], nv: null },
    { id: 2, from_d: '2026-12-02', to_d: '2026-12-04', deadline: ts('2026-12-02', '10:00'), note: 'Kỳ đầu tháng', created_by: 'ql', dt: true, mon: ['Máy lọc nước', 'Tủ lạnh, Tủ đông, Tủ mát', 'Sim + VAS'], nv: ['nv1', 'nv2', 'nv3', 'nv4'] }];
  const HD = { 'Máy lọc nước': 'Tư vấn máy lọc nước cho 3 khách mua tủ lạnh/máy giặt, chụp ảnh lúc tư vấn', 'Tủ lạnh, Tủ đông, Tủ mát': 'Gọi lại 5 khách đã hỏi giá tủ lạnh, chụp danh sách cuộc gọi', 'Sim + VAS': 'Mời 100% khách mua điện thoại mua kèm sim, chụp phiếu' };
  let C = [{ round_id: 1, staff_id: 'nv2', target: 160, plan: 'Chốt 2 tủ lạnh + 1 TV' }, { round_id: 1, staff_id: 'nv4', target: 140, plan: 'Bám khách trả chậm' }, { round_id: 1, staff_id: 'nv3', target: 120, plan: '' },
    ...['nv1', 'nv2', 'nv3', 'nv4'].map((sid, i) => ({ round_id: 2, staff_id: sid, target: [130, 110, 95, 120][i], plan: 'Gọi lại khách cũ, chốt 1 đơn lớn/ngày', td: rounds[1].mon.slice(0, 3 - (i % 2)).map((mon, k) => ({ mon, so: [8, 12, 3][k] + i, hd: HD[mon] })) }))];
  for (const c of C.filter(c => c.round_id === 2)) for (const d of ['2026-12-02', '2026-12-03', '2026-12-04']) { const k = (c.staff_id.charCodeAt(2) + d.charCodeAt(9)) % 5;
    J.push({ id: seq++, title: 'Hành động cam kết', icon: '🎯', cat: 'camket', staff_id: c.staff_id, day: d, open_at: ts(d, '08:00'), due_at: ts(d, '17:00'), proof: 'photo', min_photos: 1, max_photos: 5, ai_check: true,
      note: c.td.map(t => '• ' + t.mon + ': ' + t.hd).join('\n'), status: k ? 'done' : 'todo', late: k === 4, xin_mien: k === 4 ? 'Khách đông, nộp trễ 15 phút' : null, ai_status: k === 3 ? 'bad' : k ? 'ok' : null, photos: [] }); }
  const OFF = new Set(); let ME = null; const TT = {};
  const BBL = [], NHO = [{ id: 1, noi_dung: 'Việc vệ sinh giao cho ca sáng, hạn 9h', active: true, loai: 'tro_ly', nguon: 'anh' }, { id: 2, noi_dung: 'Báo cáo tồn kho: luôn kèm ảnh phiếu', active: true, loai: 'kiem_anh', nguon: 'tu_hoc' }], AYC = [];
  const SNC = [{ staff_id: 'nv4', by: 'nv2' }, { staff_id: 'nv4', by: 'nv3' }]; let HS = [{ staff_id: 'nv1', ngay_sinh: '1999-06-03', sdt: '0900000001', email: 'a@gmail.com' }, { staff_id: 'nv4', ngay_sinh: '2003-12-19', sdt: '0900000004', email: 'd@gmail.com' }];
  const N = [{ id: 1, staff_id: '*', kind: 'new', title: '📌 Việc mới: Kiểm kê kho phụ kiện', body: 'Hạn 16:00 hôm nay', created_at: new Date(Date.now() - 50 * 60000).toISOString(), read_at: null, url: '#home' },
    { id: 2, staff_id: '*', kind: 'remind', title: '⏰ Còn 30 phút: Share bài ca sáng', body: 'Hạn 11:00', created_at: new Date(Date.now() - 4 * 3600e3).toISOString(), read_at: new Date().toISOString(), url: '#home' }];
  const wait = (v, ms = 120) => new Promise(r => setTimeout(() => r(v), ms));
  const api = {
    demo: true,
    async session() { const id = sessionStorage.getItem('demo-me'); ME = S.find(s => s.id === id) || null; return ME; },
    async login(id, input) {
      const s = S.find(x => x.id === id); if (!s) throw new Error('Không có tài khoản');
      if (!input) throw new Error('Nhập mật khẩu'); masterFlag(input === 'ql');
      sessionStorage.setItem('demo-me', id); ME = s; return wait(s);
    },
    async logout() { masterFlag(false); sessionStorage.removeItem('demo-me'); ME = null; },
    async changePw() { }, async canDoiMk() { return false; },
    async imgUpload() { },
    async lichPG() { return wait({ ok: true, da_co: true, tuan: '30/11 – 06/12', tiep: 'Lịch PG tuần 07/12 – 13/12 tự lấy lúc 8h thứ 2 07/12' }); },
    async lichAnh(kind) { return wait(kind === 'pg'
      ? { thu2: '', rows: [['Em', ['Sáng', 'Sáng (8h-15h)', 'Off', 'Sáng', 'Chiều', 'Gãy', 'Chiều'], '9h - 17h', '13h - 21h', '9h-12h & 16h-21h'], ['PG mới', ['Sáng', 'Off', 'Off', 'Chiều', 'Chiều', 'Gãy', 'Gãy'], '8h - 17h', '13h - 21h', '']], khong_ro: '' }
      : { thu2: '', rows: [['Nhân viên A', [[1, 2, 3], [4, 5, 6], [], [1, 2, 3, 4, 5], [2, 3], [4, 5, 6], [1, 2, 3]]], ['Chi', [[4, 5, 6], [1, 2, 3], [], [4, 5, 6], [1, 2, 3], [4, 5, 6], [1, 2, 3]]], ['Người ngoài', [[1, 2, 3], [], [], [], [], [], []]]], khong_ro: 'Ô thứ 5 của Chi hơi mờ' }, 1200); },
    async lichLuu(kind, monday, val) { const key = (kind === 'pg' ? 'lichPG|' : 'lichNV|') + monday; const ng = [0, 1, 2, 3, 4, 5, 6].map(i => ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'][i] + ' ' + addDays(monday, i).slice(8, 10) + '/' + addDays(monday, i).slice(5, 7));
      const ok = kind === 'pg' ? val.pg.filter(r => S.some(s => s.role === 'pg' && fold(s.ngan) === fold(r[0]))) : val.nv.map(r => { const s = S.find(s => s.role === 'nv' && (fold(s.ten) === fold(r[0]) || fold(s.ngan) === fold(r[0]))); return s ? [s.ten, r[1].flat().length * 3, r[1]] : null; }).filter(Boolean);
      KV[key] = { tuan: ng[0].slice(-5) + ' – ' + ng[6].slice(-5), ngay: ng, [kind === 'pg' ? 'pg' : 'nv']: ok, capNhat: 'vừa xong', nguon: 'anh' };
      return { ok: true, giu: ok.length, bo: (kind === 'pg' ? val.pg : val.nv).map(r => r[0]).filter(n => !S.some(s => s.role === kind && (fold(s.ten) === fold(n) || fold(s.ngan) === fold(n)))) }; },
    async lichVe() { return 'demo-ve'; },
    // bản xem thử: dựng lại ảnh realtime từ số mẫu (cố ý đọc sai 1 dòng để thấy cảnh báo)
    async inGui(ten, pages) { window.__lastPage = pages[0]; DEMO_IN = { id: 7, t: Date.now(), n: pages.length }; return { id: 7, status: 'cho', truoc: 0, tram: [{ ten: 'QUAY-THU-NGAN', may: 'IN_THUNGAN', tt: 'ok' }] }; },
    async inTt(id) { const tram = [{ ten: 'QUAY-THU-NGAN', may: 'IN_THUNGAN', tt: 'ok' }]; if (id == null) return { tram };
      const g = (Date.now() - (DEMO_IN?.t || 0)) / 1000; return { id, tram, so_trang: DEMO_IN?.n, tram_in: 'QUAY-THU-NGAN', may_in: 'IN_THUNGAN', status: g < 3 ? 'cho' : g < 6 ? 'dang' : 'xong' }; },
    async popupAnh() { await wait(0, 900); return [{ ten: 'Máy giặt Samsung Inverter 9 kg WW90T3040WW/SV', gia_goc: 9990000, gia_giam: 7490000, qua: '' }, { ten: 'Máy lạnh Daikin Inverter 1 HP FTKB25ZVMV', gia_goc: 11290000, gia_giam: 8990000, qua: 'Miễn phí lắp đặt' }]; },
    async soDoc(prompt) {
      const rk = Object.keys(KV).filter(k => k.startsWith('rt|')).sort().pop(), r = KV[rk], again = /LẦN ĐỌC TRƯỚC/.test(prompt);
      const now = new Date(Date.now() + 7 * 3600e3), cap = now.toISOString().slice(11, 16) + ' ' + now.toISOString().slice(8, 10) + '/' + now.toISOString().slice(5, 7) + '/' + now.toISOString().slice(0, 4);
      const rows = Object.entries(r.mon).map(([ten, [th, tg]], i) => ({ ten, donVi: 'DT', th, tg, pct: tg ? Math.round(th / tg * 1000) / 10 : 0 }));
      const sai = rows.find(x => x.th > 1); if (sai && !again) sai.pct = Math.round(sai.pct * 10);
      return wait(JSON.stringify([{ loai: 'td_ngay', capNhat: cap, rows },
        { loai: 'nganh', capNhat: cap, rows: r.nganh.map(([ten, sl, dt]) => ({ ten, sl, dt })), tong: { sl: r.nganh.reduce((a, g) => a + (g[1] || 0), 0), dt: r.stDT } },
        { loai: 'nv_ngay', capNhat: cap, nv: Object.entries(r.nv).map(([ten, x]) => ({ ten, sl: x.sl, dt: x.dt, vay: x.vay, tt: x.tt, nganh: [] })) }]), 1500);
    },
    async soLuu(key, val) { KV[key] = val; return wait({ ok: true, key, luc: 'vừa xong' }); }, async fn(mode) { await wait(0); if (mode === 'anh_viet') return { che: [[0, 0, 86, 1000]], che_gi: ['Điện Thắng Bắc'], giu: [[160, 130, 560, 870], [560, 400, 1000, 600]], canh_bao: ['Giá đọc trên ảnh: 41.490.000đ – anh soát lại'],
      bai: '🎄🔥 GIÁNG SINH LÊN ĐỜI IPHONE 18 PRO MAX!\n📱 iPhone 18 Pro Max – giá chỉ 41.490.000đ\n💰 Trả trước 8,3 triệu – trả 18 tháng chỉ 1.857 triệu/tháng\n👉 Inbox hoặc bình luận "18PM" để nhận báo giá ngay!\n\n💳 Trả chậm 0% lãi suất*\n📍 Điện Máy Xanh 251 Nguyễn Lương Bằng (Ngã 3 Nguyễn Chánh), P. Liên Chiểu, Đà Nẵng\n🗺️ Dẫn đường: https://maps.app.goo.gl/44cs4Fyzo4LKq88q6\n\n#DienMayXanhLienChieu #iPhone18ProMax #DienMayXanh #DaNang' };
      if (mode === 'anh_dang') return { ok: true, url: 'https://www.facebook.com/' }; if (mode === 'ghim_doc') return { t: 'NOEL ĐẾN RỒI – CẢ NHÀ MUA SẮM ĐẾN ĐÂU RỒI Ạ?', tt: 'Tivi Sony giảm đến 7 triệu · trả chậm 0%', anh: [150, 50, 750, 950] }; if (mode === 'anh_ai_co') return { co: false }; if (mode === 'khoa_cf') return { ok: true }; if (mode === 'anh_ai') return window.__anhAi ? window.__anhAi(arguments[1]) : { anh: arguments[1].img, mime: 'image/jpeg', sach: true, ly_do: 'Bản xem thử' }; if (mode === 'anh_sua') return { che: [[0, 0, 86, 1000], [900, 600, 1000, 1000]], che_gi: ['Điện Thắng Bắc', 'SĐT góc dưới'], logo: true, vt: 'br', tra_loi: 'Che thêm SĐT góc dưới, logo sang góc phải' }; return { ok: true }; }, async heSoGs() { return { ok: true }; }, async ghimAnh() { return 'icons/logo-shop.png'; }, async ghimNd(k, t, tt, img) { const b = BAI.find(x => x.k === k); if (b) Object.assign(b, { t, tt, img: img || b.img }); }, async anhUp() { await wait(0); return 'repost/tay_' + Date.now() + '.jpg'; }, async anhLog(m, l) { window.__anhLog = [...(window.__anhLog || []), [m, l]]; },
    async soGs() { return wait({ ok: true, data: 1, kho: 4 }); }, async soAnh(p) { window.__soAnh = p; return wait({ ok: true, nv: (p.nv || []).length, sent: '' }); }, async gsNoiLai() { },
    async loginList() { return S.filter(s => s.role !== 'ql').map(({ id, ngan, role }) => ({ id, ngan, role })); },
    async staff() { return S.filter(s => s.role !== 'tt'); }, async staffAll() { return S.filter(s => s.role === 'nv' || s.role === 'pg'); },
    async ttAll() { return Object.entries(TT).map(([key, val]) => ({ key, val: JSON.parse(JSON.stringify(val)) })); }, async ttSet(key, val) { TT[key] = JSON.parse(JSON.stringify(val)); await wait(0, 60); }, async ttDel(key) { delete TT[key]; },
    async ttHoi(q) { await wait(0, 500); if (/loi/.test(q)) throw new Error('503 quá tải'); return { tra_loi: 'Bản xem thử: AI trả lời câu “' + q + '” dựa trên tài liệu.', nguon: ['Bản xem thử'] }; }, async settings() { return { LAST_SYNC: new Date().toISOString(), LINKS: { diemDanh: 'https://is.gd/diemdanh4543', toRoi: 'https://tinyurl.com/toroi4543', baoCao: 'https://is.gd/dmxhkb' } }; },
    async kv() { return wait(KV); }, async generate() { },
    async jobs(from, to = from) { return wait(ganBan(J.filter(j => j.day >= from && j.day <= to).sort((a, b) => a.due_at.localeCompare(b.due_at)))); },
    async seen() { },
    async submit(job, files, note) {
      const j = J.find(x => x.id === job.id); const photos = files.map(f => ({ u: URL.createObjectURL(f) }));
      if (j.proof === 'photo' && photos.length < j.min_photos) throw new Error('Cần ít nhất ' + j.min_photos + ' ảnh');
      if (j.grp && j.status === 'done' && ME.role !== 'ql') throw new Error('Ca đã có người nộp rồi');
      const patch = { status: 'done', done_at: new Date().toISOString(), late: new Date() > new Date(j.due_at), photos, done_note: note, done_by: ME.id, ai_status: null };
      J.filter(x => x === j || (j.grp && x.grp === j.grp && x.status !== 'off')).forEach(x => Object.assign(x, patch)); return wait({ late: patch.late }, 500);
    },
    async dayOff(on, day = today) { if (on) OFF.add(ME.id + day); else OFF.delete(ME.id + day); J.filter(j => j.staff_id === ME.id && j.day === day && j.template_id).forEach(j => { if (on && j.status === 'todo') { j.status = 'off'; j.off_reason = 'Nghỉ'; } if (!on && j.off_reason === 'Nghỉ') { j.status = 'todo'; j.off_reason = null; } }); },
    async isOff(day = today) { return OFF.has(ME.id + day); },
    async assign(p) { p = ganQC(p); const b = uid(); for (const s of p.staff) for (const d of p.days) J.push({ id: seq++, title: p.title, icon: p.icon || '📌', cat: p.cat || 'khac', staff_id: s, day: d, open_at: ts(d, p.open_hm || '00:00'), due_at: ts(d, p.due_hm || '21:30'), proof: p.proof || 'photo', min_photos: +p.min_photos || 1, max_photos: +p.max_photos || 5, note: p.note, link: p.link, route_id: p.route_id, ref: p.ref, nhom: p.cat === 'toroi' ? 'Tờ rơi' : p.cat === 'roadshow' ? 'Roadshow' : 'Việc được giao', status: 'todo', photos: [], batch: b, grp: p.cap ? 'cap:' + b : null });
      if (p.route_id) { /* demo: đánh dấu khi xong */ } return { batch: b, n: p.staff.length * p.days.length }; },
    async notify() { }, async updateJob(id, patch, grp) { J.filter(j => grp ? j.grp === grp : j.id === id).forEach(j => Object.assign(j, patch)); }, async huyTuNay(j, all, ly) { const L = J.filter(x => x.day >= j.day && x.status === 'todo' && (j.template_id ? x.template_id === j.template_id : !x.template_id && x.title === j.title && (all || x.staff_id === j.staff_id))); L.forEach(x => { x.status = 'off'; x.off_reason = ly; }); return L.length; }, async deleteJob(id) { J = J.filter(j => j.id !== id); },
    async setSetting() { }, async setPrivate() { }, async privateStatus() { return { GEMINI_KEY: false, APIFY_TOKEN: true, APIFY_TOKEN_2: false, FB_PAGE_TOKEN: false }; },
    async kdSheet() { throw new Error('Bản xem thử: hãy chọn file Excel'); }, async kdLuu(p) { KV.kd = { ...(KV.kd || {}), ...p }; },
    async treThang() { const m = treTu(today), now = new Date();
      return S.filter(s => s.role === 'nv').map(s => { const js = J.filter(j => j.staff_id === s.id && j.day >= m && j.day <= today), tre = js.filter(j => j.status === 'done' && j.late).length, qh = js.filter(j => j.status === 'todo' && new Date(j.due_at) < now).length;
        return { id: s.id, ngan: s.ngan, ten: s.ten, so: tre + qh, tre, qh }; }).sort((a, b) => b.so - a.so); },
    async jobsBy(f) { return J.filter(j => j.day >= f.from && (!f.cat || [].concat(f.cat).includes(j.cat)) && (!f.staff || j.staff_id === f.staff)); },
    async bbLuu(staff, from, to, files, onStep) { const out = [...files].map((f, i) => ({ staff_id: staff, from_d: from, to_d: to, u: URL.createObjectURL(f), f: 'demo' + i, dir: 'demo', mt: f.type === 'application/pdf' ? 'pdf' : 'jpg' })); BBL.push(...out); onStep && onStep(files.length, files.length); return out; },
    async bbList(from) { return BBL.filter(x => x.from_d === from); },
    async templates() { return T; }, async saveTemplate(t) { if (t.id) Object.assign(T.find(x => x.id === t.id), t); else T.push({ ...t, id: Math.max(0, ...T.map(x => x.id)) + 1 }); }, async deleteTemplate(id) { T.splice(T.findIndex(t => t.id === id), 1); },
    async routes() { return routes; },
    async baiList() { return BAI; },
    async sinhNhat() { return [{ id: 'nv4', ten: 'Nhân viên D', ngan: 'Dũng', role: 'nv', dm: '19/12' }]; },
    async snChuc(id) { SNC.push({ staff_id: id, by: ME.id }); }, async snChucList() { return SNC; },
    async hoSo() { return HS; }, async hoSoSave(r) { HS = HS.filter(x => x.staff_id !== r.staff_id).concat([r]); },
    async baiXet(k, act) { const b = BAI.find(x => x.k === k); if (b) { b.status = act; b.xet_by = 'ql'; } },
    async baiGhim(u, t) { if (!/^https:\/\/(www\.)?facebook\.com\//.test(u)) throw new Error('Dán link bài Facebook (https://facebook.com/...)'); BAI.unshift({ k: 'pin:' + u, t: t || 'Link anh Kha ghim', u, src: 'ghim', status: 'dang', hien: true, luc: today + ' 10:00' }); },
    async baiLay() { return { n: 0, apify: 'bản thử' }; },
    async repostList() { return RP; },
    async repostDang(id) { const x = RP.find(r => r.id === id); if (x) x.status = 'dang'; return { url: '#' }; },
    async repostBo(id) { const x = RP.find(r => r.id === id); if (x) x.status = 'xoa'; },
    async giaHan() { return 1; }, async nhoList() { return NHO; }, async nhoAdd(t, loai) { NHO.push({ id: NHO.length + 1, noi_dung: t, active: true, loai: loai || 'tro_ly', nguon: 'anh' }); }, async aiLam() { }, async aiLog() { return [{ id: 2, luc: new Date().toISOString(), hoi: 'Tạo việc nộp tiền ngân hàng cho NV nữ ca sáng trước 10h', tra: { tra_loi: 'Em đề xuất việc cố định Nộp tiền ngân hàng', mau_moi: [{ title: 'Nộp tiền ngân hàng' }] }, lam: { lam: ['moi'] } }, { id: 1, luc: new Date(Date.now() - 864e5).toISOString(), hoi: 'Hôm nay ai ca sáng?', tra: { tra_loi: 'Ca sáng: Như, Sử, Cường' }, lam: null }]; }, async duyetAnh() { return 1; }, async nhoSet(id, p) { Object.assign(NHO.find(x => x.id === id) || {}, p); },
    async ycList() { return AYC; }, async ycAdd(hoi, mo_ta) { AYC.unshift({ id: AYC.length + 1, hoi, mo_ta, status: 'moi', at: new Date().toISOString() }); }, async ycSet(id, p) { Object.assign(AYC.find(x => x.id === id) || {}, p); },
    async huyViec(v) { const L = J.filter(j => j.status === 'todo' && j.title.toLowerCase().includes(String(v.tim || '').toLowerCase()) && j.day >= v.tu && j.day <= (v.den || v.tu)); L.forEach(j => { j.status = 'off'; }); return L.length; },
    async aiLenh(p) { await wait(0, 900); const t = vnDate(), d = addDays(t, 4), d0 = addDays(t, 3);
      if (/từ nay|râu/i.test(p.text || '')) { const nd = /râu/i.test(p.text) ? 'Ảnh tác phong: chỉ báo lỗi râu khi thấy rõ râu mọc dài' : 'Giao việc vệ sinh thì hạn 9h'; NHO.push({ id: NHO.length + 1, noi_dung: nd, active: true, loai: /râu/i.test(p.text) ? 'kiem_anh' : 'tro_ly', nguon: 'anh' });
        return { tra_loi: 'Dạ em nhớ rồi ạ.', hoi_lai: null, viec: [], nhac: [], sua_mau: [], mau_moi: [], duyet_anh: /râu/i.test(p.text) ? [{ tim: 'tác phong', ai: ['nv1'], ngay: t, kq: 'dung', ly_do: 'Không có râu' }] : [], da_nho: [{ id: NHO.length, noi_dung: nd, loai: /râu/i.test(p.text) ? 'kiem_anh' : 'tro_ly' }], da_yc: null, _id: 1 }; }
      if (/giao diện/i.test(p.text || '')) { AYC.unshift({ id: AYC.length + 1, hoi: p.text, mo_ta: 'Thu gọn giao diện giao việc riêng', status: 'moi' }); return { tra_loi: 'Việc này app chưa làm được – em đã gửi vào hộp yêu cầu nâng cấp, Claude sẽ làm thêm', viec: [], nhac: [], da_nho: [], da_yc: { id: AYC.length, mo_ta: 'Thu gọn giao diện giao việc riêng' } }; }
      if (!/kiểm kê/i.test(p.text || '')) return { tra_loi: 'Bản thử (demo): Trợ lý AI chỉ chạy thật trên app.', hoi_lai: null, viec: [], nhac: [], sua_mau: [], mau_moi: [] };
      return { tra_loi: 'Em tách được 3 việc và 3 mốc nhắc:', hoi_lai: null,
        viec: [{ title: 'Sắp xếp trưng bày, niêm phong kho', icon: '📦', ai: 'all', day: d0, open_hm: '08:00', due_hm: '17:00', proof: 'photo', note: 'Chuẩn bị kiểm kê' },
          { title: 'Kiểm kê toàn bộ hàng', icon: '🧾', ai: 'all', day: d, open_hm: '07:30', due_hm: '09:30', proof: 'tick', note: '' }],
        nhac: [{ at: addDays(t, 2) + 'T17:00', ai: 'all', title: 'Kiểm kê ' + d.slice(8) + '/' + d.slice(5, 7), body: 'Chuẩn bị trưng bày, niêm phong kho' }, { at: d0 + 'T17:00', ai: 'all', title: 'Mai 7h30 kiểm kê', body: 'Có mặt đúng giờ' }, { at: d + 'T06:30', ai: ['ql'], title: 'Nộp biên bản kiểm kê trước 12h', body: '' }],
        sua_mau: [], mau_moi: [] }; },
    async fp(mode, b = {}) { await wait(0, 300); const F = FPD, k = F.khach.find(x => x.id === b.kh);
      if (mode === 'nhan') Object.assign(k, { st: 'take', by: ME.id, by_ten: ME.ngan, unr: 0, nhap: null }); if (mode === 'xong') Object.assign(k, { st: 'done', by: null, unr: 0, why: '' }); if (mode === 'gui') { F.tin.push({ mid: 'm' + F.tin.length, kh: b.kh, vai: b.nhap ? 'ai' : 'nv', ten: b.nhap ? 'Xuka' : ME.ngan, txt: b.txt, at: new Date().toISOString() }); k.nhap = null; }
      if (mode === 'gia') Object.assign(F.gia.find(g => g.id === b.id), b.viec === 'sai' ? { bad: true, ok: false } : { v: b.v, f: b.f, t: b.t, ok: true }); if (mode === 'cai') Object.assign(F.cfg, b.p); if (mode === 'khoaai') F.cfg.ai_rieng = !b.xoa; if (mode === 'danh') F.tin.find(t => t.mid === b.mid).danh = b.d; if (mode === 'ts') { const t = F.ts.find(t => t.ma === b.ma); if (b.xoa) F.ts = F.ts.filter(x => x !== t); else if (t) t.ok = true; else F.ts.unshift({ ...b, ok: true }); }
      if (mode === 'day') { if (b.tra) F.day.unshift({ id: F.day.length + 1, khi: b.khi, tra: b.tra, active: true }); if (b.id) F.day.find(d => d.id === b.id).active = b.active; if (b.hid) F.bc.hoi.find(h => h.id === b.hid).xong = 1; } if (mode === 'thu') { if (b.moi) F.thu = []; else F.thu.push({ vai: 'k', txt: b.txt }, { vai: 'ai', txt: 'Dạ em kiểm tra và báo nhân viên phản hồi anh/chị liền nha.' }); } return { bai: 5, moi: 0 }; },
    async fpDoc(k, id) { const F = JSON.parse(JSON.stringify(FPD)); return k === 'mo' ? { k: F.khach.find(x => x.id === id), tin: F.tin.filter(t => t.kh === id) } : { ...F, giaCho: F.gia.filter(g => !g.ok && !g.bad).length, cho: 3 }; }, async fpCho() { return 3; },
    async nhan(to) { return { people: to === 'all' ? 7 : to.length }; },
    async nhacAdd() { },
    async canDuyet() { const t = vnDate(); return J.filter(j => j.day >= addDays(t, -7) && ((j.ai_status === 'bad' && j.status === 'done') || (j.xin_mien && !j.xin_kq))); },
    async xinMien(id, ly) { J.filter(j => j.id === id).forEach(j => { j.xin_mien = ly; j.xin_kq = null; }); },
    async baoLai(id) { const j = J.find(x => x.id === id); const due = new Date(Date.now() + 3600e3).toISOString(); Object.assign(j, { status: 'todo', due_at: due, photos: [], done_at: null, late: false, ai_status: null }); return { due_at: due }; },
    async yeuCau(id, note, lai) { const j0 = J.find(j => j.id === id); const who = j0.done_by || j0.staff_id; YC.unshift({ t: j0.template_id, c: j0.cat, n: note });
      J.filter(j => j0.grp ? j.grp === j0.grp : j.id === id).forEach(j => Object.assign(j, lai ? { status: 'todo', done_at: null, done_by: null, late: false, photos: [], ai_status: null, ai_note: null, due_at: new Date(Math.max(Date.now() + 3600e3, new Date(j.due_at).getTime())).toISOString() } : { ai_status: 'ql_sai', ai_note: note }, { ql_yc: note, ql_yc_at: new Date().toISOString() })); return { who }; },
    async ycCu(tpl, cat) { return YC.filter(x => tpl ? x.t === tpl : x.c === cat).slice(0, 3).map(x => x.n); },
    async mienDuyet(id, ok) { J.filter(j => j.id === id).forEach(j => { j.xin_kq = ok ? 'ok' : 'no'; if (ok) j.late = false; }); },
    async rounds() { return rounds; }, async commitments(ids) { return C.filter(c => ids.includes(c.round_id)); },
    async commitSave(round, target, plan, td = []) { C = C.filter(c => !(c.round_id === round && c.staff_id === ME.id)); C.push({ round_id: round, staff_id: ME.id, target, plan, td, updated_at: new Date().toISOString() });
      const r = rounds.find(x => x.id === round); J = J.filter(j => !(j.cat === 'camket' && j.staff_id === ME.id && j.status === 'todo'));
      const it = [...(plan ? [{ mon: 'Doanh thu', hd: plan }] : []), ...td];
      for (let d = today > r.from_d ? today : r.from_d; d <= r.to_d; d = addDays(d, 1)) if (d > today || new Date() < new Date(ts(d, '17:00'))) for (const x of it)
        J.push({ id: seq++, title: 'Cam kết · ' + x.mon, icon: '🎯', cat: 'camket', staff_id: ME.id, day: d, open_at: ts(d, '08:00'), due_at: ts(d, '17:00'), proof: 'photo', min_photos: 1, max_photos: 5, ai_check: true,
          note: 'Up ảnh đã làm hành động hôm nay: ' + x.hd, status: 'todo', photos: [] }); },
    async roundSave(r) { if (r.id) { Object.assign(rounds.find(x => x.id === r.id), r); return r; } const n = { ...r, id: rounds.length + 1 }; rounds.unshift(n); return n; },
    async roundDelete(id) { rounds.splice(rounds.findIndex(r => r.id === id), 1); }, async cmDon() { return 0; },
    async pushKey() { return null; }, async pushSave() { }, async pushTest() { },
    async luotMo() { }, async notifs() { return N; }, async notifRead() { N.forEach(n => n.read_at = n.read_at || new Date().toISOString()); },
    async pushStatus() { return S.map((s, i) => ({ staff_id: s.id, n: i % 4 === 0 ? 0 : 1 })); },
    async syncSecret() { return 'demo-ma-dong-bo'; }, async staffSave() { }, async nvSo(id, ten, on) { return { on }; }, async resetPw() { },
    url: 'https://demo.supabase.co',
  };
  return api;
}

export const QT = /\b(503|429|500|502|504)\b|high demand|overload|UNAVAILABLE|RESOURCE_EXHAUSTED|quá 100 giây|quá tải|Failed to fetch|NetworkError|Load failed/i;   // lỗi tạm thời của AI / mạng
export const api = await (DEMO ? demo() : real());
