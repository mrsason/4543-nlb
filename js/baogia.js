/* 🧾 Báo giá: đọc file / chữ dán, kiểm số, dựng Excel + PDF. Chạy hết trong máy, không gọi AI, không gửi dữ liệu khách ra ngoài. */
export const plain = s => String(s ?? '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
export const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim();
export const tien = n => Number.isFinite(n) ? String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.') : '';
const fmt = tien;

/* thư viện chỉ tải khi cần */
const LIB = { XLSX: ['https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', 'bộ đọc Excel'], JSZip: ['https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', 'bộ đọc hình'],
  ExcelJS: ['https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js', 'bộ tạo Excel'], jspdf: ['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'bộ tạo PDF'] }, LP = {};
const lib = k => window[k] ? Promise.resolve(window[k]) : LP[k] ||= new Promise((ok, no) => { const e = document.createElement('script'); e.src = LIB[k][0]; e.onload = () => ok(window[k]);
  e.onerror = () => { delete LP[k]; e.remove(); no(new Error('Không tải được ' + LIB[k][1] + ', kiểm tra mạng rồi thử lại')); }; document.head.appendChild(e); });
export const LOGO_URL = new URL('../icons/bao-gia-logo.png', import.meta.url).href;
let LOGO = '';
const logo = async () => LOGO ||= await fetch(LOGO_URL).then(r => r.blob()).then(b => new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }));

/* ---------- đọc số, đọc bảng ---------- */
export function num(v){
  if(typeof v==='number')return v;
  let s=plain(v).replace(/(vnd|dong|d|₫|\s)/g,'');if(!s)return NaN;
  let m;if(m=s.match(/^(\d+)(?:[.,](\d+))?(k|tr|trieu)(\d*)$/)){const u=m[3]==='k'?1e3:1e6;const f=m[2]||m[4];return Math.round((+m[1]+(f?+('0.'+f):0))*u)}
  if(/^\d{1,3}([.,]\d{3})+$/.test(s))return +s.replace(/[.,]/g,'');
  if(/^\d{1,3}(,\d{3})+\.\d+$/.test(s))return +s.replace(/,/g,'');
  if(/^\d{1,3}(\.\d{3})+,\d+$/.test(s))return +s.replace(/\./g,'').replace(',','.');
  return /^\d+(\.\d+)?$/.test(s)?+s:NaN;
}
function kind(h){
  const s=plain(h);if(!s||s.length>45)return'';
  if(/^(stt|no\.?|tt|#)$/.test(s))return'no';
  if(/^ten\b|\bname\b|\bproduct\b/.test(s))return'name';
  if(/\b(hinh|anh|picture|image|photo)\b/.test(s))return'pic';
  if(/khuyen mai|\bqua\b|\btang\b|ctkm|\bkm\b|uu dai|promotion/.test(s))return'gift';
  if(/thanh tien|tong tien|tong gia|\btotal\b|\bamount\b|gia tri/.test(s))return'total';
  if(/so luong|^sl\b|s\.luong|quantity|\bqty\b/.test(s))return'qty';
  if(/\bgia\b|\bprice\b/.test(s))return'price';
  if(/san pham|mo ta|hang hoa|mat hang|dien giai|model/.test(s))return'name';
  return'';
}
function guess(rows){ // bảng không có dòng tiêu đề
  const w=Math.max(...rows.map(r=>r.length)),cols=[];
  for(let c=0;c<w;c++){const v=rows.map(r=>r[c]).filter(x=>clean(x)!=='');if(!v.length)continue;
    const ns=v.map(num),isN=ns.filter(Number.isFinite).length>=v.length*.6;
    const mid=[...ns.filter(Number.isFinite)].sort((a,b)=>a-b);
    cols.push({c,isN,med:mid[mid.length>>1]||0,len:v.reduce((a,x)=>a+clean(x).length,0)/rows.length,seq:rows.length>1&&ns.every((x,i)=>x===i+1),sum:mid.reduce((a,b)=>a+b,0)})}
  const m={},t=cols.filter(x=>!x.isN).sort((a,b)=>b.len-a.len),big=cols.filter(x=>x.isN&&x.med>=1000).sort((a,b)=>a.sum-b.sum),small=cols.filter(x=>x.isN&&x.med<1000);
  if(t[0])m.name=t[0].c;if(t[1])m.gift=t[1].c;if(big[0])m.price=big[0].c;if(big[1])m.total=big[big.length-1].c;
  const q=small.length>1?small.find(x=>!(x.seq&&x.c===Math.min(...small.map(y=>y.c)))):small.find(x=>!(x.seq&&m.name!==undefined&&x.c<m.name));if(q)m.qty=q.c;
  return m;
}
function table(rows){
  let at=-1,map=null,best=1;
  rows.slice(0,40).forEach((r,i)=>{const m={};r.forEach((h,c)=>{const k=kind(h);if(k&&m[k]===undefined)m[k]=c});
    const n=['name','qty','price','total'].filter(k=>m[k]!==undefined).length;if(m.name!==undefined&&n>best){best=n;at=i;map=m}});
  const head=at>=0;if(!head)map=guess(rows.filter(r=>r.some(x=>clean(x)!=='')));
  if(map.name===undefined)throw Error('Không tìm thấy cột tên sản phẩm. Đặt tiêu đề cột: Tên sản phẩm, Số lượng, Giá, Khuyến mãi.');
  const items=[],warn=[];
  for(let i=at+1;i<rows.length;i++){const r=rows[i],n=clean(r[map.name]);
    if(r.some(x=>/^tong( cong| tien)?\s*:?$/.test(plain(x))))break;
    if(!n){const p=num(r[map.price??map.total]);if(p>0)warn.push(`Dòng ${i+1} trong file có giá ${fmt(p)}đ nhưng không có tên, đã bỏ qua.`);continue}
    const get=k=>map[k]===undefined?undefined:r[map[k]];
    let q=map.qty===undefined?1:num(get('qty')),p=num(get('price')),t=num(get('total'));
    if(map.price!==undefined&&map.total!==undefined&&p>0&&t>0&&Math.abs(p*q-t)>1)warn.push(`${n}: file ghi thành tiền ${fmt(t)}đ, nhưng đơn giá × số lượng = ${fmt(p*q)}đ.`);
    items.push({n,q,p:map.price!==undefined?p:t,g:clean(get('gift')).replace(/^(quà tặng|tặng)\s*:?\s*/i,'').replace(/^./,c=>c.toUpperCase()),row:i});
  }
  if(!items.length)throw Error('Không đọc được dòng sản phẩm nào trong file.');
  if(map.qty===undefined)warn.push('File không có cột số lượng, đang để mỗi món 1 cái.');
  const ph=head&&map.price!==undefined?plain(rows[at][map.price]):'';
  const mode=map.price===undefined?'total':map.total!==undefined||/don gia|unit/.test(ph)?'unit':null;
  return{items,warn,mode};
}

/* ---------- hình trong file .xlsx (hình nổi và hình nằm trong ô) ---------- */
const xml=t=>new DOMParser().parseFromString(t,'application/xml');
const tags=(d,n)=>[...d.getElementsByTagNameNS('*',n)];
async function pictures(buf,sheetName){
  const JSZip=await lib('JSZip');const out={},z=await JSZip.loadAsync(buf),rd=async p=>z.file(p)?xml(await z.file(p).async('string')):null;
  const join=(base,t)=>{if(t[0]==='/')return t.slice(1);const a=base.split('/').slice(0,-1);for(const x of t.split('/'))x==='..'?a.pop():a.push(x);return a.join('/')};
  const rels=async p=>{const d=await rd(p.replace(/([^/]+)$/,'_rels/$1.rels')),o={};if(d)for(const r of tags(d,'Relationship'))if(r.getAttribute('TargetMode')!=='External')o[r.getAttribute('Id')]=join(p,r.getAttribute('Target'));return o};
  const rid=(e,n)=>e?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships',n);
  const wb=await rd('xl/workbook.xml'),wr=await rels('xl/workbook.xml');
  const sh=tags(wb,'sheet').find(s=>s.getAttribute('name')===sheetName),sp=wr[rid(sh,'id')];if(!sp)return out;
  const sd=await rd(sp),sr=await rels(sp);
  const load=async p=>{const f=p&&z.file(p);if(!f||!/\.(png|jpe?g|gif|webp|bmp)$/i.test(p))return null;return shrink(await f.async('blob'))};
  const dr=tags(sd,'drawing')[0];
  if(dr){const dp=sr[rid(dr,'id')],dd=await rd(dp),drr=await rels(dp);
    for(const p of tags(dd,'pic')){const a=p.closest?.('*')&&(function f(e){return/Anchor$/.test(e.localName)?e:e.parentNode?.localName?f(e.parentNode):null})(p);if(!a)continue;
      const rw=k=>{const e=tags(a,k)[0];return e?+tags(e,'row')[0].textContent:null},f=rw('from'),t=rw('to');if(f===null)continue;
      const i=await load(drr[rid(tags(p,'blip')[0],'embed')]);if(i)out[t===null?f:Math.floor((f+t)/2)]=i}}
  const md=await rd('xl/metadata.xml'),rv=await rd('xl/richData/rdrichvalue.xml'),rr=await rd('xl/richData/richValueRel.xml');
  if(md&&rv&&rr){const rm=await rels('xl/richData/richValueRel.xml'),ids=tags(rr,'rel').map(e=>rid(e,'id')),rvs=tags(rv,'rv');
    const vm=tags(tags(md,'valueMetadata')[0]||md,'bk'),fm=tags(md,'rvb');
    for(const c of tags(sd,'c')){const k=c.getAttribute('vm');if(!k)continue;const v=+tags(vm[k-1],'rc')[0].getAttribute('v'),ix=+fm[v]?.getAttribute('i');
      const i=await load(rm[ids[+tags(rvs[ix],'v')[0]?.textContent]]);if(i)out[+c.getAttribute('r').replace(/\D/g,'')-1]??=i}}
  return out;
}
export async function shrink(blob){ // thu nhỏ hình, trả về JPEG nền trắng
  const u=URL.createObjectURL(blob);try{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,420/im.naturalWidth,300/im.naturalHeight),c=document.createElement('canvas');
    c.width=Math.max(1,im.naturalWidth*k|0);c.height=Math.max(1,im.naturalHeight*k|0);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
    return{d:c.toDataURL('image/jpeg',.88),w:c.width,h:c.height}}catch{return null}finally{URL.revokeObjectURL(u)}
}

const utf=s=>{try{return/[\u0080-\u00ff]/.test(s)&&!/[^\u0000-\u00ff]/.test(s)?new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(s,c=>c.charCodeAt(0))):s}catch{return s}}; // thư viện đọc ghi chú tiếng Việt bị lệch mã

export async function docFile(f){
  const X=await lib('XLSX'),buf=await f.arrayBuffer(),csv=/\.csv$/i.test(f.name);
  const wb=csv?X.read(new TextDecoder().decode(buf),{type:'string',raw:true}):X.read(buf,{type:'array'});
  let res,name,err;const vis=wb.SheetNames.filter((_,i)=>!wb.Workbook?.Sheets?.[i]?.Hidden);
  for(name of vis){const ws=wb.Sheets[name];if(!ws['!ref'])continue;const R=X.utils.decode_range(ws['!ref']);R.s={r:0,c:0};
    try{res=table(X.utils.sheet_to_json(ws,{header:1,raw:true,defval:'',range:R,blankrows:true}));break}catch(e){err=e}}
  if(!res)throw err||Error('File trống.');
  if(!csv&&/\.xls[xm]$/i.test(f.name)){try{const p=await pictures(buf,name);res.items.forEach(i=>{if(p[i.row])i.img=p[i.row]})}catch(e){console.warn(e);res.warn.push('Không lấy được hình trong file, bấm ô hình ở từng món để thêm.')}}
  const ws=wb.Sheets[name];res.notes=[];
  for(const a in ws){if(a[0]==='!')continue;const seen=new Set;for(const c of ws[a].c||[]){const t=clean(utf(String(c.t||'')).replace(/^\[Threaded comment\][\s\S]*?Comment:/i,'').replace(/\bReply:/g,' → '));if(t&&!seen.has(t)){seen.add(t);const m=res.items.find(i=>i.row===X.utils.decode_cell(a).r);res.notes.push({o:a,sp:m?m.n:'',t})}}}
  if(vis.length>1)res.warn.push(`File có ${vis.length} trang, đang lấy trang "${name}".`);
  return res;
}
export function docChu(t){
  const sep=/\t/.test(t)?/\t/:/\|/.test(t)?/\|/:/;/.test(t)?/;/:/\s{2,}|\s+-\s+/;
  return{notes:[],...table(t.split(/\r?\n/).filter(l=>l.trim()).map(l=>l.replace(/^\s*\|/,'').split(sep).map(clean)))};
}
export function parseCust(t){
  const L=t.split(/\r?\n/).map(clean).filter(Boolean),o={n:'',t:'',a:''};
  for(const l of L){const p=plain(l);let m;
    if(/ma so thue|\bmst\b/.test(p)&&(m=l.match(/\d{10}(?:-?\d{3})?/)))o.t=m[0];
    else if(/^\d{10}(-?\d{3})?$/.test(l))o.t=l;
    else if(/^dia chi/.test(p))o.a=clean(l.replace(/^địa chỉ(\s*thuế)?\s*:?/i,''));
    else if(!o.n&&/cong ty|chi nhanh|doanh nghiep|\bhtx\b|truong|benh vien|co so|ho kinh doanh/.test(p))o.n=clean(l.replace(/^(tên( công ty)?|đơn vị)\s*:/i,''));
    else if(!o.n)o.n=l;else if(!o.a)o.a=l}
  return o;
}


/* ---------- tính và kiểm. B = {items:[{n,q,p,g,img}], mode:'unit'|'total'|null, vat:'gom'|'chua', cust:{n,t,a}} ---------- */
export const donGia=(B,i)=>B.mode==='total'?i.p/i.q:i.p,thanhTien=(B,i)=>B.mode==='total'?i.p:i.p*i.q,tong=B=>B.items.reduce((a,i)=>a+thanhTien(B,i),0);
/* VAT: 'gom' = giá nhập đã có thuế, tổng giữ nguyên; 'chua' = giá nhập chưa thuế, cộng thêm dòng thuế. Bản nháp cũ không có vat thì tính là 'gom' */
export const VAT=10,chuaVat=B=>B.vat==='chua',thue=B=>chuaVat(B)?Math.round(tong(B)*VAT/100):0,tongCong=B=>tong(B)+thue(B);
export const dongTong=B=>chuaVat(B)?[['CỘNG TIỀN HÀNG (CHƯA GỒM VAT):',tong(B)],[`THUẾ VAT ${VAT}%:`,thue(B)],[`TỔNG CỘNG (ĐÃ GỒM VAT ${VAT}%):`,tongCong(B)]]:[[`TỔNG CỘNG (ĐÃ GỒM VAT ${VAT}%):`,tong(B)]];
export function dieuKhoan(B,cfg){ // điều khoản 1 luôn nói đúng lựa chọn VAT, kể cả khi quản lý sửa câu chữ
  const c=`${chuaVat(B)?'chưa':'đã'} bao gồm VAT ${VAT}%`,s=clean(cfg.dk1).normalize('NFC'),re=/(đã|chưa)\s+(bao\s+)?gồm\s+(thuế\s+)?(VAT|GTGT)(\s*\(?\d+\s*%\)?)?/i;
  const d=re.test(s)?s.replace(re,c):`Giá trên ${c}${s?'. '+s:''}`;
  return[chuaVat(B)?d.replace(/^Giá trên/i,'Đơn giá trên'):d,cfg.dk2,cfg.dk3,cfg.dk4];
}
export const dung={q:i=>Number.isInteger(i.q)&&i.q>0,p:i=>Number.isFinite(i.p)&&i.p>0};
export function kiem(B){ // e: lỗi phải sửa (kèm chỗ cần sửa), w: nhắc xem lại
  const e=[],w=[],E=(t,s)=>e.push({t,s});
  if(!B.items.length)E('Chưa có sản phẩm','#bg-nhap');
  if(!B.mode&&B.items.some(i=>i.q>1))E('Chọn giá đang ghi là giá 1 cái hay giá tổng','#bg-mode');
  const seen={};B.items.forEach((i,k)=>{const n=`Món ${k+1}`,s=c=>`[data-i="${k}"] ${c}`;
    if(!clean(i.n))E(`${n}: thiếu tên`,s('[data-k=n]'));if(!dung.q(i))E(`${n}: số lượng chưa đúng`,s('[data-k=q]'));
    if(!dung.p(i))E(`${n}: thiếu giá`,s('[data-k=p]'));else if(i.p%1)E(`${n}: giá có số lẻ`,s('[data-k=p]'));
    else if(B.mode==='total'&&dung.q(i)&&i.p%i.q)E(`${n}: ${fmt(i.p)}đ không chia hết cho ${i.q}`,s('[data-k=p]'));
    else if(dung.q(i)&&donGia(B,i)<10000)w.push(`${n}: đơn giá chỉ ${fmt(donGia(B,i))}đ, xem lại giá.`);
    const p=plain(i.n);if(p&&seen[p])w.push(`${n} trùng tên với món ${seen[p]}.`);else if(p)seen[p]=k+1});
  if(!clean(B.cust.n))E('Chưa có tên công ty','#bg-cn');
  if(B.cust.t&&!/^\d{10}(-?\d{3})?$/.test(B.cust.t))E('Mã số thuế phải 10 hoặc 13 số','#bg-ct');
  if(clean(B.cust.n)&&(!B.cust.t||!B.cust.a))w.push('Khách còn thiếu '+[!B.cust.t&&'mã số thuế',!B.cust.a&&'địa chỉ'].filter(Boolean).join(' và ')+'.');
  return{e,w};
}
/* ---------- xuất file ---------- */
export const tenFile=B=>'Bao_gia_'+(plain(B.cust.n).replace(/^(cong ty)?\s*(tnhh|co phan|cp)?\s*(mtv|mot thanh vien)?\s*/,'').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').toUpperCase()||'KHACH');
export async function fileMau(){
  await lib('ExcelJS');const wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('San pham');ws.columns=[8,60,12,18,45].map(width=>({width}));
  ws.addRow(['STT','Tên sản phẩm','Số lượng','Đơn giá','Khuyến mãi']).font={bold:true,name:'Times New Roman'};ws.addRow([1,'Nồi cơm điện tử 1.5 lít (dòng ví dụ, xóa khi dùng)',2,1950000,'Bếp điện từ đơn (2 cái)']);ws.getColumn(4).numFmt='#,##0';
  return new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
export async function taoExcel(B,cfg){
  await lib('ExcelJS');const LOGO=await logo(),dk=dieuKhoan(B,cfg);
  const wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('Báo giá',{views:[{showGridLines:false}]});wb.creator='Điện Máy Xanh 251 Nguyễn Lương Bằng';
  ws.columns=[2.84,16,110,14.4,22.4,26].map(width=>({width}));
  const N=B.items.length,F=(o={})=>({name:'Times New Roman',size:15,color:{argb:'FF000000'},...o}),T={style:'thin',color:{argb:'FF000000'}},box={top:T,left:T,bottom:T,right:T},blk={type:'pattern',pattern:'solid',fgColor:{argb:'FF000000'}},W={argb:'FFFFFFFF'};
  const put=(a,v,f,al)=>{const c=ws.getCell(a);c.value=v;c.font=F(f);c.alignment={vertical:'middle',...al};return c},ht=(r,h)=>ws.getRow(r).height=h;
  put('B1',cfg.ten,{bold:true,size:18});ht(1,38);put('B2','Điện thoại: '+cfg.dt);put('B3','Mã số thuế: '+cfg.mst);for(const [r,h] of [[2,20],[3,20],[4,12],[5,20],[9,14]])ht(r,h);
  ws.addImage(wb.addImage({base64:LOGO,extension:'png'}),{tl:{nativeCol:4,nativeColOff:0,nativeRow:0,nativeRowOff:57000},ext:{width:203,height:43}});
  put('B5','Kính gửi Quý khách:',{bold:true,color:W});for(const c of'BCD')ws.getCell(c+5).fill=blk;
  [['Đơn vị:',B.cust.n],['Địa chỉ:',B.cust.a],['Mã số thuế:',B.cust.t]].forEach(([l,v],i)=>{put('B'+(6+i),l);put('C'+(6+i),v,{bold:true},{wrapText:i===1&&v.length>90});ht(6+i,i===1&&v.length>90?40:20)});
  put('E6','Ngày báo giá:',{},{horizontal:'right'});put('E7','Hiệu lực đến:',{},{horizontal:'right'});for(const a of['F6','F7']){ws.getCell(a).numFmt='dd/mm/yyyy';ws.getCell(a).font=F();ws.getCell(a).alignment={horizontal:'center',vertical:'middle'}}
  ['STT','TÊN SẢN PHẨM','SỐ LƯỢNG','ĐƠN GIÁ (VNĐ)','THÀNH TIỀN (VNĐ)'].forEach((h,i)=>{const c=put('BCDEF'[i]+10,h,{bold:true,size:12,color:W},{horizontal:'center'});c.fill=blk;c.border=box});ht(10,24);
  const pic=B.items.some(i=>i.img);
  B.items.forEach((i,k)=>{const r=11+k;ht(r,pic?66:i.g?46:34);
    put('B'+r,k+1,{bold:true},{horizontal:'center'});put('C'+r,i.g?{richText:[{text:i.n+'\n',font:F({bold:true})},{text:'Quà tặng: '+i.g,font:F({italic:true})}]}:i.n,{bold:true},{wrapText:true,horizontal:'left',indent:pic?12:1});
    put('D'+r,i.q,{bold:true},{horizontal:'center'});put('E'+r,donGia(B,i),{bold:true},{horizontal:'center'}).numFmt='#,##0';put('F'+r,{formula:`D${r}*E${r}`,result:thanhTien(B,i)},{bold:true},{horizontal:'right',indent:1}).numFmt='#,##0';
    for(const c of'BCDEF')ws.getCell(c+r).border=box;
    if(i.img){const z=Math.min(100/i.img.w,78/i.img.h),w=i.img.w*z|0,h=i.img.h*z|0;ws.addImage(wb.addImage({base64:i.img.d,extension:'jpeg'}),{tl:{nativeCol:2,nativeColOff:(8+(100-w>>1))*9525,nativeRow:r-1,nativeRowOff:(88-h>>1)*9525},ext:{width:w,height:h}})}});
  let r=11+N;const r0=r,ct=[`SUM(F11:F${r0-1})`,`ROUND(F${r0}*${VAT}%,0)`,`F${r0}+F${r0+1}`];
  dongTong(B).forEach(([l,v],i,a)=>{ws.mergeCells(`B${r}:E${r}`);put('B'+r,l,{bold:true},{horizontal:'left'});put('F'+r,{formula:ct[i],result:v},{bold:true},{horizontal:'right',indent:1}).numFmt='#,##0';for(const c of'BCDEF')ws.getCell(c+r).border=box;ht(r,i===a.length-1?40:28);r++});
  put('B'+r,'Các điều khoản lưu ý:',{bold:true,color:W});for(const c of'BCDEF')ws.getCell(c+r).fill=blk;ht(r,20);
  for(let n=1;n<5;n++){r++;put('B'+r,`${n}. ${dk[n-1]}`);ht(r,21);ws.getCell('B'+r).border={left:T,...(n===4&&{bottom:T})};if(n===4)for(const c of'CDE')ws.getCell(c+r).border={bottom:T};ws.getCell('F'+r).border={right:T,...(n===4&&{bottom:T})}}
  r+=2;for(const [t,f] of [['Nếu quý khách cần hỗ trợ thêm thông tin, vui lòng liên hệ với '+cfg.lh],['Số điện thoại: '+cfg.dt],['Số tài khoản Công Ty Cổ Phần Đầu Tư Điện Máy Xanh: '+cfg.tk],['Ngân hàng: '+cfg.nh],[''],['Cảm ơn Quý Khách đã cộng tác với Điện Máy Xanh.',{bold:true,italic:true}],['Đại diện cửa hàng ký đóng dấu:']]){put('B'+r,t,f);ht(r,21);r++}
  ws.pageSetup={paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:N>16?0:1,horizontalCentered:true,printArea:`B1:F${r+3}`,printTitlesRow:'10:10',margins:{left:.4,right:.4,top:.4,bottom:.4,header:.2,footer:.2}};
  return new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
export async function taoPdf(B,cfg){
  await lib('jspdf');const LOGO=await logo(),{FONTS}=await import('./vendor/baogia-font.js'),dk=dieuKhoan(B,cfg),DT=dongTong(B);
  const d=new jspdf.jsPDF({unit:'mm',format:'a4',compress:true});
  for(const [s,k] of [['normal','Regular'],['bold','Bold'],['italic','Italic'],['bolditalic','BoldItalic']]){d.addFileToVFS(k+'.ttf',FONTS[k]);d.addFont(k+'.ttf','S',s)}
  d.setProperties({title:'Báo giá - '+B.cust.n});d.setLineWidth(.2);
  const L=12,R=198,X=[L,23,132,149,172,R];let y=17;
  const t=(s,x,yy,o={})=>{d.setFont('S',o.f||'normal');d.setFontSize(o.z||9.5);d.setTextColor(o.c??0);d.text(s,x,yy,{align:o.a||'left'})},wrap=(s,w,f,z=9.5)=>{d.setFont('S',f);d.setFontSize(z);return d.splitTextToSize(s,w)};
  t(cfg.ten,L,y,{f:'bold',z:11.5});d.addImage(LOGO,'PNG',R-26,11,26,8.5);y+=5;t('Điện thoại: '+cfg.dt,L,y);y+=4.2;t('Mã số thuế: '+cfg.mst,L,y);y+=3;
  d.setFillColor(0);d.rect(L,y,X[2]-L,4.6,'F');t('Kính gửi Quý khách:',L+1,y+3.4,{f:'bold',c:255});y+=8.4;
  t('Ngày báo giá:',176,y,{a:'right'});t('Hiệu lực đến:',176,y+4.3,{a:'right'});
  for(const [l,v] of [['Đơn vị:',B.cust.n],['Địa chỉ:',B.cust.a],['Mã số thuế:',B.cust.t]]){t(l,L,y);const w=wrap(v||' ',118,'bold');w.forEach((s,i)=>t(s,33,y+i*4.2,{f:'bold'}));y+=4.3*w.length}
  const head=()=>{d.setFillColor(0);d.rect(L,y,R-L,5.4,'F');['STT','TÊN SẢN PHẨM','SỐ LƯỢNG','ĐƠN GIÁ (VNĐ)','THÀNH TIỀN (VNĐ)'].forEach((h,i)=>t(h,(X[i]+X[i+1])/2,y+3.7,{f:'bold',z:6.8,c:255,a:'center'}));y+=5.4};
  y+=2;head();const pic=B.items.some(i=>i.img),x0=X[1]+(pic?20:2);
  B.items.forEach((i,k)=>{const a=wrap(i.n,X[2]-x0-2,'bold'),b=i.g?wrap('Quà tặng: '+i.g,X[2]-x0-2,'italic',9):[],th=(a.length+b.length)*4,h=Math.max(pic?12.6:8,th+3);
    if(y+h>280){d.addPage();y=14;head()}
    d.setDrawColor(0);for(let c=0;c<5;c++)d.rect(X[c],y,X[c+1]-X[c],h);
    if(i.img){const z=Math.min(15.5/i.img.w,(12.6-1.2)/i.img.h),w=i.img.w*z,g=i.img.h*z;d.addImage(i.img.d,'JPEG',X[1]+1.5+(16-w)/2,y+(h-g)/2,w,g)}
    let q=y+(h-th)/2+3;a.forEach(s=>{t(s,x0,q,{f:'bold'});q+=4});b.forEach(s=>{t(s,x0,q,{f:'italic',z:9});q+=4});
    const m=y+h/2+1.1;t(String(k+1),17.5,m,{f:'bold',a:'center'});t(String(i.q),140.5,m,{f:'bold',a:'center'});t(fmt(donGia(B,i)),160.5,m,{f:'bold',a:'center'});t(fmt(thanhTien(B,i)),R-2,m,{f:'bold',a:'right'});y+=h});
  if(y+67+8*DT.length>290){d.addPage();y=14}
  for(const [l,v] of DT){d.rect(L,y,X[4]-L,8);d.rect(X[4],y,R-X[4],8);t(l,L+1,y+5.2,{f:'bold'});t(fmt(v),R-2,y+5.2,{f:'bold',a:'right'});y+=8}
  d.setFillColor(0);d.rect(L,y,R-L,4.6,'F');t('Các điều khoản lưu ý:',L+1,y+3.4,{f:'bold',c:255});y+=4.6;const y1=y;
  for(let n=1;n<5;n++)for(const s of wrap(`${n}. ${dk[n-1]}`,R-L-3,'normal')){y+=4.2;t(s,L+1,y-.8)}
  y+=.8;d.rect(L,y1,R-L,y-y1);y+=6;
  for(const s of ['Nếu quý khách cần hỗ trợ thêm thông tin, vui lòng liên hệ với '+cfg.lh,'Số điện thoại: '+cfg.dt,'Số tài khoản Công Ty Cổ Phần Đầu Tư Điện Máy Xanh: '+cfg.tk,'Ngân hàng: '+cfg.nh]){t(s,L,y);y+=4.4}
  y+=4;t('Cảm ơn Quý Khách đã cộng tác với Điện Máy Xanh.',L,y,{f:'bolditalic'});t('Đại diện cửa hàng ký đóng dấu:',L,y+4.4);
  return d.output('blob');
}
