'use strict';
(()=>{
const AUTOLOCK=120000,HIDELOCK=60000,REVEAL=15000,ITER=600000,VER='2.0';
const enc=new TextEncoder(),dec=new TextDecoder(),root=document.getElementById('app');
let K=null,META=null,BIO=null,items=[],tab='card',idle,hiddenAt=0,tt,busy=0;

/* ---------- ابزارها (ساخت DOM بدون innerHTML برای داده‌ها = بدون XSS) ---------- */
const h=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a){const v=a[k];if(v==null||v===false)continue;if(k==='class')e.className=v;else if(k.slice(0,2)==='on')e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v)}for(const x of c.flat())if(x!=null&&x!==false)e.append(x);return e};
const ICONS={
eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
eyeoff:'<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A16.6 16.6 0 0 0 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
copy:'<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M16 8V5.5A2.5 2.5 0 0 0 13.5 3h-8A2.5 2.5 0 0 0 3 5.5v8A2.5 2.5 0 0 0 5.5 16H8"/>',
edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
lock:'<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',
card:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/>',
key:'<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M16 7l3 3"/>',
sliders:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
fingerprint:'<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
contrast:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
download:'<path d="M12 3v12M7 11l5 5 5-5M5 21h14"/>',upload:'<path d="M12 16V4M7 9l5-5 5 5M5 21h14"/>',
db:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>'};
const ic=n=>{const s=h('span',{class:'ic'});s.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[n]+'</svg>';return s};
const LS={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const b64=u=>btoa(String.fromCharCode(...u)),unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const dg=s=>String(s??'').replace(/[\u06f0-\u06f9]/g,d=>d.charCodeAt(0)-1776).replace(/[\u0660-\u0669]/g,d=>d.charCodeAt(0)-1632); // ارقام فارسی/عربی ← انگلیسی
const only=s=>dg(s).replace(/\D/g,'');
const fmt=s=>only(s).slice(0,16).replace(/(\d{4})(?=\d)/g,'$1 ');
const toast=m=>{const t=document.getElementById('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),1800)};
const copy=async(v,l)=>{try{await navigator.clipboard.writeText(v);toast(l+' کپی شد')}catch{toast('کپی انجام نشد')}};
const show=(...n)=>root.replaceChildren(...n);

/* ---------- ذخیره‌سازی: IndexedDB (نه کش مرورگر) ---------- */
const DB=new Promise((ok,no)=>{const r=indexedDB.open('ramzyar',1);r.onupgradeneeded=()=>{r.result.createObjectStore('meta');r.result.createObjectStore('items',{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const idb=(st,m,fn)=>DB.then(db=>new Promise((ok,no)=>{const t=db.transaction(st,m,m==='readwrite'?{durability:'strict'}:undefined),r=fn(t);t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)}));

/* ---------- رمزنگاری: PBKDF2-SHA256 (600k) ← کلید AES-256-GCM، IV تصادفی برای هر رکورد ---------- */
const kdf=async(pw,salt,iter)=>{const m=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},m,256))};
const toKey=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
const seal=async(k,obj,aad)=>{const iv=rnd(12),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(aad)},k,enc.encode(JSON.stringify(obj)));return{iv:b64(iv),ct:b64(new Uint8Array(ct))}};
const unseal=async(k,r,aad)=>JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(r.iv),additionalData:enc.encode(aad)},k,unb64(r.ct))));
const mk=async pw=>{const salt=rnd(16),raw=await kdf(pw,salt,ITER),k=await toKey(raw),chk=await seal(k,'ok','chk');META={v:1,kdf:'PBKDF2-SHA256',iter:ITER,salt:b64(salt),chk};await idb('meta','readwrite',t=>t.objectStore('meta').put(META,'vault'));K=k;return raw};
const tryRaw=async(pw,m)=>{try{const raw=await kdf(pw,unb64(m.salt),m.iter);await unseal(await toKey(raw),m.chk,'chk');return raw}catch{return null}};
const loadAll=async()=>{items=[];let bad=0;for(const r of await idb('items','readonly',t=>t.objectStore('items').getAll())){try{items.push({...await unseal(K,r,r.id),id:r.id,t:r.t,ts:r.ts})}catch{bad++}}items.sort((a,b)=>b.ts-a.ts);if(bad)toast(bad+' مورد خوانده نشد')};
const put=(t,d,id=crypto.randomUUID())=>seal(K,d,id).then(r=>idb('items','readwrite',x=>x.objectStore('items').put({id,t,...r,ts:Date.now()})));
const rm=id=>idb('items','readwrite',t=>t.objectStore('items').delete(id));

