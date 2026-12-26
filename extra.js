'use strict';
Object.assign(LISTS.session,{sup:['إشراف','Supervision'],obs:['ملاحظة','Observation'],meet:['اجتماع','Meeting'],train:['تدريب','Training'],admin:['إداري','Admin']});
document.head.insertAdjacentHTML('beforeend','<style>@media print{.top,nav,.btn,.seg,.f,#kNow,#toast{display:none!important}main{padding:0}.card{break-inside:avoid}}</style>');
const payL=()=>S.pay||(S.pay=[]);

/* دوام المركز الثابت لا يتعارض مع جلسات المركز نفسها */
const _clash=clash;
clash=function(a,b){return(a.mzC&&b.kind==='centre')||(b.mzC&&a.kind==='centre')?'':_clash(a,b)};

/* ملاحظات الدفع */
const _sess=V.sess;
V.sess=()=>{const l=payL().filter(p=>!p.paid);
 return`<div class="card stack" style="margin-bottom:14px"><div class="row sp"><h3>${t('ملاحظات الدفع','Payment notes')}</h3><b>${money(l.reduce((n,p)=>n+(Number(p.amount)||0),0))}</b></div>
 ${l.map(p=>`<div class="row sp"><div class="grow"><b dir="auto">${esc(p.name)}</b> · ${money(p.amount)}${p.note?`<p class="mute" dir="auto">${esc(p.note)}</p>`:''}</div><button class="btn p"${A('ppaid',p.id)}>${t('تم الدفع','Paid')}</button><button class="btn d"${A('pdel',p.id)}>${t('حذف','Delete')}</button></div>`).join('')||`<p class="mute">${t('لا يوجد مبالغ متأخرة','Nothing outstanding')}</p>`}
 <div class="g2"><input id="pn" placeholder="${t('الاسم','Name')}" aria-label="${t('الاسم','Name')}"><input id="pa" type="number" min="0" placeholder="${t('المبلغ','Amount')}" aria-label="${t('المبلغ','Amount')}"><input id="pt" class="wide" placeholder="${t('ملاحظة (اختياري)','Note (optional)')}" aria-label="${t('ملاحظة','Note')}"></div>
 <div><button class="btn"${A('padd')}>+ ${t('إضافة','Add')}</button></div></div>`+_sess()};
ACT.padd=async()=>{const name=$('#pn').value.trim(),amount=Number($('#pa').value);
 if(!name||!(amount>0))return toast(t('اكتب الاسم والمبلغ','Enter a name and an amount'));
 payL().push({id:uid(),name,amount,note:$('#pt').value.trim(),paid:false});await save();render()};
ACT.ppaid=async id=>{const p=payL().find(x=>x.id===id);p.paid=true;p.paidDate=today();await save();render()};
ACT.pdel=async id=>{if(!confirm(t('حذف الملاحظة؟','Delete this note?')))return;S.pay=payL().filter(x=>x.id!==id);await save();render()};

/* مواعيد كلمة */
const _cAppts=cAppts;
cAppts=function(){return`<div class="row"><button class="btn"${A('kcopy')}>${t('نسخ آخر يوم مسجل','Copy last recorded day')}</button><button class="btn"${A('kdone')}>${t('تعليم اليوم كله تم','Mark whole day done')}</button></div>`+_cAppts()};
ACT.kcopy=async()=>{const live=S.cappts.filter(e=>e.status!=='cancelled'),d=live.map(e=>e.date).filter(x=>x<U.cdate).sort().pop();
 if(!d)return toast(t('لا يوجد يوم سابق','No earlier day'));
 const have=new Set(live.filter(e=>e.date===U.cdate).map(e=>e.start+e.kidId)),n=live.filter(e=>e.date===d&&!have.has(e.start+e.kidId));
 if(!n.length)return toast(t('لا يوجد جديد للنسخ','Nothing new to copy'));
 if(!confirm(t('نسخ ','Copy ')+n.length+t(' موعد من ',' appointments from ')+fdw(d)+t('؟','?')))return;
 n.forEach(e=>S.cappts.push({...e,id:uid(),date:U.cdate,status:'planned',notes:''}));await save();render()};
ACT.kdone=async()=>{S.cappts.forEach(e=>{if(e.date===U.cdate&&e.status==='planned')e.status='done'});await save();render()};

