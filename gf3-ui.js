(()=>{'use strict';
const P=window.GFProduction,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const strains=[['Blue Oyster','#2458bd','#eef4ff'],["Lion's Mane",'#59616d','#f1f3f6'],['Shiitake','#7139b8','#f5efff'],['Maitake','#28733b','#eaf5eb'],['Pink Oyster','#c12578','#fcebf5'],['Chestnut','#ae3c20','#fff0e7'],['Golden Teacher','#e9b521','#fff7d6'],['Pioppino','#007f86','#e4f5f5'],['Reishi','#b51d38','#fcebf0'],['Unknown','#475569','#e2e8f0']];
const strainMeta=Object.fromEntries(strains.map(([name,color,bg])=>[name,{color,bg}]));
const strainStyle=name=>{const m=strainMeta[name]||{color:'#64748b',bg:'#f1f5f9'};return `--strain-color:${m.color};--strain-bg:${m.bg}`};
const releaseVersion=new URL(document.currentScript.src).searchParams.get('v');
const href=(page,params={})=>{const u=new URL('index.html',location.href),current=new URLSearchParams(location.search);u.searchParams.set('page',page);if(releaseVersion)u.searchParams.set('v',releaseVersion);const chosen=page==='home'?'':(params.strain||current.get('filter')||(current.get('page')==='strain'?current.get('strain'):''));if(chosen)u.searchParams.set('filter',chosen);else u.searchParams.delete('filter');if(page==='home')u.searchParams.delete('strain');Object.entries(params).forEach(([k,v])=>u.searchParams.set(k,v));return u.pathname.split('/').pop()+u.search};
function header(data){
 const current=new URLSearchParams(location.search),page=current.get('page')||'home';
 const selected=page==='strain'?(current.get('strain')||''):(current.get('filter')||''),activeStrain=selected,activeMeta=strainMeta[activeStrain];
 if(activeMeta){document.documentElement.style.setProperty('--active-strain-color',activeMeta.color);document.documentElement.style.setProperty('--active-strain-bg',activeMeta.bg);document.documentElement.dataset.activeStrain=activeStrain}
 else{document.documentElement.style.removeProperty('--active-strain-color');document.documentElement.style.removeProperty('--active-strain-bg');delete document.documentElement.dataset.activeStrain}
 const scopedContainers=selected?data.containers.filter(x=>x.strain===selected):data.containers,scopedParents=selected?data.parents.filter(x=>x.strain===selected):data.parents,scopedHarvests=selected?data.harvests.filter(x=>x.strain===selected):data.harvests;const rows=data.containers.filter(P.active),c=P.counts(rows),yieldLbs=data.harvests.reduce((n,h)=>n+Number(h.weight_lbs||0),0);
 const filterHref=name=>{const q=new URLSearchParams();const destination=['home','jars','bags','fruiting','batches','yield'].includes(page)?page:'home';q.set('page',destination);if(name)q.set('filter',name);if(releaseVersion)q.set('v',releaseVersion);return 'index.html?'+q.toString()};
 const host=document.querySelector('#gf-header');if(!host)return;
 const kpis=[['BATCHES','📦',c.batches,'batches'],['JARS','🫙',c.jars,'jars'],['BAGS','🟫',c.bags,'bags'],['FRUITING','🍄',c.fruiting,'fruiting'],['CULTURES','🧫',(data.cultures||[]).length,'cultures']];
 host.innerHTML=`<header class="site-header">
 <div class="brand-row"><div class="brand"><a class="brand-home-link" href="${href('home')}" aria-label="Garnish Farms home"><h1>Garnish Farms – Mushrooms</h1></a><div class="sync"><i class="dot"></i><span>Cloud Synced · ${data.parents.length} batches</span></div></div>
 <div class="head-actions"><a class="btn header-new-batch" href="${href('new-batch')}">+ New Batch</a><a class="btn outline" href="${href('settings')}">Settings</a></div></div>
 <div class="gf-header-climate" aria-live="polite"><span class="gf-header-climate-readings">AeroStream · Loading sensors…</span><span class="gf-header-climate-updated"></span><a href="sensor-details.html">Sensor Details</a></div><div class="kpis">${kpis.map(([n,icon,v,p])=>`<a class="kpi ${page===p?'active':''}" href="${href(p)}" aria-current="${page===p?'page':'false'}"><span class="kpi-label"><span class="kpi-symbol" aria-hidden="true">${icon}</span></span><span class="kpi-equals" aria-hidden="true">=</span><strong><b>${v}</b></strong></a>`).join('')}</div>
 <div class="header-filter-row"><a class="yield-pill header-yield" href="${href('yield')}" aria-label="Total Farm Yield ${yieldLbs.toFixed(1)} pounds"><span>Yield</span><strong>${yieldLbs.toFixed(1)} lbs</strong></a>
 <nav class="strain-nav" aria-label="Filter by strain"><a class="strain-filter-all ${selected?'':'active'}" href="${filterHref('')}">All strains</a>
 ${strains.map(([s,c,b])=>`<a class="${selected===s?'active':''}" style="--strain-color:${c};--strain-bg:${b}" href="${filterHref(s)}" aria-current="${selected===s?'true':'false'}">${esc(s)}</a>`).join('')}<a class="${page==='experiments'?'active':''}" style="--strain-color:#7e22ce;--strain-bg:#f3e8ff" data-gf-experiments="true" href="${href('experiments',{filter:''})}" aria-current="${page==='experiments'?'page':'false'}">⚗ Experimental</a></nav></div></header>`;
 if(!window.gfHeaderSizeObserver&&typeof ResizeObserver!=='undefined'){window.gfHeaderSizeObserver=new ResizeObserver(()=>document.documentElement.style.setProperty('--gf-header-height',host.offsetHeight+'px'));window.gfHeaderSizeObserver.observe(host)}document.documentElement.style.setProperty('--gf-header-height',host.offsetHeight+'px');
}
function title(t,sub=''){if(t==='Upcoming Tasks')sub='Scheduled care actions for individual containers';return `<div class="page-title"><h2>${t}</h2>${sub?`<p class="muted">${sub}</p>`:''}</div>`}
function expectedHarvest(x,l){
 const stages=P.stages,current=P.stage(x),index=stages.indexOf(current);
 if(index<0||!P.active(x))return null;
 const started=P.stageStart(x,current)||P.start(x)||P.today(),elapsed=Math.max(0,P.diff(started)||0);
 const remaining=Math.max(0,Number(l.targets[current]||0)-elapsed)+stages.slice(index+1).reduce((n,s)=>n+Number(l.targets[s]||0),0);
 return P.add(P.today(),remaining);
}
function timeline(x){
 const l=P.lifecycle(x),meta=strainMeta[x.strain]||{color:'#64748b',bg:'#f1f5f9'};
 const first=P.stageStart(x,'Grain Spawn')||P.iso(x.date)||P.iso(x.created_at)||P.today(),elapsed=Math.max(0,P.diff(first)||0),t=l.targets,stages=P.stages;
 const total=Math.max(elapsed+1,l.totalTarget,1),pct=n=>Math.max(0,Math.min(100,n/total*100)),stageColors=['#16a34a','#d97706','#3b82f6'];
 const targetShake=P.add(first,P.shakeInterval(x)),actualShake=P.shakeDate(x),actualShakeDay=actualShake?Math.max(0,P.diff(first,actualShake)):null;
 let targetCursor=0;
 const targetSegments=stages.map((s,i)=>{const begin=targetCursor,end=begin+t[s];targetCursor=end;return `<i class="shared-timeline-segment target-segment" style="--left:${pct(begin)}%;--width:${Math.max(.35,pct(end)-pct(begin))}%;--stage-color:${stageColors[i]}"></i>`}).join('');
 const actualSegments=stages.map((s,i)=>{const from=P.stageStart(x,s);if(!from)return '';const begin=Math.max(0,P.diff(first,from)||0),next=stages.slice(i+1).map(n=>P.stageStart(x,n)).find(Boolean),finish=next?Math.max(begin,P.diff(first,next)||begin):(P.active(x)||P.stage(x)==='Harvested'?elapsed:begin);if(finish<=begin)return '';return `<i class="shared-timeline-segment actual-segment" style="--left:${pct(begin)}%;--width:${Math.max(.35,pct(finish)-pct(begin))}%;--stage-color:${stageColors[i]}"></i>`}).join('');
 const marker=pct(elapsed);
 const shakeActualMarker=actualShakeDay===null?'':`<i class="elapsed-marker shake-marker" style="--marker:${pct(actualShakeDay)}%" title="Actual shake: ${P.fmt(actualShake)}"></i>`;
 const shakeTargetMarker=`<i class="elapsed-marker shake-marker" style="--marker:${pct(P.shakeInterval(x))}%" title="Shake due: ${P.fmt(targetShake)} (Day ${P.shakeInterval(x)})"></i>`;
 const actualShakeLabel=actualShakeDay===null?'':`<span class="shake-date-label" style="--marker:${pct(actualShakeDay)}%">${P.fmt(actualShake)}</span>`;
 const targetShakeLabel=`<span class="shake-date-label" style="--marker:${pct(14)}%">${P.fmt(targetShake)}</span>`;
 const actualDates=stages.map(stage=>({date:P.stageStart(x,stage)})).filter(item=>item.date).map(item=>({date:item.date,position:pct(Math.max(0,P.diff(first,item.date)||0))}));
 let targetOffset=0;
 const targetDates=stages.map(stage=>{const item={date:P.add(first,targetOffset),position:pct(targetOffset)};targetOffset+=Number(t[stage]||0);return item});
 const dateMarkers=items=>items.map(item=>`<i class="elapsed-marker stage-marker" style="--marker:${item.position}%" title="Stage start: ${P.fmt(item.date)}"></i>`).join('');
 const dateLabels=items=>items.map(item=>`<span class="shake-date-label stage-date-label" style="--marker:${item.position}%">${P.fmt(item.date)}</span>`).join('');
 return `<div class="timeline-block shared-clock-timeline" style="--strain-color:${meta.color};--strain-bg:${meta.bg}">
 <div class="lane-head"><b>ACTUAL</b><span>Day ${elapsed} · recorded stage transitions</span></div>
 <div class="shared-timeline-track"><div class="shared-timeline-segments">${actualSegments}</div><i class="elapsed-marker" style="--marker:${marker}%"></i>${dateMarkers(actualDates)}${shakeActualMarker}</div>
 <div class="shake-date-label-row">${dateLabels(actualDates)}${actualShakeLabel}</div>
 <div class="timeline-labels"><span>Grain ${l.segments.find(a=>a.stage===stages[0])?.days??(P.stage(x)===stages[0]?elapsed:'Not started')}${l.segments.some(a=>a.stage===stages[0])||P.stage(x)===stages[0]?'d':''}</span><span>Substrate ${l.segments.find(a=>a.stage===stages[1])?.days??(P.stage(x)===stages[1]?Math.max(0,P.diff(P.stageStart(x,stages[1]))||0):'Not started')}${l.segments.some(a=>a.stage===stages[1])||P.stage(x)===stages[1]?'d':''}</span><span>Fruiting ${l.segments.find(a=>a.stage===stages[2])?.days??(P.stage(x)===stages[2]?Math.max(0,P.diff(P.stageStart(x,stages[2]))||0):'Not started')}${l.segments.some(a=>a.stage===stages[2])||P.stage(x)===stages[2]?'d':''}</span></div>
 <div class="lane-head targeted"><b>TARGETED</b></div>
 <div class="shared-timeline-track target-track"><div class="shared-timeline-segments">${targetSegments}</div><i class="elapsed-marker" style="--marker:${marker}%"></i>${dateMarkers(targetDates)}${shakeTargetMarker}</div>
 <div class="shake-date-label-row">${dateLabels(targetDates)}${targetShakeLabel}</div>
 </div>`;
}
function isExperimental(x){const parent=window.GF?.store?.current?.parents?.find(p=>String(p.id)===String(x.parentId));return [x.notes,parent?.notes].some(n=>String(n||'').includes('[EXPERIMENTAL BATCH]'))}
function experimentalBadge(x){const parent=window.GF?.store?.current?.parents?.find(p=>String(p.id)===String(x.parentId));if(!isExperimental(x))return '';return ' <span style="display:inline-flex;align-items:center;gap:3px;color:#7e22ce;font-size:.75rem;font-weight:600;white-space:nowrap" title="Experimental batch"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v7L4 20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1l-6-10V3M7 16h10"/></svg>Experimental</span>'}
function card(x){
 const id=P.unitLabel(x),key=x.itemId||`legacy-${x.parentId}`,link=href('container',{id:key,...(new URLSearchParams(location.search).get('page')==='inventory'?{from:'inventory',kind:new URLSearchParams(location.search).get('kind')||'Jar',view:new URLSearchParams(location.search).get('view')||'remaining'}:{})}),st=P.stage(x),meta=strainMeta[x.strain]||{color:'#64748b',bg:'#f1f5f9'},kind=/jar/i.test(x.container||'')?'Jar':/bag/i.test(x.container||'')?'Bag':/block/i.test(x.container||'')?'Block':(x.container||'Container'),stageShort=st==='Grain Spawn'?'Grain':st==='Bulk Substrate'?'Substrate':st==='Fruiting'?'Fruiting':'Harvested';
 const failure=Array.isArray(x.stage_history)?x.stage_history.findLast(h=>h.event==='failure'):null;
 const failureNote=failure?`<p class="record-meta"><strong>Failed · ${esc(failure.reason||'Other')} · ${esc(failure.date||'')}</strong>${failure.notes?`<span> · ${esc(failure.notes)}</span>`:''}</p>`:'';
 const failButton=!x.isLegacy&&P.active(x)?`<a class="btn outline" href="${href('failure',{id:key})}">Failed</a>`:'';
 const promotion=!x.isLegacy&&P.active(x)?(st==='Grain Spawn'?`<button class="btn primary promote-btn" type="button" data-promote-id="${esc(key)}" data-promote-stage="Bulk Substrate">Move to Substrate</button>`:st==='Bulk Substrate'?`<button class="btn primary promote-btn" type="button" data-promote-id="${esc(key)}" data-promote-stage="Fruiting">Move to Fruiting</button>`:st==='Fruiting'?`<a class="btn primary promote-btn" href="${href('harvest',{item:key})}">Record Harvest</a>`:''):'';
 const onContainerPage=new URLSearchParams(location.search).get('page')==='container',isJar=/jar/i.test(x.container||''),actualShake=P.shakeDate(x);
 const shakeButton=!x.isLegacy&&st==='Grain Spawn'?`<button class="btn outline shake-now-btn" type="button" data-shake-now="${esc(key)}">${actualShake?'Update Shake':'Mark Shaken'}</button>`:'';
 const shakeForm=onContainerPage&&!x.isLegacy?`<form class="shake-date-form" id="shakeDateForm" data-shake-id="${esc(key)}"><label for="shake-date-${esc(key)}">Actual shake date</label><input id="shake-date-${esc(key)}" name="shake_date" type="date" value="${esc(actualShake||'')}"><button class="btn outline" type="submit">Save shake date</button></form>`:'';
 const shakeDue=P.shakeDue(x),shakeDone=P.shakeSkipped(x),shakeDays=shakeDue?P.diff(P.today(),shakeDue):null;
 const shakeStatus=actualShake?'Shaken '+P.fmt(actualShake):shakeDone?'Shake skipped':shakeDue&&st==='Grain Spawn'?(shakeDays>0?'Shake in '+shakeDays+' days':shakeDays===0?'Shake due today':'Shake overdue by '+Math.abs(shakeDays)+' days'):'';
 const shakeNote=shakeStatus?`<div class="shake-alert${shakeDays<0&&!actualShake&&!shakeDone?' shake-alert-overdue':''}" role="status"><strong>${esc(shakeStatus)}</strong>${shakeDue&&!actualShake&&!shakeDone?' · Due '+P.fmt(shakeDue):''}</div>`:'';
 const shakeSkip=!x.isLegacy&&st==='Grain Spawn'&&!actualShake&&!shakeDone?`<button class="btn outline" type="button" data-shake-skip="${esc(key)}">Skip shake</button>`:'';
 const l=P.lifecycle(x),harvestDate=expectedHarvest(x,l),harvestNote=harvestDate?`<div class="expected-harvest-note">Expected harvest: ${P.fmt(harvestDate)}</div>`:'';
 const managePlan=onContainerPage&&!x.isLegacy?`<div class="timeline-baseline-note">Original baseline: ${l.originalTotal} days · Current plan: ${l.totalTarget} days</div>`:'';
 return `<article class="record${isExperimental(x)?' is-experimental':''}" id="record-${esc(key)}" data-stage="${esc(st)}" data-strain="${esc(x.strain||'')}" style="--strain-color:${meta.color};--strain-bg:${meta.bg}"><div class="record-header-row"><div class="record-top"><div><h3>${esc(x.strain||'Unknown strain')}${experimentalBadge(x)}${x.unitTotal>1?` <span class="record-position">(${x.unitIndex} of ${x.unitTotal})</span>`:''}</h3><a class="record-id" href="${link}">${esc(id)}</a><div class="record-kind">${esc(kind)} - ${esc(stageShort)}${P.active(x)?'':' · '+esc(x.status||'Inactive')}</div></div></div><div class="record-controls">${promotion}${failButton}${shakeButton}${shakeSkip}<a class="btn outline" href="${link}">Manage container</a></div></div><p class="record-meta">Stage start: ${P.fmt(P.start(x))} · Parent batch: ${esc(x.parentBatchId||'—')}</p>${failureNote}${shakeNote}${timeline(x)}${harvestNote}${managePlan}${shakeForm}</article>`;
}
function cards(rows){return rows.length?`<div class="records">${rows.map(card).join('')}</div>`:`<div class="empty">No matching production records.</div>`}
function panel(t,body,sub=''){
 if(t==='Batch information')return '';
 if(t==='Individual containers')return `<div class="batch-item-cards">${body}</div>`;
 return `<section class="panel"><div class="section-title"><h3>${t}</h3>${sub?`<span class="muted">${sub}</span>`:''}</div>${body}</section>`;
}
async function saveShake(record,dateValue,button){
 const history=Array.isArray(record.stage_history)?record.stage_history.slice():[];
 const kept=history.filter(h=>String(h?.stage||'').toLowerCase()!=='shake'&&String(h?.event||'').toLowerCase()!=='shake');
 if(dateValue)kept.push({stage:'Shake',event:'shake',date:dateValue});
 if(button){button.disabled=true;button.textContent='Saving…'}
 try{await window.GF.store.updateContainer(record.itemId,{stage_history:kept});location.reload()}
 catch(err){if(button){button.disabled=false;button.textContent='Save shake date'}alert(err.message)}
}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-shake-now]');if(!button)return;
 const id=button.dataset.shakeNow,record=window.GF?.store?.current?.containers?.find(x=>String(x.itemId)===String(id));
 if(!record){alert('This individual container could not be loaded.');return}
 await saveShake(record,P.today(),button);
});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-shake-skip]');if(!b)return;const x=window.GF?.store?.current?.containers?.find(v=>String(v.itemId)===b.dataset.shakeSkip);if(!x)return;const h=Array.isArray(x.stage_history)?x.stage_history.slice():[];h.push({stage:'Shake',event:'shake-skipped',date:P.today()});b.disabled=true;try{await window.GF.store.updateContainer(x.itemId,{stage_history:h});location.reload()}catch(err){b.disabled=false;alert(err.message)}});
document.addEventListener('submit',async e=>{
 const form=e.target;if(!form.matches('#shakeDateForm'))return;e.preventDefault();
 const id=form.dataset.shakeId,record=window.GF?.store?.current?.containers?.find(x=>String(x.itemId)===String(id));
 if(!record){alert('This individual container could not be loaded.');return}
 await saveShake(record,form.elements.shake_date.value,form.querySelector('button[type="submit"]'));
});
window.GFUI={isExperimental,experimentalBadge,esc,href,strains,strainStyle,strainColor:name=>(strainMeta[name]||{color:"#64748b"}).color,header,title,timeline,card,cards,panel};
})();