/* ---------- ورود با اثر انگشت (WebAuthn): کلید گاوصندوق با یک راز بسته‌بندی می‌شود ---------- */
const wrapKey=async S=>crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:enc.encode('ramzyar-bio-v1')},await crypto.subtle.importKey('raw',S,'HKDF',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const bioOK=async()=>{try{return !!(window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())}catch{return false}};
const bioKey=async()=>{if(!BIO||!META)return null;try{
 const a=await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:'public-key',id:unb64(BIO.id),transports:BIO.tr}],userVerification:'required',timeout:60000,extensions:BIO.m==='prf'?{prf:{eval:{first:unb64(BIO.salt)}}}:{}}});
 const S=BIO.m==='prf'?a.getClientExtensionResults().prf?.results?.first:BIO.m==='uh'?a.response.userHandle:unb64(BIO.gs);
 if(!S)return null;
 const raw=unb64(await unseal(await wrapKey(new Uint8Array(S)),BIO.w,'bio')),k=await toKey(raw);raw.fill(0);
 await unseal(k,META.chk,'chk');return k}catch{return null}};
const bioWizard=(raw,host,done)=>{
 const U=rnd(32),salt=rnd(32);let id,tr;
 const end=ok=>{raw.fill(0);done(ok)},
 btn=(t,f,c='')=>h('button',{type:'button',class:'btn '+c,onclick:f},t),
 view=(t,p,...b)=>host.replaceChildren(h('div',{class:'gate wz'},h('span',{class:'cir'},ic('fingerprint')),h('h2',{},t),h('p',{class:'mu'},p),...b)),
 fail=m=>view('فعال‌سازی انجام نشد',m,btn('تلاش دوباره',intro),btn('بستن',()=>end(false),'ghost')),
 finish=async(m,S)=>{try{const w=await seal(await wrapKey(S),b64(raw),'bio');BIO={v:1,m,id:b64(id),tr,salt:b64(salt),w,...(m==='gate'?{gs:b64(S)}:{})};await idb('meta','readwrite',t=>t.objectStore('meta').put(BIO,'bio'));toast('ورود با اثر انگشت فعال شد.');end(true)}catch{BIO=null;fail('ذخیرهٔ تنظیمات ناموفق بود.')}},
 verify=async()=>{try{
  const a=await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:'public-key',id,transports:tr}],userVerification:'required',timeout:60000,extensions:{prf:{eval:{first:salt}}}}});
  const p=a.getClientExtensionResults?.().prf?.results?.first,u=a.response.userHandle&&new Uint8Array(a.response.userHandle);
  if(p)return finish('prf',new Uint8Array(p));
  if(u&&eq(u,U))return finish('uh',u);
  view('فعال‌سازی در حالت ساده','این مرورگر اجازهٔ اتصال کلید رمزنگاری به اثر انگشت را نمی‌دهد. در حالت ساده، کلید رمزنگاری روی همین گوشی نگه‌داری می‌شود و اثر انگشت فقط نقش قفل ورود را دارد؛ امنیت آن از رمز اصلی کمتر است. فعال شود؟',btn('فعال کن',()=>finish('gate',rnd(32))),btn('فعال نشود',()=>end(false),'ghost'))
 }catch{fail('اثر انگشت یا قفل گوشی تأیید نشد.')}},
 step2=()=>view('تأیید نهایی','برای تکمیل فعال‌سازی، یک بار دیگر اثر انگشت (یا قفل گوشی) را تأیید کنید.',btn('تأیید',verify),btn('انصراف',()=>end(false),'ghost')),
 create=async()=>{try{
  const c=await navigator.credentials.create({publicKey:{rp:{name:'رمز یار'},user:{id:U,name:'ramz-yar',displayName:'رمز یار'},challenge:rnd(32),pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'preferred',userVerification:'required'},attestation:'none',timeout:60000,extensions:{prf:{eval:{first:salt}}}}});
  id=new Uint8Array(c.rawId);const t=c.response.getTransports?.()||[];tr=t.length?t:['internal'];
  const p=c.getClientExtensionResults?.().prf?.results?.first;
  if(p)finish('prf',new Uint8Array(p));else step2()
 }catch{fail('اثر انگشت یا قفل گوشی تأیید نشد، یا این مرورگر از آن پشتیبانی نمی‌کند.')}},
 intro=()=>view('ورود سریع با اثر انگشت','می‌خواهید دفعه‌های بعد بدون تایپ رمز، با اثر انگشت وارد شوید؟ رمز اصلی همچنان کار می‌کند.',btn('فعال کن',create),btn('فعلاً نه',()=>end(false),'ghost'));
 intro()};