/* كشف كلمة */
const hrsT=m=>Math.floor(m/60)+t(' س ',' h ')+(m%60)+t(' د',' min'),durS=l=>l.reduce((n,e)=>n+Number(e.dur||0),0);
const byType=l=>[...new Set(l.map(e=>e.type))].map(k=>{const x=l.filter(e=>e.type===k);return(term('session',k)||'—')+': '+x.length+' · '+hrsT(durS(x))});
const _cStmt=cStmt;
cStmt=function(){const l=stList();return(l.length?`<div class="card"><b>${t('إجمالي الوقت','Total time')}: ${hrsT(durS(l))}</b><p class="mute">${byType(l).map(esc).join('<br>')}</p><div class="row"><button class="btn c"${A('kshare')}>${t('مشاركة الكشف','Share statement')}</button><button class="btn"${A('kprint')}>${t('طباعة / PDF','Print / PDF')}</button></div></div>`:'')+_cStmt()};
ACT.kprint=()=>window.print();
ACT.kshare=async()=>{const l=stList(),o=[t('مركز كلمة: كشف شهر ','Kelma Centre: statement for ')+U.month];
 [...new Set(l.map(e=>e.date))].forEach(d=>{const x=l.filter(e=>e.date===d);o.push('',fdw(d)+' ('+x.length+' · '+hrsT(durS(x))+')',...x.map(e=>'• '+ft(e.start)+' · '+nm(get('kids',e.kidId))+' · '+term('session',e.type)))});
 o.push('',t('الجلسات: ','Sessions: ')+l.length,t('إجمالي الوقت: ','Total time: ')+hrsT(durS(l)),...byType(l));
 const text=o.join('\n');
 try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast(t('تم النسخ','Copied'))}}
 catch(e){if(e.name!=='AbortError')toast(t('تعذرت المشاركة','Could not share'))}};

/* تذكير واتساب */
const _evSheet=evSheet;
evSheet=function(id,d){_evSheet(id,d);const e=get('events',id),c=e&&get('cases',e.caseId),w=c&&(c.whatsapp||c.phone);
 if(!w||e.kind!=='appt'||e.status!=='planned')return;
 const m=t('أهلًا بحضرتك، تذكير بموعد ','Hello, a reminder of the appointment for ')+nm(c)+t(' يوم ',' on ')+fdw(e.date)+t(' الساعة ',' at ')+ft(e.start);
 $('#dlg .foot').insertAdjacentHTML('afterbegin',`<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${wa(w)}?text=${encodeURIComponent(m)}">${t('تذكير واتساب','WhatsApp reminder')}</a>`)};

