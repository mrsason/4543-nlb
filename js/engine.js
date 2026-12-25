/* Bộ máy tính LKNV / Realtime / BCCN — chép nguyên từ web Dữ Liệu 4543 (dl4543_ui_v19) để số khớp 100% */
/* ===== ENGINE: quy tắc tính LKNV / Realtime / BCCN (port từ bản Python) ===== */
const E = (() => {
  const nrm = s => String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'d').toLowerCase().replace(/[^a-z0-9]+/g,'');
  const fmt = (x,d=0) => (x==null||!isFinite(x)) ? '–' : Number(x).toLocaleString('vi-VN',{minimumFractionDigits:d,maximumFractionDigits:d});
  const pct = x => (x==null||!isFinite(x)) ? '–' : Math.round(x)+'%';
  const ymd = s => { const [y,m,d]=s.split('-').map(Number); return {y,m,d}; };
  const dmy = s => { const t=ymd(s); return String(t.d).padStart(2,'0')+'/'+String(t.m).padStart(2,'0')+'/'+t.y; };
  const dm = s => { const t=ymd(s); return String(t.d).padStart(2,'0')+'/'+String(t.m).padStart(2,'0'); };
  const daysIn = s => { const t=ymd(s); return new Date(t.y,t.m,0).getDate(); };
  const addDay = (s,n) => { const t=ymd(s); const d=new Date(Date.UTC(t.y,t.m-1,t.d+n)); return d.toISOString().slice(0,10); };

  let KV={}, CFG={}, BASE={};
  function load(kv){ KV=kv||{}; BASE=KV.cfg||{}; CFG=BASE; }
  // target + môn thi đua riêng từng tháng: bản ghi tg|YYYY-MM (nút 🎯 Target tháng)
  // hệ số nâng target (⚙️ QL chỉnh, lưu theo tháng trong tg|YYYY-MM): tháng chưa đặt thì lấy tháng gần nhất trước đó, rồi đến cấu hình gốc
  function heSoOf(k){ const ks=Object.keys(KV).filter(x=>x.startsWith('tg|')&&x.slice(3)<=k).sort().reverse(); const o={};
    for(const x of ks){ const r=KV[x]||{}; if(o.nangDT==null&&r.nangDT!=null) o.nangDT=+r.nangDT; if(o.nangTD==null&&r.nangTD!=null) o.nangTD=+r.nangTD; }
    return o; }
  function useM(ym){ const k=ym&&String(ym).slice(0,7), t=k&&KV['tg|'+k]; CFG=t?Object.assign({},BASE,t):BASE; if(k) CFG=Object.assign({},CFG,heSoOf(k)); return CFG; }
  const heSo = () => ({ dt: CFG.nangDT||1.2, td: CFG.nangTD||1.1 });
  const pc = x => Math.round(x*1000)/10 + '%';
  const cfg = () => CFG;
  // ---- tên môn / nhân viên ----
  // tên môn QL đã xác nhận khi AI đọc sai chữ (vd "Máy giết" → Máy giặt), lưu trên máy
  let XA={}; try{ XA=JSON.parse(localStorage.getItem('dmx4543-monAlias')||'{}')||{}; }catch(e){}
  function addAlias(doc, mon){ XA[nrm(doc)]=mon; try{ localStorage.setItem('dmx4543-monAlias', JSON.stringify(XA)); }catch(e){} }
  function monIndex(){
    const m={}; (CFG.mon||[]).forEach(o=>{ m[nrm(o.n)]=o.n; (o.alias||[]).forEach(a=>m[nrm(a)]=o.n); });
    const co=new Set((CFG.mon||[]).map(o=>o.n)); for(const k in XA) if(co.has(XA[k]) && !m[k]) m[k]=XA[k];
    return m;
  }
  // đoán tên môn khi AI đọc sai 1–2 chữ: so khoảng cách chữ (bỏ dấu + có dấu), chỉ gợi ý, QL xác nhận mới dùng
  function lev(a,b){ const d=Array.from({length:b.length+1},(_,i)=>i); for(let i=1;i<=a.length;i++){ let p=d[0]; d[0]=i; for(let j=1;j<=b.length;j++){ const t=d[j]; d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1)); p=t; } } return d[b.length]; }
  const low = s => String(s||'').normalize('NFC').toLowerCase().replace(/\s+/g,' ').trim();
  function goiY(name){
    const k=nrm(name), l=low(name); if(k.length<3) return null; const idx=monIndex(); let best=null;
    for(const key in idx){ const mon=idx[key]; const d=lev(k,key), dl=lev(l,low(mon)); const sc=d*2+dl*0.5;
      if(d<=Math.max(1,Math.floor(Math.max(k.length,key.length)*0.25)) && (!best||sc<best.sc)) best={mon,sc}; }
    return best?best.mon:null;
  }
  function matchMon(name){ const k=nrm(name); const idx=monIndex(); if(idx[k]) return idx[k];
    // gần đúng: chứa nhau – chọn khoá dài nhất (tránh "Sim" ăn mất "Sim ĐMX", "Điện tử" ăn "Điện tử Samsung")
    let best=null; if(k.length>4) for(const key in idx){ if(key.length>=3 && (key.includes(k)||k.includes(key)) && (!best||key.length>best.length)) best=key; }
    return best?idx[best]:null; }
  function matchNV(name, ma){
    const list=CFG.nv||[]; if(ma){ const f=list.find(x=>String(x.ma)===String(ma)); if(f) return f.ten; }
    const k=nrm(name); const f=list.find(x=>nrm(x.ten)===k) || list.find(x=>k && (nrm(x.ten).endsWith(k)||k.endsWith(nrm(x.ten)))); return f?f.ten:null; }
  const isHidden = name => (CFG.an||[]).some(a=>nrm(a)===nrm(name));
  const mons = () => (CFG.mon||[]).filter(o=>!(CFG.bo||[]).includes(o.n));
  const unit = n => ((CFG.mon||[]).find(o=>o.n===n)||{}).u||'DT';
  const short = n => n.replace('Trả chậm FECREDIT, Samsung F+, Shinhan, Mcredit','Trả chậm FEC/SS F+/SHINHAN/MC').replace('Mở thẻ TD VPBank MWG & TPBank EVO','Mở thẻ VPBank & EVO').replace(/ĐMX/g,'Điện Máy Xanh');

  // ---- danh sách bản ghi ----
  const keys = p => Object.keys(KV).filter(k=>k.startsWith(p+'|')).sort();
  const lkList = () => keys('lk').map(k=>KV[k]);
  const lastLK = () => { const l=lkList(); return l[l.length-1]||null; };
  const lkBefore = ngay => { const l=lkList().filter(s=>s.den<ngay); return l[l.length-1]||null; };
  const lkMonth = ngay => { const b=lkBefore(ngay); return b&&b.den.slice(0,7)===ngay.slice(0,7)?b:null; }; // chỉ lấy lũy kế cùng tháng
  const lastOf = p => { const k=keys(p); return k.length?KV[k[k.length-1]]:null; };
  const bccnOf = ngay => KV['bccn|'+ngay]||null;

  // ---- LKNV ----
  const mlnName = () => { const m=(CFG.mon||[]).find(o=>/maylocnuoc/.test(nrm(o.n))); return m?m.n:(CFG.uuTien||[])[0]; };
  function calcLK(s){
    useM(String(s.den).slice(0,7));
    const N=s.soNgay||daysIn(s.den), dq=s.ngayQua, K=N/dq, con=Math.max(1,N-dq);
    const nTD=CFG.nangTD||1.1, nDT=CFG.nangDT||1.2, mt=CFG.mtNV||785, nvN=(CFG.nv||[]).length||7;
    // target QL cập nhật trong tháng (tg|YYYY-MM) được ưu tiên hơn target đọc kèm ảnh lũy kế
    const TGM=KV['tg|'+String(s.den).slice(0,7)], tgQL=n=>{ const o=TGM&&(TGM.mon||[]).find(o=>o.n===n); return o&&o.tg!=null?o.tg:null; };
    const tgOf = n => tgQL(n)!=null?tgQL(n):(s.tg&&s.tg[n]!=null)?s.tg[n]:((CFG.mon||[]).find(o=>o.n===n)||{}).tg;
    const rows = mons().map(o=>{
      const th=s.mon?s.mon[o.n]:null, tg=tgOf(o.n), tgN=tg*nTD;
      const has=th!=null, okT=has&&tgN>0; // target 0/thiếu: không chia
      return {n:o.n,u:o.u,th,tg,tgN,has,ht:okT?th/tgN*100:null,dk:okT?th*K/tgN*100:null,tb:okT?Math.max(0,tgN-th)/con:null,uu:(CFG.uuTien||[]).includes(o.n)};
    });
    const uu=(CFG.uuTien||[]).map(n=>rows.find(r=>r.n===n)).filter(Boolean);
    const rest=rows.filter(r=>!r.uu).sort((a,b)=>(b.has-a.has)||((b.dk||0)-(a.dk||0)));
    const order=[...uu,...rest];
    const stTg=(CFG.tgDT||mt*nvN)*nDT, stDK=s.stDT*K;
    const st={dt:s.stDT,tg:stTg,dk:stDK,p:stDK/stTg*100,can:Math.max(0,stTg-s.stDT)/con,
      monDK:rows.filter(r=>r.dk!=null&&r.dk>=100-1e-9).length,
      done:rows.filter(r=>r.ht!=null&&r.ht>=100-1e-9).length,
      sap:rows.filter(r=>r.dk!=null&&r.dk>=80&&r.dk<100-1e-9).length};
    st.duoi=rows.filter(r=>r.dk==null||r.dk<80).length;
    const nvT=mt*nDT;
    const nv=(CFG.nv||[]).map(({ten,ma})=>{
      const x=(s.nv||{})[ten]; if(!x) return {ten,ma,thieu:true,dt:0,dk:0,p:0,somon:0,mln:0,tday:0,rows:[]};
      const r2=mons().map(o=>{ const has=x.td&&x.td[o.n]!=null; const p=has?x.td[o.n]:0; const tg=tgOf(o.n);
        const t7=tg*nTD/nvN, th=p*tg/nvN/100, pdk=p*K/nTD;
        return {n:o.n,u:o.u,has,p,th,t:t7,pdk,can:Math.max(0,t7-th)/con}; });
      const somon=r2.filter(r=>r.has&&r.pdk>=100-1e-9).length;
      return {ten,ma,dt:x.dt,dk:x.dt*K,p:x.dt*K/nvT*100,tday:Math.max(0,nvT-x.dt)/con,rows:r2,somon,
        mln:(x.td||{})[mlnName()]||0};
    });
    const rank=(f,k)=>nv.forEach(a=>a[k]=1+nv.filter(b=>b[f]>a[f]).length);
    rank('p','hDT'); rank('somon','hTD'); rank('mln','hMLN');
    nv.sort((a,b)=>b.p-a.p);
    return {s,N,dq,K,con,rows,order,st,nv,nvT,nTD};
  }

  // ---- Kiểm tra bất thường ----
  function check(s){
    useM(String(s.den).slice(0,7));
    const out=[]; const prev=lkList().filter(x=>x.den<s.den&&x.den.slice(0,7)===String(s.den).slice(0,7)); const p=prev[prev.length-1]; // sang tháng mới lũy kế về 0: không so với tháng trước
    const nvN=(CFG.nv||[]).length||7;
    (CFG.nv||[]).forEach(({ten})=>{ if(!s.nv||!s.nv[ten]) out.push(['LỖI','Thiếu nhân viên',ten+': chưa có số lũy kế']); });
    mons().forEach(o=>{ if(!s.mon||s.mon[o.n]==null) out.push(['LỖI','Thiếu môn',o.n+': chưa đọc được lũy kế']); });
    if(p){
      mons().forEach(o=>{ const a=p.mon&&p.mon[o.n], b=s.mon&&s.mon[o.n]; if(a!=null&&b!=null&&b<a-0.005) out.push(['LỖI','Lũy kế môn giảm',`${o.n}: ${a} → ${b} (đọc nhầm hoặc trả hàng)`]); });
      Object.keys(s.nv||{}).forEach(t=>{ const a=p.nv&&p.nv[t]; if(a&&s.nv[t].dt<a.dt-0.05) out.push(['LỖI','DT NV giảm',`${t}: ${a.dt} → ${s.nv[t].dt} tr`]); });
      if(p.stDT&&s.stDT<p.stDT) out.push(['LỖI','DT siêu thị giảm',`${p.stDT} → ${s.stDT} tr`]);
      // đứng yên
      mons().forEach(o=>{ const v=s.mon&&s.mon[o.n]; if(v==null||v===0) return; let since=s.den;
        for(let i=prev.length-1;i>=0;i--){ const q=prev[i].mon&&prev[i].mon[o.n]; if(q===v) since=prev[i].den; else break; }
        const nd=(new Date(s.den)-new Date(since))/864e5; if(nd>=3) out.push(['CẢNH BÁO','Môn đứng yên',`${o.n}: giữ ${v} suốt ${nd} ngày (từ ${dm(since)}) – kiểm hệ thống ghi nhận`]); });
    }
    mons().forEach(o=>{ const tg=(s.tg&&s.tg[o.n])||((CFG.mon||[]).find(m=>m.n===o.n)||{}).tg; let sum=0;
      Object.values(s.nv||{}).forEach(x=>{ if(x.td&&x.td[o.n]!=null) sum+=x.td[o.n]*tg/nvN/100; });
      const st=s.mon&&s.mon[o.n]; if(st!=null&&sum>st+1) out.push(['CẢNH BÁO','Tổng 7 NV > siêu thị',`${o.n}: 7 NV ${fmt(sum,2)} > siêu thị ${fmt(st,2)}`]); });
    return out;
  }

  // ---- Realtime / BCCN ----
  function calcDay(r, kind){
    useM(String(r.ngay).slice(0,7)); const base=lkMonth(r.ngay); const c=base?calcLK(base):null; // ngày 1: chưa có lũy kế tháng này → target = target tháng ÷ số ngày
    const N=daysIn(r.ngay), d=ymd(r.ngay).d, con=Math.max(1,N-d+1);
    const exact = base && base.den===addDay(r.ngay,-1);
    const nDT=CFG.nangDT||1.2, mt=CFG.mtNV||785, nvN=(CFG.nv||[]).length||7;
    const deu = kind==='rt';   // realtime: target DT ngày = target tháng nâng ÷ số ngày trong tháng, mọi NV bằng nhau, đã về đích vẫn có target (Kha chốt 25/12/2026)
    const stT = base&&!deu ? Math.max(0,mt*nvN*nDT-base.stDT)/con : mt*nvN*nDT/N;
    let Kh=1; if(kind==='rt'){ const [h,m]=(r.gio||'22:00').split(':').map(Number); const hh=h+m/60; const g0=CFG.gioMo||8,g1=CFG.gioDong||22; Kh=hh>g0?(g1-g0)/(hh-g0):1; if(Kh<1)Kh=1; }
    const pdk = n => { if(!c) return null; const row=c.rows.find(x=>x.n===n); return row?row.dk:null; };
    // realtime + BCCN: target ngày = (target tháng nâng − lũy kế LKNV) ÷ số ngày còn lại (tính cả hôm nay); môn đã về đích tháng → target 0, xuống cuối
    const lkRow = n => c ? c.rows.find(x=>x.n===n) : null;
    const rows=mons().map(o=>{ const v=(r.mon||{})[o.n]; const th=v?v[0]:0; let tg=v?v[1]:null, ve=false;
      { const b=lkRow(o.n); if(b&&b.th!=null&&b.tgN){ ve=b.th>=b.tgN-1e-9; tg=ve?0:Math.max(0,b.tgN-b.th)/con; } }   // dùng chung realtime + BCCN
      const p=tg?th/tg*100:null; return {n:o.n,u:o.u,th,tg,p,ve,pdk:pdk(o.n)}; });
    const byDK=(a,b)=>((a.pdk==null)-(b.pdk==null))||((b.pdk||0)-(a.pdk||0))||((b.p||0)-(a.p||0));
    const chay=rows.filter(x=>!x.ve);
    const dat=chay.filter(x=>x.p!=null&&x.p>=100).sort(kind==='rt'?byDK:(a,b)=>b.p-a.p);
    const can=chay.filter(x=>x.p!=null&&x.p>=80&&x.p<100).sort(kind==='rt'?byDK:(a,b)=>b.p-a.p);
    const chua=chay.filter(x=>x.p==null||x.p<80).sort(kind==='rt'?byDK:(a,b)=>((a.p==null)-(b.p==null))||((b.p||0)-(a.p||0))||((b.pdk||0)-(a.pdk||0)));
    const veDich=rows.filter(x=>x.ve).sort(byDK), bang=[...chay.sort(byDK),...veDich];   // 1 bảng: chưa về đích theo % DK tháng cao → thấp, môn về đích tháng ở cuối
    const nv=(CFG.nv||[]).map(({ten,ma})=>{ const x=(r.nv||{})[ten]||{}; const lk=base&&base.nv&&base.nv[ten]?base.nv[ten].dt:null;
      const tg= lk!=null&&!deu ? Math.max(0,mt*nDT-lk)/con : mt*nDT/N; const dt=x.dt||0;
      return {ten,ma,dt,tt:x.tt,sl:x.sl,vay:x.vay,ng:(x.ng||[]).filter(g=>(g[2]&&Math.abs(g[2])>0.0001)||(kind==='rt'&&g[1])),tg,pDay:tg?dt*Kh/tg*100:null}; }).sort((a,b)=>b.dt-a.dt);
    return {r,kind,base,c,N,d,con,exact,stT,Kh,rows,dat,can,chua,veDich,bang,nv};
  }
  function nhanXet(x, prev){
    const r=x.r, st=r.stDT, out={};
    const top=x.nv.slice(0,3).map(n=>`<b>${n.ten.split(' ').pop()}</b> ${fmt(n.dt,0)} tr${prev&&prev.nv&&prev.nv[n.ten]?` (hôm qua ${fmt(prev.nv[n.ten].dt,0)})`:''}`);
    const weak=x.nv.filter(n=>n.pDay!=null&&n.pDay<50).slice(-3).map(n=>`<b>${n.ten.split(' ').pop()}</b> ${fmt(n.dt,0)} tr${prev&&prev.nv&&prev.nv[n.ten]?` (hôm qua ${fmt(prev.nv[n.ten].dt,0)})`:''}`);
    const zero=(CFG.nganhLon||[]).filter(g=>!(r.nganh||[]).some(a=>nrm(a[0])===nrm(g)&&(a[2]||0)>0));
    out.dt=`Siêu thị đạt ${fmt(st,0)} tr (${pct(st/x.stT*100)} target ngày ${fmt(x.stT,0)} tr)${prev?`, hôm qua ${fmt(prev.stDT,0)} tr`:''}. Dẫn đầu: ${top.join(', ')}.`+
      (weak.length?` Cần cải thiện: ${weak.join(', ')}.`:'')+(zero.length?` Cả ngày 0 đồng ngành ${zero.join(', ')}.`:'');
    const nhac=[],giu=[];
    x.rows.forEach(o=>{ if(o.pdk!=null&&o.pdk>=70&&o.pdk<=100&&o.tg){ const s=`<b>${short(o.n)}</b> (${pct(o.pdk)} tháng, hôm nay ${pct(o.p)}`;
      if(o.p<100) nhac.push([o.pdk, s+`, thiếu ${o.u==='SL'?fmt(Math.ceil(o.tg-o.th),0):fmt(o.tg-o.th,2)})`]); else giu.push(s+')'); } });
    out.nhac=nhac.sort((a,b)=>b[0]-a[0]).map(a=>a[1]);
    out.giu=giu;
    const uuZero=(CFG.uuTien||[]).filter(n=>{ const o=x.rows.find(y=>y.n===n); return o&&!(o.th>0); });
    out.uu=uuZero.length?`Ưu tiên ngày mai: ${uuZero.map(short).join(', ')} hôm nay 0 đồng.`:'';
    out.datList=x.dat.map(o=>short(o.n));
    return out;
  }
  return {nrm,fmt,pct,dmy,dm,daysIn,addDay,ymd,load,useM,cfg,heSo,pc,matchMon,goiY,addAlias,matchNV,isHidden,mons,unit,short,keys,lkList,lastLK,lkBefore,lkMonth,lastOf,bccnOf,calcLK,check,calcDay,nhanXet,get KV(){return KV}};
})();