/* ---------- بانک‌ها (از روی 6 رقم اول؛ فقط نام) ---------- */
const BANKS=`603799|بانک ملی ایران
589210|بانک سپه
627648|بانک توسعه صادرات
627961|بانک صنعت و معدن
603770,639217|بانک کشاورزی
628023|بانک مسکن
627760|پست بانک ایران
502908|بانک توسعه تعاون
627412|بانک اقتصاد نوین
622106,627884,639194|بانک پارسیان
502229,639347|بانک پاسارگاد
627488,502910|بانک کارآفرین
621986|بانک سامان
639346|بانک سینا
639607|بانک سرمایه
636214|بانک آینده
502806,504706|بانک شهر
502938|بانک دی
603769|بانک صادرات ایران
610433|بانک ملت
627353,585983|بانک تجارت
589463|بانک رفاه کارگران
627381|بانک انصار
639370|بانک مهر اقتصاد
639599|بانک قوامین
606373|بانک قرض‌الحسنه مهر ایران
505416|بانک گردشگری
505785|بانک ایران زمین
585947,505809|بانک خاورمیانه
636949|بانک حکمت ایرانیان
628157|موسسه اعتباری توسعه
505801|موسسه اعتباری کوثر
507677|موسسه اعتباری نور
606256|موسسه اعتباری ملل
581874|بانک ایران‌ونزوئلا
504172|بانک قرض‌الحسنه رسالت
636795|بانک مرکزی ایران`;
const BM={};for(const l of BANKS.split('\n')){const[b,n]=l.split('|');for(const x of b.split(','))BM[x]=n}
const bankOf=s=>BM[only(s).slice(0,6)];
const badge=n=>h('span',{class:'bd'},([...n][0]||'?').toUpperCase());
const SITES=['اینستاگرام','تلگرام','واتس‌اپ','ایتا','بله','روبیکا','گوگل / جیمیل','فیسبوک','ایکس (توییتر)','لینکدین','گیت‌هاب','یوتیوب','آپارات','دیجی‌کالا','دیوار','اسنپ','تپسی','Apple ID','مایکروسافت','نتفلیکس','آمازون'];

/* ---------- اعتبارسنجی ---------- */
const shebaOK=s=>/^IR\d{24}$/.test(s)&&BigInt(s.slice(4)+'1827'+s.slice(2,4))%97n===1n;
const vCard=f=>{const e={},d={};
 d.num=only(f.num);if(!d.num)e.num='شماره کارت را وارد کنید.';else if(d.num.length!==16)e.num='شماره کارت باید 16 رقم باشد.';
 const x=only(f.exp),a=+x.slice(0,2),b=+x.slice(2),mo=v=>v>=1&&v<=12;
 if(!x)e.exp='تاریخ انقضا را وارد کنید.';else if(x.length!==4||!(mo(a)||mo(b)))e.exp='تاریخ انقضا را به شکل 04/09 وارد کنید.';else d.exp=x.slice(0,2)+'/'+x.slice(2);
 d.cvv=only(f.cvv);if(!d.cvv)e.cvv='CVV2 را وارد کنید.';else if(!/^\d{3,4}$/.test(d.cvv))e.cvv='CVV2 باید 3 یا 4 رقم باشد.';
 d.pin=only(f.pin);if(!d.pin)e.pin='رمز کارت را وارد کنید.';else if(!/^\d{4}$/.test(d.pin))e.pin='رمز کارت باید 4 رقم باشد.';
 let ib=dg(f.iban).toUpperCase().replace(/[\s-]/g,'');if(/^\d{24}$/.test(ib))ib='IR'+ib;d.iban=ib;if(ib&&!shebaOK(ib))e.iban='شماره شبا معتبر نیست؛ باید IR و 24 رقم باشد.';
 return{e,d}};