/* نقل بيانات المنظم القديم */
const _more=V.more;
V.more=()=>_more()+`<div class="card stack" style="margin-top:12px"><h3>${t('نقل بيانات المنظم القديم','Import from the old organizer')}</h3><p class="mute">${t('اختر ملف mnzm-backup.json. لا يمسح بياناتك الحالية.','Choose mnzm-backup.json. Your current data is kept.')}</p><div><button class="btn p"${A('mz')}>${t('اختر الملف','Choose file')}</button></div></div>`;
ACT.mz=()=>pick('.json,.html,application/json,text/html',mzImport);
const mzType=n=>{n=norm(n);return/supervision|اشراف/.test(n)?'sup':/observation|ملاحظه/.test(n)?'obs':/ميتنج|meeting|interview|انترفيو|اجتماع/.test(n)?'meet':/تدريب|training/.test(n)?'train':/تقيم|تقييم|assessment/.test(n)?'assess':'skills'};
const mzCase=n=>{const x=norm(n).trim();return mzType(n)==='skills'&&!/^(جلسه|جاسه|جروب|\(|iq)| مع |بدايه|تذكير|محاضره|جروب/.test(x)};
async function mzImport(file){let d;
 try{let x=await file.text();const k='window.__MNZM_SEED__=',i=x.indexOf(k);if(i>=0){x=x.slice(i+k.length);x=x.slice(0,x.indexOf(';</'+'script>'))}
  d=JSON.parse(x);if(!Array.isArray(d.appointments)||!Array.isArray(d.cases))throw 0}
 catch{return toast(t('هذا ليس ملف المنظم القديم','This is not an old organizer file'))}
 if(!confirm(t('سيُنقل حتى ','Up to ')+d.appointments.length+t(' موعد مع باقي البيانات. متابعة؟',' appointments and the other data will be imported. Continue?')))return;
 const snap=structuredClone(S);let added=0;
 try{
  const same=(a,b)=>norm(a).trim()===norm(b).trim();
  const named=(c,n,x={})=>{let o=S[c].find(o=>same(o.nameAr,n)||same(o.nameEn,n));if(!o){o={id:uid(),...mkName(n),...x};S[c].push(o)}return o};
  const st=s=>s==='done'?'done':s==='scheduled'?'planned':'cancelled';
  const nt=e=>[e.notes,e.startMin==null?'الوقت غير محدد':'',e.status==='postponed'?'مؤجل':e.status==='missed'?'غياب':''].filter(Boolean).join('\n');
  const at=m=>m==null?S.settings.workStart:hhmm(m);
  const TY={'Session':'skills','Skills Session':'skills','Speech Session':'speech','OPT Session':'opt',Assessment:'assess',Observation:'obs',Meeting:'meet',Training:'train',Supervision:'sup','Parent Meeting':'parent',Admin:'admin'};
  /* الفريق */
  const sp={};
  (d.teamMembers||[]).forEach(m=>{const f=norm(m.name).trim().split(/\s+/)[0];
   let s=S.specs.find(s=>[s.nameAr,s.nameEn].some(v=>norm(v).trim().split(/\s+/)[0]===f));
   if(!s){s={id:uid(),...mkName(m.name),spec:'skills'};S.specs.push(s)}
   s.phone=s.phone||m.phone||'';s.notes=s.notes||m.notes||'';sp[m.id]=s.id});
  (d.teamChildren||[]).forEach(k=>{const o=named('kids',k.childName,{notes:k.notes||''});o.specId=o.specId||sp[k.memberId]||''});
  (d.teamTasks||[]).forEach(k=>{const id='mzt'+k.id;if(!get('ctasks',id))S.ctasks.push({id,specId:sp[k.memberId]||'',title:k.title,due:k.dueDate||'',done:k.status==='done',notes:k.notes||''})});
  /* الحالات */
  const cs={};
  d.cases.filter(c=>c.scope!=='kelma'&&mzCase(c.name)).forEach(c=>{cs[c.id]=named('cases',c.name,{notes:c.notes||'',price:c.defaultPrice??'',travel:c.travelMin??'',km:c.distanceKm??'',address:c.address||'',mapUrl:c.locationUrl||'',phone:c.parentPhone||'',assess:c.assessmentDate||'',nextAssess:c.nextAssessmentDate||''}).id});
  /* سجل كلمة */
  const kKey=e=>[e.date,e.start,e.kidId].join('|'),kHave=new Set(S.cappts.map(kKey)),logged=new Set();
  const addK=(id,e,type,dur)=>{if(get('cappts',id))return;const o={id,kidId:named('kids',e.title,{specId:''}).id,type,date:e.date,start:at(e.startMin),dur,specId:sp[e.memberId]||'',price:e.price??'',status:st(e.status),notes:nt(e)};if(kHave.has(kKey(o)))return;S.cappts.push(o);added++};
  (d.kelmaEntries||[]).forEach(e=>{logged.add([e.date,e.startMin,norm(e.title).trim()].join('|'));addK('mzk'+e.id,e,TY[e.entryType]||e.entryType,Math.max(5,e.endMin-e.startMin))});
  /* المواعيد */
  const eKey=e=>[e.date,e.start,e.caseId||norm(e.title).trim()].join('|'),eHave=new Set(S.events.map(eKey));
  d.appointments.forEach(a=>{
   if(a.scope==='kelma'){if(!logged.has([a.date,a.startMin,norm(a.title).trim()].join('|')))addK('mza'+a.id,a,mzType(a.title),a.durationMin);return}
   const id='mza'+a.id;if(get('events',id))return;
   const task=a.kind==='task',caseId=task?'':cs[a.caseId]||'';
   const o={id,kind:task?'task':'appt',caseId,title:caseId?'':a.title,date:a.date,start:at(a.startMin),dur:a.durationMin||45,status:st(a.status),remind:S.settings.remind,notes:nt(a)};
   if(!task)Object.assign(o,{type:mzType(a.title),place:a.location||'',travel:a.travelMin??S.settings.travel,km:a.distanceKm??'',price:a.price??'',paid:a.paidStatus==='paid',paidDate:a.paymentDate||''});
   if(eHave.has(eKey(o)))return;S.events.push(o);added++});
  /* الثابت */
  (d.fixedBlocks||[]).filter(b=>b.active!==0).forEach(b=>{const id='mzf'+b.id,start=hhmm(b.startMin);
   if(get('events',id)||S.events.some(e=>e.kind==='fixed'&&e.start===start&&same(e.title,b.title)))return;
   S.events.push({id,kind:'fixed',title:b.title,date:today(),start,dur:b.endMin-b.startMin,repeat:'weekly',days:JSON.parse(b.days).map(String),until:'',notes:b.notes||'',mzC:b.scope==='kelma'})});
  /* التقارير */
  for(const r of d.documents||[]){const k=r.scope==='kelma',c=k?'creps':'reports',id='mzd'+r.id;if(get(c,id))continue;
   const o={id,type:r.kind==='program'?'prog':'final',title:r.title||'',date:r.documentDate,due:'',sent:!!r.sent,sentDate:r.sentDate||'',to:r.sentTo||'',notes:r.notes||'',files:[]};
   if(k){o.kidId=named('kids',r.childName,{specId:sp[r.responsibleMemberId]||''}).id;o.specId=sp[r.responsibleMemberId]||''}else o.caseId=named('cases',r.childName).id;
   if(r.fileDataUrl){const f=uid();await dbPut('files',f,unb64(r.fileDataUrl));o.files.push({id:f,name:r.fileName||'file'})}
   S[c].push(o)}
  /* ملاحظات الدفع */
  (d.paymentNotes||[]).filter(p=>!p.paid&&!p.appointmentId).forEach(p=>{const id='mzp'+p.id;if(!payL().some(x=>x.id===id))payL().push({id,name:p.name,amount:p.amount,note:p.note||'',paid:false})});
  if(!await save())throw Error('save');
  render();toast(t('تم نقل المواعيد: ','Appointments imported: ')+added);
 }catch(e){S=snap;render();toast(t('لم يتم النقل، بياناتك كما هي: ','Import failed, your data is unchanged: ')+e.message)}}

if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