/* ===== RENDER: ảnh báo cáo "mẫu 3" ===== */
const R = (() => {
  const {fmt,pct,dmy,dm,short} = E;
  const cl = p => p==null?'':(p>=100-1e-9?'ok':p>=80?'mid':'low');
  const cl70 = p => p==null?'':(p>=100-1e-9?'ok':p>=70?'mid':'low');
  const num = (x,u) => u==='SL'?fmt(x,0):fmt(x,2);
  const pill = (p,f=cl) => `<span class="pl ${f(p)}">${p!=null&&p>300?'&gt;300%':pct(p)}</span>`;   // target quá nhỏ → % vọt hàng nghìn, gọn lại cho dễ đọc
  const head = (t,s) => `<div class="hd"><h1>${t}</h1><div class="sb">${s}</div></div>`;
  const card = (band,c,title,small,body) => `<div class="cd"><div class="bd ${c}">${title}${small?`<small>${small}</small>`:''}</div>${body}</div>`;
  const kpi = (l,v,c='',s='') => `<div class="kp ${c}"><div class="l">${l}</div><div class="v">${v}</div>${s?`<div class="s">${s}</div>`:''}</div>`;
  const CSS = `
.pp{font-family:"Be Vietnam Pro",system-ui,sans-serif;background:#eaeff5;color:#152131;padding:28px 30px 24px;-webkit-font-smoothing:antialiased}
.pp *{box-sizing:border-box;margin:0;padding:0}
.pp .hd{text-align:center;margin-bottom:20px}.pp h1{font-size:34px;font-weight:800;color:#14325f;letter-spacing:.2px}.pp .sb{font-size:16px;color:#55667a;margin-top:6px}
.pp .cd{background:#fff;border-radius:16px;box-shadow:0 4px 14px rgba(20,50,95,.10);margin-bottom:20px;overflow:hidden}
.pp .bd{padding:13px 22px;color:#fff;font-size:20px;font-weight:700;display:flex;justify-content:space-between;align-items:center;gap:12px}
.pp .bd small{font-size:13.5px;font-weight:600;opacity:.92;text-align:right}
.pp .b{background:linear-gradient(90deg,#1f4e9c,#2f68c4)}.pp .p{background:linear-gradient(90deg,#a31f4b,#c43a66)}
.pp .kps{display:grid;gap:12px;padding:16px 18px}
.pp .kp{border-radius:12px;padding:12px 14px;background:#f3f6fb;border:1px solid #e1e8f2}.pp .kp .l{font-size:14px;color:#55667a;font-weight:600}
.pp .kp .v{font-size:32px;font-weight:800;color:#14325f;margin-top:4px;white-space:nowrap}.pp .kp .v small{font-size:15px;color:#55667a;font-weight:600}.pp .kp .s{font-size:12.5px;color:#6b7a8b;margin-top:2px}
.pp .kp.ok{background:#e3f4ea;border-color:#b7e0c6}.pp .kp.ok .v{color:#1c7a44}.pp .kp.mid{background:#fff4d9;border-color:#f3dc9c}.pp .kp.mid .v{color:#9a6a00}
.pp .kp.low{background:#fde8e8;border-color:#f3c0c0}.pp .kp.low .v{color:#b42b2b}.pp .kp.na{background:#f1f3f6}.pp .kp.na .v{color:#7a8794}
.pp table{width:100%;border-collapse:collapse;font-size:17px}.pp th{font-size:13.5px;color:#3e4c5c;background:#f6f8fb;padding:9px 10px;text-align:right;font-weight:700}.pp th.l{text-align:left}
.pp td{padding:8px 10px;border-top:1px solid #edf1f6;text-align:right;font-variant-numeric:tabular-nums}.pp td.l{text-align:left}.pp tbody tr:nth-child(even){background:#f7f9fc}
.pp tr.tot td{font-weight:800;background:#eef3fb}
.pp .u{color:#8a97a6;font-size:12.5px;font-weight:600}.pp .dim{color:#7a8794}
.pp .pl{display:inline-block;white-space:nowrap;min-width:62px;text-align:center;padding:3px 9px;border-radius:12px;font-weight:700;font-size:16px}
.pp.mb table{font-size:20px}.pp.mb th{font-size:15px;padding:10px 8px}.pp.mb td{padding:10px 8px}.pp.mb .u{font-size:13px}.pp.mb .pl{font-size:18px;min-width:70px}.pp.mb .kp .l{font-size:15px}.pp.mb .kp .s{font-size:13.5px}.pp.mb .bd small{font-size:14.5px}.pp.mb h1{font-size:32px}.pp .pl.na{background:#eef1f5;color:#6b7a8b}
.pp tr.ve td{background:#f1faf4}.pp tr.ve b{color:#1c7a44}.pp .pl.ok{background:#dff3e7;color:#1c7a44}.pp .pl.mid{background:#fff1cc;color:#946300}.pp .pl.low{background:#fde3e3;color:#b42b2b}
.pp .blk{border:1px solid #e6ebf2;border-radius:12px;overflow:hidden;margin:0 18px 14px}.pp .bh{padding:9px 14px;font-weight:700;font-size:16px}
.pp .bh.g{background:#dff3e7;color:#1c7a44}.pp .bh.y{background:#fff1cc;color:#946300}.pp .bh.r{background:#fde3e3;color:#b42b2b}.pp .bh.n{background:#eef1f5;color:#55667a}
.pp tr.g td{background:#f0faf4}.pp tr.y td{background:#fffaeb}.pp tr.r td{background:#fff5f5}.pp .star{color:#a31f4b}
.pp .tag{display:inline-block;white-space:nowrap;font-size:12.5px;font-weight:700;border-radius:8px;padding:2px 8px}.pp .tag.ok{background:#1c7a44;color:#fff}.pp .tag.mid{background:#fde6a3;color:#7a5200}
.pp .rks{display:inline-flex;width:30px;height:30px;border-radius:50%;align-items:center;justify-content:center;font-weight:800;font-size:14px;background:#eef2f8;color:#3e4c5c}.pp .rks.bad{background:#d93a3a;color:#fff}
.pp .bar{height:10px;border-radius:6px;background:#e3e9f1;margin:4px 18px 4px;overflow:hidden}.pp .bar i{display:block;height:100%;background:linear-gradient(90deg,#1f4e9c,#3b7be0)}
.pp .two{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:16px 18px 4px}.pp .two .blk{margin:0 0 14px}
.pp .nvs{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;padding:16px 18px}.pp .nv{border:1px solid #e1e8f2;border-radius:12px;padding:14px;background:#f8fafd}
.pp .nh{font-size:18px;display:flex;gap:8px;align-items:center}.pp .rk{width:28px;height:28px;border-radius:50%;background:#1f4e9c;color:#fff;font-size:14px;font-weight:800;display:inline-flex;align-items:center;justify-content:center}
.pp .big{font-size:34px;font-weight:800;color:#14325f;margin:8px 0 4px}.pp .big small{font-size:15px;color:#55667a}.pp .meta{font-size:15px;color:#55667a;margin-top:3px}
.pp .ngt{margin-top:8px;font-size:14.5px;border-top:1px dashed #d6dee8}.pp .ngt td{padding:3px 4px;border:0;background:none!important}
.pp .up{color:#1c7a44;font-weight:800}.pp .dn{color:#b42b2b;font-weight:800}
.pp .nx{padding:16px 22px;font-size:18px;line-height:1.6}.pp .nx div{padding:10px 14px;border-radius:10px;margin-bottom:10px}.pp .nx .a{background:#eef3fb}.pp .nx .bb{background:#fdecec}.pp .nx .c{background:#e8f6ee}.pp .nx .d{background:#fff6dc}
.pp .nvtop{padding:20px 24px;display:flex;justify-content:space-between;align-items:center}.pp .nvtop h2{font-size:30px;font-weight:800;color:#14325f}.pp .nvtop .s{font-size:15px;color:#55667a;margin-top:4px}
.pp .rkb{display:flex;gap:14px}.pp .rkb div{display:flex;flex-direction:column;align-items:center;font-size:13px;color:#55667a;font-weight:600;gap:4px}
.pp .dot{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800;background:#eef2f8;color:#3e4c5c}.pp .dot.bad{background:#d93a3a;color:#fff}
.pp .pris{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding:0 18px 16px}.pp .pri{border-radius:12px;padding:12px 14px;border:1px solid}.pp .pri .l{font-size:14px;font-weight:700}.pp .pri .v{font-size:30px;font-weight:800;margin-top:2px}.pp .pri .d{font-size:12.5px;margin-top:3px;opacity:.85}
.pp .pri.ok{background:#e3f4ea;border-color:#b7e0c6;color:#1c7a44}.pp .pri.mid{background:#fff4d9;border-color:#f3dc9c;color:#9a6a00}.pp .pri.low{background:#fde8e8;border-color:#f3c0c0;color:#b42b2b}.pp .pri.na{background:#f1f3f6;border-color:#dde3ea;color:#7a8794}
.pp .sec{padding:2px 18px 6px;font-size:15px;font-weight:700;color:#a31f4b}.pp .na{padding:10px 14px;font-size:15px;color:#55667a;line-height:1.5}
.pp .foot{text-align:center;font-size:13px;color:#6b7a8b;margin-top:4px}
.pp .m4{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;padding:16px 18px}
.pp .mc{border-radius:16px;padding:13px 14px;background:#fbfcfe;border:1.5px solid #e1e7ef;display:grid;grid-template-columns:112px 1fr;gap:12px;align-items:center}
.pp .mc h4{grid-column:1/3;font-size:19px;line-height:1.25;font-weight:700;color:#152131}
.pp .rg{width:110px;height:110px;position:relative}.pp .rg svg{position:absolute;left:0;top:0}
.pp .rg div{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.pp .rg b{font-size:24px;color:var(--c);font-weight:800}.pp .rg small{font-size:12px;color:#667}
.pp .ls{display:flex;flex-direction:column;gap:3px}.pp .it{display:grid;grid-template-columns:15px 1fr auto;align-items:center;gap:7px;font-size:17px;font-weight:600}
.pp .it i{width:14px;height:14px;border-radius:50%;background:var(--b);border:2.5px solid var(--c)}.pp .it em{font-style:normal;font-weight:800;color:var(--c)}
.pp .c-ok{--c:#1c7a44;--b:#dff3e7}.pp .c-mid{--c:#9a6a00;--b:#fff1cc}.pp .c-low{--c:#b42b2b;--b:#fde3e3}.pp .c-na{--c:#8a96a8;--b:#eef1f5}
.pp .lg4{display:flex;gap:16px;justify-content:center;padding:0 18px 14px;font-size:15px;color:#55667a}.pp .lg4 i{display:inline-block;width:13px;height:13px;border-radius:50%;background:var(--b);border:2.5px solid var(--c);vertical-align:-2px;margin-right:5px}
.pp.mb .tdrt td{padding:8px 8px}.pp.mb .tdrt td.l{font-size:18px;white-space:nowrap}.pp.mb .tdrt th{line-height:1.25}.pp.mb .tdrt .hn{color:#14325f;font-weight:800}.pp.mb .tdrt th:not(.l),.pp.mb .tdrt td:not(.l){width:1%;white-space:nowrap;padding-left:7px;padding-right:7px}.pp.mb .tdrt .tg{color:#55667a;padding-right:16px!important}.pp.mb .tdrt th.tg{color:#3e4c5c}
.pp .ovs{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:14px;align-items:stretch}.pp .ov{border:1.5px solid #d5e0ef;border-radius:14px;overflow:hidden;background:#fff;display:flex;flex-direction:column}.pp .ov.full{grid-column:1/3}
.pp .oh{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#eaf1fb}.pp .oh b{font-size:17px;flex:1;line-height:1.2;color:#14325f}.pp .oh em{font-style:normal;font-size:23px;font-weight:800;color:#14325f;white-space:nowrap}.pp .oh em small{font-size:14px;color:#55667a}
.pp.mb .ov table{font-size:17px}.pp.mb .ov th{font-size:13.5px;padding:6px 12px}.pp.mb .ov td{padding:6px 12px}.pp .ov tr.tt td{background:#f3f6fb;font-weight:700;border-top:1.5px solid #c9d6e8}
.pp .os{display:flex;justify-content:space-between;align-items:center;padding:0 12px 9px;background:#eaf1fb;font-size:15px;color:#55667a;font-weight:600}.pp .os b{color:#14325f}.pp.mb .os .pl{font-size:16px;min-width:58px;padding:2px 8px}
.pp .stt{display:flex;align-items:center;gap:26px;padding:14px 20px;background:#f3f6fb;border-bottom:1px solid #e1e8f2;font-size:22px;font-weight:800;color:#14325f}.pp .stt>b{flex:1}.pp .stt i{display:block;font-style:normal;font-size:13.5px;font-weight:600;color:#55667a}
.pp .ok1{margin-top:auto;padding:7px 12px;font-size:15px;font-weight:700}.pp .ok1.k{background:#e3f4ea;color:#1c7a44}.pp .ok1.w{background:#fff1cc;color:#946300}.pp .ok1.z{color:#7a8794}`;

  /* ---------- LKNV tổng ---------- */
  function lk(c){
    const s=c.s, st=c.st, cf=E.cfg();
    const nvRows=c.nv.map(n=>`<tr><td class="l"><b>${n.ten}</b> <span class="u">${n.ma}</span>${n.thieu?' <span class="dn">(thiếu số)</span>':''}</td><td>${fmt(n.dt,0)}</td><td>${fmt(n.dk,0)}</td><td>${pill(n.p,cl70)}</td><td><b>${n.somon}</b><span class="dim">/${c.rows.length}</span></td>
      <td style="text-align:center"><span class="rks ${n.hDT>=5?'bad':''}">${n.hDT}</span></td><td style="text-align:center"><span class="rks ${n.hTD>=5?'bad':''}">${n.hTD}</span></td><td style="text-align:center"><span class="rks ${n.hMLN>=5?'bad':''}">${n.hMLN}</span></td></tr>`).join('');
    const mRows=c.order.map((r,i)=>{ const note=r.ht!=null&&r.ht>=100-1e-9?'<span class="tag ok">✔ Đã hoàn thành</span>':(r.dk!=null&&r.dk>=80&&r.dk<100-1e-9?'<span class="tag mid">Sắp hoàn thành</span>':'');
      return `<tr><td class="dim">${i+1}</td><td class="l">${r.uu?'<b style="color:#a31f4b">':'<b>'}${short(r.n)}</b> <span class="u">(${r.u})</span>${r.uu?' ★':''}</td><td>${r.has?(r.u==='SL'?fmt(r.th,0):fmt(r.th,1)):'–'}</td><td>${r.u==='SL'?fmt(r.tgN,0):fmt(r.tgN,1)}</td><td>${r.has?pct(r.ht):'–'}</td><td>${r.has?pill(r.dk,cl70):'–'}</td><td>${r.ht!=null&&r.ht>=100?'–':(r.tb==null?'–':(r.u==='SL'?fmt(r.tb,1):(r.tb>=10?fmt(r.tb,0):fmt(r.tb,1))))}</td><td>${note}</td></tr>`; }).join('');
    // Bảng 4: mỗi môn 1 vòng tròn (% dự kiến siêu thị) + 7 NV xếp % dự kiến thấp → cao (chưa có số đứng đầu)
    const RC={'c-ok':'#1c7a44','c-mid':'#c08a00','c-low':'#c0392b','c-na':'#b8c2cf'}, C=2*Math.PI*48;
    const ring=p=>{const f=p==null?0:Math.max(0,Math.min(100,p))/100; return `<svg width="110" height="110" viewBox="0 0 110 110"><circle cx="55" cy="55" r="48" fill="none" stroke="#e6ebf1" stroke-width="12"/>${f?`<circle cx="55" cy="55" r="48" fill="none" stroke="${RC[c4(p)]}" stroke-width="12" stroke-linecap="${f<1?'round':'butt'}" stroke-dasharray="${(C*f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 55 55)"/>`:''}</svg>`;};
    const c4=p=>p==null?'c-na':p>=100-1e-9?'c-ok':p>=70?'c-mid':'c-low', pv=p=>p==null?'–':pct(p);
    const m4=c.order.map(r=>{ const L=c.nv.map(n=>{const x=(n.rows||[]).find(o=>o.n===r.n); return [n.ten.split(' ').pop(), x&&x.has?x.pdk:null];}).sort((a,b)=>(a[1]??-1)-(b[1]??-1));
      return `<div class="mc"><h4>${r.uu?'<span class="star">★</span> ':''}${short(r.n)}</h4><div class="rg ${c4(r.has?r.dk:null)}">${ring(r.has?r.dk:null)}<div><b>${r.has?pct(r.dk):'–'}</b><small>siêu thị</small></div></div><div class="ls">${L.map(([t,p])=>`<div class="it ${c4(p)}"><i></i><span>${t}</span><em>${pv(p)}</em></div>`).join('')}</div></div>`; }).join('');
    return `<div class="pp" style="width:1080px">${head('LŨY KẾ THI ĐUA NHÂN VIÊN · SIÊU THỊ '+(cf.sieuThi||''),`Số liệu đến hết ngày ${dm(s.den)} · Đã qua ${c.dq}/${c.N} ngày · Còn ${c.N-c.dq} ngày · Ngày báo cáo ${dmy(E.addDay(s.den,1))}`)}
    ${card('b','b','1. DOANH THU LŨY KẾ SIÊU THỊ & DỰ KIẾN HOÀN THÀNH',`Target ST = MT ${fmt(cf.mtNV,cf.mtNV%1?1:0)} tr × ${(cf.nv||[]).length} NV, nâng ${E.pc(cf.nangDT||1.2)}`,
      `<div class="kps" style="grid-template-columns:repeat(6,1fr)">${kpi('DT lũy kế',fmt(st.dt,0)+'<small> tr</small>')}${kpi('Target tháng',fmt(st.tg,0)+'<small> tr</small>')}${kpi('Dự kiến cuối tháng',fmt(st.dk,0)+'<small> tr</small>')}${kpi('% DK hoàn thành',pct(st.p),cl70(st.p))}${kpi('Cần mỗi ngày còn lại',fmt(st.can,0)+'<small> tr</small>')}${kpi('Môn DK về đích',st.monDK+'<small> / '+c.rows.length+'</small>','low')}</div>
      <div class="bar"><i style="width:${Math.min(100,st.p)}%"></i></div><div class="kps" style="grid-template-columns:repeat(3,1fr)">${kpi('✔ Đã hoàn thành',st.done+'<small> môn</small>','ok','Lũy kế trên 100% target')}${kpi('◆ Sắp hoàn thành',st.sap+'<small> môn</small>','mid','% dự kiến 80–100%')}${kpi('✖ Dưới 80%',st.duoi+'<small> môn</small>','low','% dự kiến dưới 80%')}</div>
      ${s.ghiChu?`<div class="na" style="padding:0 20px 14px">📝 ${s.ghiChu}</div>`:''}`)}
    ${card('b','b','2. LŨY KẾ DOANH THU NHÂN VIÊN & THỨ HẠNG',`Target DT mỗi NV: ${fmt(c.nvT,0)} tr`,
      `<table><thead><tr><th class="l">Nhân viên</th><th>DT lũy kế (tr)</th><th>DT dự kiến</th><th>% DK hoàn thành</th><th>Môn TĐ DK về đích</th><th style="text-align:center">Hạng DT</th><th style="text-align:center">Hạng TĐ</th><th style="text-align:center">Hạng MLN</th></tr></thead><tbody>${nvRows}</tbody></table>`)}
    ${card('p','p','3. LŨY KẾ THI ĐUA SIÊU THỊ',`${c.rows.length} môn · ★ ưu tiên · Target nâng ${Math.round(c.nTD*100)}%`,
      `<table><thead><tr><th>#</th><th class="l">Môn thi đua</th><th>Lũy kế</th><th>Target</th><th>% HT</th><th>% DK hoàn thành</th><th>Cần TB/ngày</th><th class="l">Ghi chú</th></tr></thead><tbody>${mRows}</tbody></table>`)}
    ${card('p','p','4. THI ĐUA TỪNG MÔN · CHI TIẾT NHÂN VIÊN',`${c.rows.length} môn · % dự kiến hoàn thành target NV (${Math.round(c.nTD*100)}%) · NV xếp thấp → cao`,
      `<div class="m4">${m4}</div><div class="lg4"><span class="c-ok"><i></i>≥100% về đích</span><span class="c-mid"><i></i>70–100% gần đạt</span><span class="c-low"><i></i>&lt;70% chưa đạt</span><span class="c-na"><i></i>chưa có số</span></div>`)}
    <div class="foot">Dự kiến = lũy kế × ${c.N}/${c.dq} · Màu: ≥100% về đích · 70–100% gần đạt · &lt;70% chưa đạt${(cf.bo||[]).length?' · Không tính '+cf.bo.join(', '):''}</div></div>`;
  }
  /* ---------- LKNV cá nhân ---------- */
  function nv(c, x){
    const g_ok=x.rows.filter(r=>r.has&&r.pdk>=100-1e-9).sort((a,b)=>b.pdk-a.pdk), g_mid=x.rows.filter(r=>r.has&&r.pdk>=70&&r.pdk<100-1e-9).sort((a,b)=>b.pdk-a.pdk),
      g_low=x.rows.filter(r=>r.has&&r.pdk<70).sort((a,b)=>b.pdk-a.pdk), g_na=x.rows.filter(r=>!r.has);
    const n1=(v,u)=>u==='SL'?fmt(v,v<10?1:0):fmt(v,v>0&&v<1?2:1);
    // 1 bảng duy nhất: tất cả môn có số, % dự kiến cao → thấp; môn ưu tiên đánh ★ (không lặp lại khối riêng)
    const UT=new Set(E.cfg().uuTien||[]), rcl=p=>p>=100-1e-9?'g':p>=70?'y':'r';
    const all=x.rows.filter(r=>r.has).sort((a,b)=>b.pdk-a.pdk);
    const tb=()=>!all.length?'':`<div class="blk"><table><thead><tr><th>#</th><th class="l">Môn thi đua <span class="u">(★ ưu tiên)</span></th><th>Đã bán</th><th>Target (${E.pc(E.cfg().nangTD||1.1)})</th><th>% Dự kiến</th><th>Cần/ngày</th></tr></thead><tbody>${all.map((r,i)=>`<tr class="${rcl(r.pdk)}"><td class="dim">${i+1}</td><td class="l"><b>${UT.has(r.n)?'<span class="star">★</span> ':''}${short(r.n)}</b> <span class="u">(${r.u})</span></td><td>${n1(r.th,r.u)}</td><td>${n1(r.t,r.u)}</td><td>${pill(r.pdk,cl70)}</td><td>${r.can?n1(r.can,r.u):'–'}</td></tr>`).join('')}</tbody></table></div>`;
    const rk=(r,l)=>`<div><span class="dot ${r>=5?'bad':''}">${r}</span><span>${l}</span></div>`;
    return `<div class="pp mb" style="width:780px"><div class="cd"><div class="nvtop"><div><h2>${x.ten}</h2><div class="s">Mã ${x.ma} · Siêu thị ${E.cfg().sieuThi} · Lũy kế hết ${dm(c.s.den)} (${c.dq}/${c.N} ngày)</div></div><div class="rkb">${rk(x.hDT,'Hạng DT')}${rk(x.hTD,'Hạng thi đua')}${rk(x.hMLN,'Hạng MLN')}</div></div></div>
    ${card('b','b','DOANH THU','',`<div class="kps" style="grid-template-columns:repeat(4,1fr)">${kpi('DT lũy kế',fmt(x.dt,1)+'<small> tr</small>')}${kpi('DT dự kiến tháng',fmt(x.dk,0)+`<small> / ${fmt(c.nvT,0)} tr</small>`)}${kpi('% Dự kiến hoàn thành',pct(x.p),cl70(x.p))}${kpi('Cần mỗi ngày còn lại',fmt(x.tday,1)+'<small> tr</small>')}</div>`)}
    ${card('p','p',`THI ĐUA · ${x.rows.length} MÔN`,'',`<div class="kps" style="grid-template-columns:repeat(4,1fr)">${kpi('Dự kiến về đích',g_ok.length+'<small> môn</small>','ok')}${kpi('Gần đạt 70–100%',g_mid.length+'<small> môn</small>','mid')}${kpi('Chưa đạt &lt;70%',g_low.length+'<small> môn</small>','low')}${kpi('Chưa có số liệu',g_na.length+'<small> môn</small>','na')}</div>
      ${tb()}
      ${g_na.length?`<div class="blk"><div class="bh n">Chưa có số liệu · ${g_na.length} môn</div><div class="na">${g_na.map(r=>short(r.n)).join(' · ')}</div></div>`:''}`)}
    <div class="foot">Target mỗi NV = target siêu thị × ${E.pc(E.cfg().nangTD||1.1)} ÷ ${(E.cfg().nv||[]).length} · Dự kiến = lũy kế × ${c.N}/${c.dq} · Cần/ngày = phần còn thiếu ÷ ${c.con} ngày còn lại</div></div>`;
  }
  /* ---------- Thi đua ngày (dùng chung realtime + BCCN) ---------- */
  function tdBlock(t,list,c2,start){
    if(!list.length) return '';
    return `<div class="blk"><div class="bh ${c2}">${t} · ${list.length} môn</div><table><thead><tr><th>#</th><th class="l">Môn</th><th>% DK tháng</th><th>Target ngày</th><th>Hôm nay</th><th>% HT</th></tr></thead><tbody>${list.map((o,i)=>`<tr><td class="dim">${start+i+1}</td><td class="l"><b>${short(o.n)}</b> <span class="u">(${o.u})</span></td><td>${o.pdk==null?'–':pill(o.pdk,cl70)}</td><td>${o.tg?(o.u==='SL'?fmt(o.tg,1):fmt(o.tg,2)):'–'}</td><td>${num(o.th,o.u)}</td><td>${o.p==null?'–':pill(o.p)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  /* 1 bảng thi đua (realtime + BCCN): chưa về đích theo dự kiến tháng cao → thấp, môn về đích tháng ở cuối */
  const tdBang = x => { const cf=E.cfg(); return `<table><thead><tr><th>#</th><th class="l">Môn</th><th>Dự kiến tháng</th><th>Target ngày</th><th>Hôm nay</th><th>% HT ngày</th></tr></thead><tbody>${x.bang.map((o,i)=>`<tr${o.ve?' class="ve"':''}><td class="dim">${i+1}</td><td class="l"><b>${short(o.n)}</b> <span class="u">(${o.u})</span></td><td>${o.pdk==null?'–':pill(o.pdk,cl70)}</td><td>${o.ve?'0':o.tg?(o.u==='SL'?fmt(o.tg,1):fmt(o.tg,2)):'–'}</td><td>${num(o.th,o.u)}</td><td>${o.ve?'<span class="pl ok">✔ Về đích</span>':o.p==null?'–':pill(o.p)}</td></tr>`).join('')}</tbody></table>
      <div class="foot" style="padding:10px 4px 0">Target ngày = (target tháng ${E.pc(cf.nangTD||1.1)} − lũy kế LKNV) ÷ ${x.con} ngày còn lại · môn đã về đích tháng: target 0, xếp cuối</div>`; };
  /* tên môn gọn 1 dòng cho bảng realtime */
  const GON = [[/^Trả chậm \(Không tính HC\) & Ví trả sau$/i,'Trả chậm & Ví trả sau (trừ HC)'],[/^Máy giặt, Máy sấy, Máy rửa chén$/i,'Máy giặt, sấy, rửa chén'],[/^Tủ lạnh, Tủ đông, Tủ mát$/i,'Tủ lạnh, tủ đông, tủ mát'],[/^Hút bụi \/ Máy Lọc KK \/ Hút Ẩm \/ Tạo Ẩm$/i,'Hút bụi, lọc khí, hút/tạo ẩm']];
  const gon = n => { const t=String(n).normalize('NFC').trim(), g=GON.find(a=>a[0].test(t)); return g?g[1]:short(n); };
  /* bảng thi đua realtime: Target ngày ở cột ngoài cùng bên phải, tách khỏi cột Hôm nay */
  const tdRT = x => { const cf=E.cfg(); return `<table class="tdrt"><thead><tr><th>#</th><th class="l">Môn thi đua</th><th>Dự kiến<br>tháng</th><th class="hn">Hôm nay<br>đã bán</th><th>% đạt<br>ngày</th><th class="tg">Target<br>ngày</th></tr></thead><tbody>${x.bang.map((o,i)=>`<tr${o.ve?' class="ve"':''}><td class="dim">${i+1}</td><td class="l"><b>${gon(o.n)}</b> <span class="u">(${o.u})</span></td><td>${o.pdk==null?'–':pill(o.pdk,cl70)}</td><td class="hn">${num(o.th,o.u)}</td><td>${o.ve?'<span class="pl ok">Về đích</span>':o.p==null?'–':pill(o.p)}</td><td class="tg">${o.ve?'0':o.tg?(o.u==='SL'?fmt(o.tg,1):fmt(o.tg,2)):'–'}</td></tr>`).join('')}</tbody></table>
      <div class="foot" style="padding:10px 4px 12px">Target ngày = (target tháng ${E.pc(cf.nangTD||1.1)} − lũy kế) ÷ ${x.con} ngày còn lại · môn đã về đích tháng: target 0</div>`; };
  /* chi tiết ngành hàng từng nhân viên: chỉ hiện khi QL có gửi ảnh mở dòng ngành con; dòng cuối tự đối chiếu cộng ngành với tổng của NV */
  const nganhTen = t => { t=String(t).normalize('NFC'); return t===t.toUpperCase()?t[0]+t.slice(1).toLowerCase():t; };
  const oNV = (n,i,cuoi) => {
    const sl=n.ng.reduce((a,g)=>a+(g[1]||0),0), dt=n.ng.reduce((a,g)=>a+(g[2]||0),0), co=n.ng.length>0;
    const lSL=n.sl!=null?n.sl-sl:0, lDT=n.dt-dt, saiDT=Math.abs(lDT)>0.5*(n.ng.length+1);   // app làm tròn từng dòng tới 1 tr
    const kt=!co?(n.dt>0?['w','⚠ Chưa có chi tiết ngành']:null):saiDT?['w',`⚠ ${lDT>0?'Thiếu':'Dư'} ${fmt(Math.abs(lDT),1)} tr so với tổng`]:lSL?['w',`⚠ ${lSL>0?'Thiếu':'Dư'} ${fmt(Math.abs(lSL))} SL (ngành ${fmt(sl)} / tổng ${fmt(n.sl)})`]:['k',`✔ Khớp tổng${n.sl!=null?' '+fmt(n.sl)+' SL':''}`];
    return `<div class="ov${cuoi?' full':''}${n.dt>0||co?'':' zero'}"><div class="oh"><span class="rk">${i+1}</span><b>${n.ten}</b><em>${n.off&&!n.dt?'OFF':fmt(n.dt,1)+'<small> tr</small>'}</em></div><div class="os"><span>Target ngày <b>${fmt(n.tg,1)}</b> tr</span><span>Dự kiến ngày ${n.off&&!n.dt?'<span class="pl na">OFF</span>':pill(n.pDay)}</span></div>
      ${co?`<table><thead><tr><th class="l">Ngành hàng</th><th>SL</th><th>DT (tr)</th></tr></thead><tbody>${[...n.ng].sort((a,b)=>(b[2]||0)-(a[2]||0)).map(g=>`<tr><td class="l">${nganhTen(g[0])}</td><td>${g[1]==null?'–':fmt(g[1])}</td><td><b>${g[2]?fmt(g[2]):'&lt;1'}</b></td></tr>`).join('')}</tbody></table>`:''}
      ${kt?`<div class="ok1 ${kt[0]}">${kt[1]}</div>`:n.off?'':'<div class="ok1 z">Chưa có doanh thu</div>'}</div>`; };
  const ctNV = x => `<div class="stt"><b>TOÀN SIÊU THỊ</b><span><i>Đã bán</i>${fmt(x.r.stDT,1)} tr</span><span><i>Target ngày</i>${fmt(x.stT,1)} tr</span><span><i>Dự kiến ngày</i>${pill(x.r.stDT*x.Kh/x.stT*100)}</span></div>
      <div class="ovs">${x.nv.map((n,i)=>oNV(n,i,i===x.nv.length-1&&x.nv.length%2)).join('')}</div>`;
  /* ---------- Realtime ---------- */
  function rt(x){
    const r=x.r, gio=r.gio.replace(':','h'), cf=E.cfg();
    const nvR=x.nv.map((n,i)=>`<tr><td class="dim">${i+1}</td><td class="l"><b>${n.ten}</b></td><td>${fmt(n.dt,1)}</td><td>${fmt(n.tg,1)}</td><td>${n.off&&!n.dt?'<span class="pl na">OFF</span>':pill(n.pDay)}</td></tr>`).join('');
    return `<div class="pp mb" style="width:780px">${head(`REALTIME ${gio} – NGÀY ${dmy(r.ngay)}`,cf.sub||'')}
    <div class="kps" style="grid-template-columns:1.25fr repeat(4,1fr);padding:0 0 18px;gap:8px">${kpi('Doanh thu hiện tại',fmt(r.stDT,1)+'<small> tr</small>','',`Target ngày ${fmt(x.stT,0)} tr`)}${kpi('Đạt target ngày',x.dat.length+'<small> môn</small>','ok','% HT từ 100%')}${kpi('Cận đích',x.can.length+'<small> môn</small>','mid','% HT 80–100%')}${kpi('Chưa đạt',x.chua.length+'<small> môn</small>','low','% HT dưới 80%')}${kpi('Về đích tháng',x.veDich.length+'<small> môn</small>','ok','không cần bán thêm')}</div>
    ${card('b','b',`DOANH THU ĐẾN ${gio.toUpperCase()}`,`Target = tháng ÷ ${x.N} ngày · Dự kiến bán đều ${cf.gioMo||8}h–${cf.gioDong||22}h`,
      x.nv.some(n=>n.ng.length)?ctNV(x):`<table><thead><tr><th>#</th><th class="l">Nhân viên</th><th>DT (tr)</th><th>Target ngày</th><th>Dự kiến ngày</th></tr></thead><tbody><tr class="tot"><td>–</td><td class="l">TOÀN SIÊU THỊ</td><td>${fmt(r.stDT,1)}</td><td>${fmt(x.stT,1)}</td><td>${pill(r.stDT*x.Kh/x.stT*100)}</td></tr>${nvR}</tbody></table>`)}
    ${card('p','p','THI ĐUA TRONG NGÀY',`Dự kiến tháng theo lũy kế hết ${x.base?dm(x.base.den):'–'}${x.exact?'':' (tạm)'}${(cf.bo||[]).length?' · Không tính '+cf.bo.join(', '):''}`,
      tdRT(x))}</div>`;
  }
  /* ---------- BCCN ---------- */
  function bccn(x, prev, nx){
    const r=x.r, cf=E.cfg();
    const ng=(r.nganh||[]).filter(a=>a[2]).sort((a,b)=>b[2]-a[2]).map(a=>`<tr><td class="l">${a[0]}</td><td>${a[1]==null?'–':fmt(a[1])}</td><td>${fmt(a[2])}</td><td>${r.stDT?fmt(a[2]/r.stDT*100,1)+'%':'–'}</td></tr>`).join('');
    const cards=x.nv.map((n,i)=>{ const hq=prev&&prev.nv&&prev.nv[n.ten]?prev.nv[n.ten].dt:null;
      const ar=hq==null?'':(n.dt>hq+0.5?'<span class="up">▲</span>':(n.dt<hq-0.5?'<span class="dn">▼</span>':'＝'));
      return `<div class="nv"><div class="nh"><span class="rk">${i+1}</span><b>${n.ten}</b></div><div class="big">${fmt(n.dt,1)}<small> tr</small> ${n.off&&!n.dt?'<span class="pl na">OFF</span>':pill(n.pDay)}</div>
      <div class="meta">Target ngày ${fmt(n.tg,1)} tr${n.tt!=null?` · Tỉ trọng ${fmt(n.tt,1)}%`:''}${n.sl!=null?` · SL ${n.sl}`:''}${n.vay?` · Vay ${fmt(n.vay)} tr`:''}</div>
      ${hq!=null?`<div class="meta">Hôm qua ${fmt(hq,1)} tr ${ar}</div>`:''}
      ${n.ng.length?`<table class="ngt">${n.ng.map(g=>`<tr><td class="l">${g[0]}</td><td>${g[1]??''}</td><td>${fmt(g[2])}</td></tr>`).join('')}</table>`:''}</div>`; }).join('');
    return `<div class="pp" style="width:1400px">${head(`BÁO CÁO CUỐI NGÀY – ${dmy(r.ngay)}`,`${cf.sub||''} · Số chốt lúc ${r.gio.replace(':','h')}`)}
    ${card('b','b','1. DOANH THU SIÊU THỊ HÔM NAY',`Target ngày = phần còn lại tháng ÷ ${x.con} ngày${x.exact?'':' (tạm tính)'}`,
      `<div class="kps" style="grid-template-columns:repeat(5,1fr)">${kpi('Doanh thu hôm nay',fmt(r.stDT,0)+'<small> tr</small>')}${kpi('Target ngày',fmt(x.stT,1)+'<small> tr</small>')}${kpi('% hoàn thành ngày',pct(r.stDT/x.stT*100),cl(r.stDT/x.stT*100))}${kpi(`Hôm qua${prev?' ('+dm(prev.ngay)+')':''}`,prev?fmt(prev.stDT,0)+'<small> tr</small>':'–')}${kpi('Môn thi đua đạt ngày',x.dat.length+`<small> / ${x.rows.length}</small>`,'ok')}</div>
      ${ng?`<div style="padding:0 18px 18px"><table style="border:1px solid #e6ebf2;border-radius:10px"><thead><tr><th class="l">Ngành hàng BI</th><th>SL</th><th>DT (tr)</th><th>Tỉ trọng</th></tr></thead><tbody>${ng}</tbody></table></div>`:''}`)}
    ${card('p','p','2. THI ĐUA HOÀN THÀNH NGÀY',`% DK tháng lấy từ LKNV hết ${x.base?dm(x.base.den):'–'}${(cf.bo||[]).length?' · Không tính '+cf.bo.join(', '):''}`,
      `<div class="kps" style="grid-template-columns:repeat(4,1fr)">${kpi('✔ Đạt target ngày',x.dat.length+'<small> môn</small>','ok')}${kpi('◆ Cận đích 80–100%',x.can.length+'<small> môn</small>','mid')}${kpi('✖ Chưa đạt',x.chua.length+'<small> môn</small>','low')}${kpi('Về đích tháng',x.veDich.length+'<small> môn</small>','ok','không cần bán thêm')}</div><div style="padding:0 18px 16px">${tdBang(x)}</div>`)}
    ${card('b','b','3. NHÂN VIÊN HÔM NAY','Xếp theo doanh thu QĐ · % so target ngày từng người',`<div class="nvs">${cards}</div>`)}
    ${card('p','p','4. NHẬN XÉT – CẦN CẢI THIỆN NGÀY MAI','',`<div class="nx"><div class="a"><b>Doanh thu:</b> ${nx.dt}</div>
      <div class="bb"><b>Nhắc ngay</b> (lũy kế tháng 70–100% nhưng hôm nay chưa đạt target ngày): ${nx.nhac.join(' · ')||'–'}</div>
      <div class="c">${nx.giu.length?`<b>Giữ nhịp:</b> ${nx.giu.join(' · ')}. `:''}${nx.datList.length?`<b>Đạt target ngày:</b> ${nx.datList.join(', ')}.`:(nx.giu.length?'':'<b>Giữ nhịp:</b> –')}</div>
      ${nx.uu||r.ghiChu?`<div class="d">${nx.uu} ${r.ghiChu||''}</div>`:''}</div>`)}</div>`;
  }
  return {CSS,lk,nv,rt,bccn,cl,cl70};
})();

export { E, R };