/* ---------- اجزای رابط ---------- */
const fld=(l,i)=>{const er=h('div',{class:'er',role:'alert'}),el=h('label',{class:'f'},h('span',{},l),i,er);return{el,set:m=>{er.textContent=m||'';el.classList.toggle('bad',!!m)}}};
const pwi=(ph,x={})=>{const i=h('input',{type:'password',dir:'ltr',autocomplete:'off',autocapitalize:'off',spellcheck:'false',placeholder:ph,...x}),b=h('button',{type:'button',class:'ib','aria-label':'نمایش یا پنهان‌کردن',onclick:()=>{const s=i.type==='password';i.type=s?'text':'password';b.replaceChildren(ic(s?'eyeoff':'eye'))}},ic('eye'));return{i,w:h('div',{class:'pw'},i,b)}};
const modal=(t,oc)=>{const body=h('div',{class:'mb'}),close=()=>{if(ov.isConnected){ov.remove();oc&&oc()}},ov=h('div',{class:'ov',onclick:e=>e.target===ov&&close()},h('div',{class:'sheet',role:'dialog','aria-modal':'true'},h('div',{class:'sh'},h('b',{},t),h('button',{type:'button',class:'ib','aria-label':'بستن',onclick:close},ic('x'))),body));document.body.append(ov);return{body,close}};
const toggle=(on,fn,i2)=>{const kn=h('span',{class:'kn'},i2&&ic(i2[+on])),b=h('button',{type:'button',class:'tg',role:'switch','aria-checked':String(on),onclick:()=>fn(b,kn)},kn);return b};
const cp=(v,l,auth)=>h('button',{type:'button',class:'ib','aria-label':'کپی '+l,onclick:()=>{const run=()=>copy(typeof v==='function'?v():v,l);auth?reauth(run):run()}},ic('copy'));
const acts=(edit,id)=>h('span',{class:'sw'},h('button',{type:'button',class:'ib','aria-label':'ویرایش',onclick:edit},ic('edit')),h('button',{type:'button',class:'ib','aria-label':'حذف',onclick:()=>confirmDel(id)},ic('trash')));
const secret=(get,auth,cl)=>{const v=h('span',{class:'v'},'••••');let t,on=0;
 const hide=()=>{clearTimeout(t);on=0;v.textContent='••••';b.replaceChildren(ic('eye'))},
 showit=()=>{on=1;v.textContent=get();b.replaceChildren(ic('eyeoff'));t=setTimeout(hide,REVEAL)},
 b=h('button',{type:'button',class:'ib','aria-label':'نمایش',onclick:()=>on?hide():auth?reauth(showit):showit()},ic('eye'));
 return h('span',{class:'sw'},v,b,cl&&cp(get,cl,auth))};
const askPw=(title,label,cb,alt)=>{const m=modal(title),i=h('input',{type:'password',dir:'ltr',autocomplete:'off',placeholder:'رمز اصلی'}),F=fld(label,i),btn=h('button',{class:'btn',type:'submit'},'تأیید');
 m.body.append(h('form',{novalidate:true,autocomplete:'off',onsubmit:async e=>{e.preventDefault();if(!i.value)return F.set('رمز اصلی را وارد کنید.');btn.disabled=true;btn.textContent='در حال بررسی…';const raw=await tryRaw(i.value,META);btn.disabled=false;btn.textContent='تأیید';if(raw){i.value='';m.close();cb(raw)}else{F.set('رمز اصلی اشتباه است.');i.select()}}},F.el,btn,alt&&alt(m)));i.focus()};
const reauth=async ok=>{if(busy)return;if(BIO){busy=1;const k=await bioKey();busy=0;if(k)return ok()}
 askPw('تأیید هویت','برای نمایش، رمز اصلی را دوباره وارد کنید.',raw=>{raw.fill(0);ok()},BIO&&(m=>h('button',{class:'btn ghost',type:'button',onclick:async()=>{if(busy)return;busy=1;const k=await bioKey();busy=0;if(k){m.close();ok()}}},'استفاده از اثر انگشت')))};
const confirmDel=id=>{const m=modal('این مورد حذف شود؟');m.body.append(h('p',{class:'mu'},'حذف برای همیشه است و برگشت ندارد.'),h('button',{class:'btn dng',type:'button',onclick:async()=>{await rm(id);m.close();await loadAll();render();toast('حذف شد')}},'حذف'),h('button',{class:'btn ghost',type:'button',onclick:m.close},'انصراف'))};

/* ---------- فرم کارت ---------- */
const cardForm=(c={})=>{const m=modal(c.id?'ویرایش کارت':'کارت جدید');
 const n=h('input',{dir:'ltr',inputmode:'numeric',autocomplete:'off',placeholder:'0000 0000 0000 0000',maxlength:19,value:fmt(c.num||'')}),
 x=h('input',{dir:'ltr',inputmode:'numeric',autocomplete:'off',placeholder:'04/09',maxlength:5,value:c.exp||''}),
 cv=pwi('3 یا 4 رقم',{inputmode:'numeric',maxlength:4,value:c.cvv||''}),pn=pwi('4 رقم',{inputmode:'numeric',maxlength:4,value:c.pin||''}),
 ib=h('input',{dir:'ltr',autocomplete:'off',autocapitalize:'characters',spellcheck:'false',placeholder:'IR000000000000000000000000',maxlength:30,value:c.iban||''}),info=h('div',{class:'bk'});
 const F={num:fld('شماره کارت',n),exp:fld('تاریخ انقضا (سال/ماه)',x),cvv:fld('CVV2',cv.w),pin:fld('رمز چهار رقمی کارت',pn.w),iban:fld('شماره شبا (اختیاری)',ib)};
 const upd=()=>{const b=bankOf(n.value);info.replaceChildren(...(b?[h('span',{class:'tag'},b)]:only(n.value).length>=6?['بانک شناسایی نشد']:[]))};
 n.addEventListener('input',()=>{n.value=fmt(n.value);upd()});
 x.addEventListener('input',()=>{const d=only(x.value).slice(0,4);x.value=d.length>2?d.slice(0,2)+'/'+d.slice(2):d});
 for(const i of[cv.i,pn.i])i.addEventListener('input',()=>{i.value=only(i.value)});
 m.body.append(h('form',{novalidate:true,autocomplete:'off',onsubmit:async e=>{e.preventDefault();const{e:E,d}=vCard({num:n.value,exp:x.value,cvv:cv.i.value,pin:pn.i.value,iban:ib.value});for(const k in F)F[k].set(E[k]);const bad=Object.keys(E)[0];if(bad)return F[bad].el.scrollIntoView({block:'center',behavior:'smooth'});await put('card',d,c.id);m.close();await loadAll();render();toast('ذخیره شد')}},F.num.el,info,F.exp.el,F.cvv.el,F.pin.el,F.iban.el,h('button',{class:'btn',type:'submit'},'ذخیره')));
 upd();n.focus()};

/* ---------- فرم حساب کاربری ---------- */
const acctForm=(a={})=>{const m=modal(a.id?'ویرایش حساب کاربری':'حساب کاربری جدید');
 const s=h('input',{list:'sites',autocomplete:'off',placeholder:'مثلاً اینستاگرام',value:a.site||''}),u=h('input',{dir:'ltr',autocomplete:'off',autocapitalize:'off',spellcheck:'false',placeholder:'username',value:a.user||''}),p=pwi('رمز حساب',{value:a.pw||''});
 const F={site:fld('سایت یا شبکهٔ اجتماعی',s),user:fld('نام کاربری',u),pw:fld('رمز',p.w)};
 m.body.append(h('form',{novalidate:true,autocomplete:'off',onsubmit:async e=>{e.preventDefault();const d={site:s.value.trim(),user:u.value.trim(),pw:p.i.value},E={};if(!d.site)E.site='نام سایت یا شبکهٔ اجتماعی را وارد کنید.';if(!d.user)E.user='نام کاربری را وارد کنید.';if(!d.pw)E.pw='رمز را وارد کنید.';for(const k in F)F[k].set(E[k]);const bad=Object.keys(E)[0];if(bad)return F[bad].el.scrollIntoView({block:'center',behavior:'smooth'});await put('acct',d,a.id);m.close();await loadAll();render();toast('ذخیره شد')}},F.site.el,F.user.el,F.pw.el,h('datalist',{id:'sites'},SITES.map(v=>h('option',{value:v}))),h('button',{class:'btn',type:'submit'},'ذخیره')));
 s.focus()};

/* ---------- نمایش ---------- */
const chip=(l,x)=>h('span',{class:'chip'},l,x);
const cardTile=c=>{const b=bankOf(c.num);return h('article',{class:'bc'},
 h('div',{class:'r1'},h('b',{},b||'بانک نامشخص'),h('span',{class:'s'},'انقضا ',h('span',{class:'exp'},c.exp)),acts(()=>cardForm(c),c.id)),
 h('div',{class:'r2'},h('span',{class:'v cn'},fmt(c.num)),cp(c.num,'شماره کارت')),
 h('div',{class:'r3'},chip('CVV2',secret(()=>c.cvv,true)),chip('رمز',secret(()=>c.pin,true)),c.iban&&chip('شبا',cp(c.iban,'شماره شبا'))))};
const acctTile=a=>h('article',{class:'bc'},
 h('div',{class:'r1'},badge(a.site),h('b',{},a.site),acts(()=>acctForm(a),a.id)),
 h('div',{class:'r2'},h('span',{class:'v'},a.user),cp(a.user,'نام کاربری')),
 h('div',{class:'r2'},h('span',{class:'s'},'رمز'),secret(()=>a.pw,true,'رمز')));
const add=()=>tab==='card'?cardForm():acctForm();
const empty=()=>h('div',{class:'empty'},h('span',{class:'cir'},ic(tab==='card'?'card':'key')),h('p',{class:'mu'},tab==='card'?'هنوز کارتی ثبت نشده است.':'هنوز حساب کاربری ثبت نشده است.'),h('button',{class:'btn',type:'button',onclick:add},tab==='card'?'افزودن کارت':'افزودن حساب کاربری'));
const nav=()=>h('nav',{class:'nav'},...[['card','card','کارت‌ها'],['acct','key','حساب‌های کاربری'],['set','sliders','تنظیمات']].map(([k,i,l])=>h('button',{type:'button',class:tab===k?'on':'',onclick:()=>{tab=k;render(true)}},ic(i),l)));
const T={card:['کارت‌های بانکی',n=>n+' کارت'],acct:['حساب‌های کاربری',n=>n+' حساب'],set:['تنظیمات',()=>'شخصی‌سازی و امنیت']};
const render=anim=>{const list=items.filter(x=>x.t===tab),[ti,sub]=T[tab];
 show(h('header',{class:'top'},h('img',{src:'icons/logo.svg',alt:'',width:38,height:38}),h('div',{class:'tt'},h('b',{},ti),h('span',{},sub(list.length))),tab!=='set'&&h('button',{type:'button',class:'btn sm','aria-label':'افزودن',onclick:add},ic('plus'),'افزودن'),h('button',{type:'button',class:'rb','aria-label':'قفل',onclick:lock},ic('lock'))),
  h('main',{class:anim===true?'in':''},tab==='set'?settings():list.length?list.map(tab==='card'?cardTile:acctTile):empty()),nav())};

/* ---------- تنظیمات، بکاپ و بازیابی ---------- */
const pick=()=>h('label',{class:'btn ghost'},'بازیابی از فایل بکاپ',h('input',{type:'file',accept:'.json,application/json',class:'hid',onchange:e=>importFile(e.target.files[0])}));
const exportBackup=async()=>{const[meta,its]=await Promise.all([idb('meta','readonly',t=>t.objectStore('meta').get('vault')),idb('items','readonly',t=>t.objectStore('items').getAll())]);
 const d=new Date().toISOString().slice(0,10),a=h('a',{href:URL.createObjectURL(new Blob([JSON.stringify({app:'ramzyar',v:1,at:new Date().toISOString(),meta,items:its},null,1)],{type:'application/json'})),download:'ramz-yar-backup-'+d+'.json'});
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);LS.set('lastBackup',d);toast('فایل بکاپ ساخته شد');if(K)render()};
const importFile=async f=>{if(!f)return;let d;try{d=JSON.parse(await f.text())}catch{}
 const ok=d&&d.app==='ramzyar'&&d.v===1&&d.meta&&typeof d.meta.salt==='string'&&d.meta.chk&&Number.isInteger(d.meta.iter)&&d.meta.iter>=100000&&d.meta.iter<=10000000&&Array.isArray(d.items)&&d.items.every(x=>x&&typeof x.id==='string'&&typeof x.iv==='string'&&typeof x.ct==='string'&&(x.t==='card'||x.t==='acct'));
 if(!ok)return toast('فایل بکاپ معتبر نیست.');
 const m=modal('بازیابی از بکاپ');m.body.append(h('p',{class:'mu'},'اطلاعات فعلی این دستگاه (اگر باشد) با اطلاعات بکاپ جایگزین می‌شود. ورود با اثر انگشت هم غیرفعال می‌شود و بعد از بازیابی باید با رمز اصلیِ همان بکاپ وارد شوید.'),
  h('button',{class:'btn dng',type:'button',onclick:async()=>{await idb(['meta','items'],'readwrite',t=>{const s=t.objectStore('items');s.clear();d.items.forEach(x=>s.put(x));t.objectStore('meta').put(d.meta,'vault');t.objectStore('meta').delete('bio')});BIO=null;m.close();lock();toast('بازیابی شد؛ با رمز اصلی بکاپ وارد شوید.')}},'جایگزین کن'),h('button',{class:'btn ghost',type:'button',onclick:m.close},'انصراف'))};
const disableBio=async()=>{await idb('meta','readwrite',t=>t.objectStore('meta').delete('bio'));BIO=null;toast('ورود با اثر انگشت غیرفعال شد.');render()};
const startBio=()=>askPw('فعال‌سازی ورود با اثر انگشت','برای ادامه، رمز اصلی را وارد کنید.',raw=>{const m=modal('ورود با اثر انگشت',()=>raw.fill(0));bioWizard(raw,m.body,()=>{m.close();render()})});
const isDark=()=>{const t=document.documentElement.getAttribute('data-theme');return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
const applyTheme=()=>{const t=LS.get('theme'),r=document.documentElement;t==='light'||t==='dark'?r.setAttribute('data-theme',t):r.removeAttribute('data-theme');const c=isDark()?'#080D18':'#F3F6FB';document.querySelectorAll('meta[name=theme-color]').forEach(m=>m.setAttribute('content',c))};
const settings=()=>{
 const last=LS.get('lastBackup'),grp=(t,...c)=>h('section',{class:'grp'},h('h2',{},t),h('div',{class:'list'},...c)),
 rt=(t,d)=>h('span',{class:'rt'},h('b',{},t),h('span',{},d)),row=(i,r,end)=>h('div',{class:'row'},h('span',{class:'ri'},ic(i)),r,end),
 th=toggle(isDark(),(b,kn)=>{const v=!isDark();LS.set('theme',v?'dark':'light');applyTheme();b.setAttribute('aria-checked',String(v));kn.replaceChildren(ic(v?'moon':'sun'))},['sun','moon']),
 bd=h('span',{},'…'),bt=toggle(!!BIO,()=>BIO?disableBio():startBio()),st=h('span',{},'…');
 bioOK().then(ok=>{if(BIO)bd.textContent=BIO.m==='gate'?'فعال (حالت ساده)؛ کلید روی همین گوشی نگه‌داری می‌شود و امنیت آن از رمز اصلی کمتر است.':'فعال؛ کلید رمزنگاری به قفل امن گوشی متصل است.';else if(ok)bd.textContent='با اثر انگشت یا قفل گوشی وارد شوید و برای دیدن رمزها نیازی به تایپ رمز اصلی نباشد.';else{bd.textContent='این دستگاه یا مرورگر از ورود با اثر انگشت پشتیبانی نمی‌کند.';bt.disabled=true}});
 Promise.resolve(navigator.storage?.persisted?.()).then(p=>{st.textContent=p?'ذخیره‌سازی پایدار فعال است.':'ذخیره‌سازی پایدار هنوز فعال نیست.'}).catch(()=>{});
 return h('div',{class:'set'},
  grp('ظاهر',row('contrast',rt('حالت شب','تغییر بین تم روز و شب'),th)),
  grp('امنیت',row('fingerprint',h('span',{class:'rt'},h('b',{},'ورود با اثر انگشت'),bd),bt)),
  grp('پشتیبان‌گیری',h('button',{type:'button',class:'row',onclick:exportBackup},h('span',{class:'ri'},ic('download')),rt('دریافت فایل بکاپ','رمزنگاری‌شده؛ '+(last?'آخرین بکاپ: '+last:'هنوز بکاپ نگرفته‌اید.'))),
   h('label',{class:'row'},h('span',{class:'ri'},ic('upload')),rt('بازیابی از فایل بکاپ','فایل JSON بکاپ را انتخاب کنید'),h('input',{type:'file',accept:'.json,application/json',class:'hid',onchange:e=>importFile(e.target.files[0])}))),
  grp('ماندگاری اطلاعات',row('db',h('span',{class:'rt'},h('b',{},'ذخیره‌سازی پایدار'),st),h('button',{type:'button',class:'btn sm ghost',onclick:async()=>{const p=await navigator.storage?.persist?.();toast(p?'ذخیره‌سازی پایدار فعال شد.':'مرورگر اجازه نداد؛ برنامه را روی صفحهٔ اصلی نصب کنید.');render()}},'درخواست')),h('p',{class:'note'},'برای جلوگیری از پاک‌شدن اطلاعات، برنامه را نصب کنید، گزینهٔ پاک‌کردن اطلاعات سایت را نزنید و مرتب بکاپ بگیرید.')),
  grp('نکات امنیتی',h('ul',{},...['ورود دومرحله‌ای (2FA) حساب GitHub را فعال نگه دارید؛ دسترسی به مخزن یعنی امکان تزریق کد مخرب.','رمز اصلی بازیابی‌شدنی نیست؛ آن را جایی امن یادداشت کنید.','برنامه بعد از 2 دقیقه بی‌فعالیتی یا 1 دقیقه خروج از برنامه خودکار قفل می‌شود.'].map(t=>h('li',{},t)))),
  h('p',{class:'mu c'},'رمز یار، نسخهٔ '+VER))};

/* ---------- ورود، ساخت گاوصندوق و قفل ---------- */
const logo=()=>h('img',{class:'mark',src:'icons/logo.svg',alt:'',width:92,height:92});
const start=async()=>{await loadAll();Promise.resolve(navigator.storage?.persist?.()).catch(()=>{});bump();render(true)};
const setupUI=()=>{const a=pwi('حداقل 8 نویسه'),b=pwi('رمز اصلی را تکرار کنید'),F1=fld('رمز اصلی',a.w),F2=fld('تکرار رمز اصلی',b.w),btn=h('button',{class:'btn',type:'submit'},'ساخت گاوصندوق');
 show(h('form',{class:'gate',novalidate:true,autocomplete:'off',onsubmit:async e=>{e.preventDefault();const p=a.i.value,sh=p.length<8,df=p!==b.i.value;F1.set(sh?'رمز اصلی باید حداقل 8 نویسه باشد؛ یک عبارت طولانی امن‌تر است.':'');F2.set(df?'تکرار رمز با رمز اصلی یکی نیست.':'');if(sh||df)return;btn.disabled=true;btn.textContent='در حال ساخت کلید امن…';
  try{const raw=await mk(p);if(await bioOK())bioWizard(raw,root,()=>start());else{raw.fill(0);await start()}}catch{btn.disabled=false;btn.textContent='ساخت گاوصندوق';toast('ساخت گاوصندوق ناموفق بود.')}}},
  logo(),h('h1',{},'رمز یار'),h('p',{class:'mu'},'رمزها و کارت‌های بانکی شما فقط روی همین دستگاه و رمزنگاری‌شده ذخیره می‌شوند. رمز اصلی قابل بازیابی نیست؛ آن را فراموش نکنید.'),F1.el,F2.el,btn,pick()));a.i.focus()};
const unlockUI=()=>{const a=pwi('رمز اصلی'),F=fld('رمز اصلی',a.w),btn=h('button',{class:'btn',type:'submit'},'ورود'),
 go=async()=>{if(busy)return;busy=1;const k=await bioKey();busy=0;if(k){K=k;await start()}},
 fp=BIO&&h('button',{type:'button',class:'fp','aria-label':'ورود با اثر انگشت',onclick:go},ic('fingerprint'));
 show(h('form',{class:'gate',novalidate:true,autocomplete:'off',onsubmit:async e=>{e.preventDefault();if(!a.i.value)return F.set('رمز اصلی را وارد کنید.');btn.disabled=true;btn.textContent='در حال بررسی…';const raw=await tryRaw(a.i.value,META);if(raw){K=await toKey(raw);raw.fill(0);a.i.value='';await start()}else{F.set('رمز اصلی اشتباه است.');btn.disabled=false;btn.textContent='ورود';a.i.select()}}},logo(),h('h1',{},'رمز یار'),h('p',{class:'mu'},BIO?'با اثر انگشت یا رمز اصلی وارد شوید.':'برای ورود، رمز اصلی را وارد کنید.'),fp,F.el,btn));
 if(BIO)setTimeout(go,350);else a.i.focus()};
const gate=async()=>{let m,b;try{[m,b]=await Promise.all([idb('meta','readonly',t=>t.objectStore('meta').get('vault')),idb('meta','readonly',t=>t.objectStore('meta').get('bio'))])}catch{return show(h('div',{class:'gate'},h('h2',{},'ذخیره‌سازی مرورگر در دسترس نیست'),h('p',{class:'mu'},'احتمالاً در حالت ناشناس هستید؛ برنامه را در پنجرهٔ عادی مرورگر باز کنید.')))}
 META=m||null;BIO=b||null;m?unlockUI():setupUI()};
const lock=()=>{K=null;META=null;items=[];clearTimeout(idle);document.querySelectorAll('.ov').forEach(o=>o.remove());gate()};
const bump=()=>{clearTimeout(idle);if(K)idle=setTimeout(lock,AUTOLOCK)};
['pointerdown','keydown','scroll','touchstart'].forEach(e=>addEventListener(e,bump,{passive:true,capture:true}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else if(K&&Date.now()-hiddenAt>HIDELOCK)lock()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')[...document.querySelectorAll('.ov')].pop()?.click()});

applyTheme();matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',applyTheme);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
gate();
})();
