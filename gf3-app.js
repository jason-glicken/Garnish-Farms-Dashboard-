(()=>{'use strict';
const P=GFProduction,U=GFUI,esc=U.esc,app=document.querySelector('#app'),params=new URLSearchParams(location.search);
const returnedFailurePosition=readFailurePosition();
function readFailurePosition(){
 const raw=params.get('failureScroll');
 if(raw===null)return null;
 const position={scroll:Math.max(0,Number(raw)||0),anchor:params.get('failureAnchor')||'',offset:Number(params.get('failureOffset'))||0};
 const clean=new URL(location.href);
 for(const key of ['failureScroll','failureAnchor','failureOffset']){params.delete(key);clean.searchParams.delete(key);}
 history.replaceState(history.state,'',clean.href);
 return position;
}
function rememberFailureOrigin(url,link){
 const origin=new URL(location.href);
 url.searchParams.set('returnQuery',origin.search);
 url.searchParams.set('returnScroll',String(Math.round(window.scrollY)));
 const card=link.closest('.record'),next=card?.nextElementSibling;
 if(next?.matches('.record[id]')){
  url.searchParams.set('returnAnchor',next.id);
  url.searchParams.set('returnOffset',String(Math.round(card.getBoundingClientRect().top)));
 }
}
function failureReturnHref(id){
 if(!params.has('returnQuery'))return U.href('container',{id});
 const target=new URL('index.html',location.href);
 target.search=params.get('returnQuery');
 if(target.searchParams.get('page')==='failure')return U.href('container',{id});
 target.searchParams.set('failureScroll',params.get('returnScroll')||'0');
 if(params.get('returnAnchor')){
  target.searchParams.set('failureAnchor',params.get('returnAnchor'));
  target.searchParams.set('failureOffset',params.get('returnOffset')||'0');
 }
 return target.href;
}
function restoreFailurePosition(position){
 const anchor=position.anchor&&document.getElementById(position.anchor);
 const top=anchor?window.scrollY+anchor.getBoundingClientRect().top-position.offset:position.scroll;
 window.scrollTo({top:Math.max(0,top),behavior:'instant'});
}
let page=params.get('page')||'home',strain=params.get('strain')||'',filterStrain=params.get('filter')||'';const settings=JSON.parse(localStorage.getItem('gf-targets')||'{}');
const active=d=>d.containers.filter(P.active),dateInput=P.today();
function table(rows){return `<div class="table-wrap"><table><thead><tr><th>Strain</th><th>Parent batch</th><th>Containers</th><th>Stage</th><th>Started</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.strain)}</td><td><a href="${U.href('batch',{id:x.parentId})}">${esc(x.parentBatchId||x.batch_id)}</a></td><td><a href="${U.href('container',{id:x.itemId||'legacy-'+x.parentId})}">${esc(P.unitLabel(x))}</a>${U.experimentalBadge(x)}</td><td>${esc(P.stage(x))}</td><td>${P.fmt(P.start(x))}</td></tr>`).join('')}</tbody></table></div>`}
function statGrid(rows){const c=P.counts(rows);return `<div class="stats">${[['Active containers',c.active],['Parent batches',c.batches],['Grain Spawn',rows.filter(x=>P.active(x)&&P.stage(x)==='Grain Spawn').length],['Bulk Substrate',rows.filter(x=>P.active(x)&&P.stage(x)==='Bulk Substrate').length],['Fruiting',c.fruiting],['Harvest records',0]].map(([l,n])=>`<div class="stat"><b>${n}</b><span>${l}</span></div>`).join('')}</div>`}
function summary(rows){const groups=P.groupByStrain(rows);return `<div class="strain-grid">${groups.map(([s,rs])=>{const c=P.counts(rs);return `<a class="strain-summary strain-accent" style="${U.strainStyle(s)}" href="${U.href('strain',{strain:s})}"><b>${esc(s)}</b><span>${c.active} active · ${rs.length} total</span><div class="mini-breakdown"><i style="--bar-width:${c.active?rs.filter(x=>P.active(x)&&P.stage(x)==='Grain Spawn').length/c.active*100:0}%"></i></div><small>Grain ${rs.filter(x=>P.active(x)&&P.stage(x)==='Grain Spawn').length} · Substrate ${rs.filter(x=>P.active(x)&&P.stage(x)==='Bulk Substrate').length} · Fruiting ${c.fruiting}</small></a>`}).join('')}</div>`}
function timelineOverview(rows){const list=P.forecast(rows,3);return `<div class="forecast-list">${list.map(x=>`<a class="forecast-row strain-accent" style="${U.strainStyle(x.item.strain)}" href="${U.href('container',{id:x.item.itemId||'legacy-'+x.item.parentId})}"><span><b>${esc(P.unitLabel(x.item))}</b><small>${esc(x.item.strain)} · ${x.nextStage}</small></span><strong>${P.fmt(x.due)}</strong></a>`).join('')||'<p class="muted">No stage transitions forecast in the next three months.</p>'}</div>`}
const scientific={"Blue Oyster":"Pleurotus ostreatus","Lion's Mane":"Hericium erinaceus","Shiitake":"Lentinula edodes","Maitake":"Grifola frondosa","Pink Oyster":"Pleurotus djamor","Chestnut":"Pholiota adiposa","Golden Teacher":"Psilocybe cubensis","Pioppino":"Cyclocybe aegerita","Reishi":"Ganoderma lingzhi"};
function donut(rows){const groups=[...P.groupByStrain(rows)].sort((a,b)=>b[1].length-a[1].length||String(a[0]).localeCompare(String(b[0]))),total=groups.reduce((n,[,r])=>n+r.length,0);let cursor=0;const stops=groups.map(([s,r])=>{const a=cursor/Math.max(1,total)*100,b=(cursor+r.length)/Math.max(1,total)*100;cursor+=r.length;return `${U.strainColor(s)} ${a}% ${b}%`}).join(',');return `<div class="mix-layout"><div class="donut-chart" role="img" aria-label="Current active production mix by strain" style="--donut-stops:${stops||'#e5e7eb 0 100%'}"><span>${total}<small>active</small></span></div><div class="mix-legend">${groups.map(([s,r])=>`<div><i style="--legend-color:${U.strainColor(s)}"></i><span>${esc(s)}</span><b>${r.length}</b></div>`).join('')}</div></div>`}
function stageDonut(rows){const stages=[['Jars','Grain Spawn','#16a34a'],['Bags','Bulk Substrate','#d97706'],['Fruiting','Fruiting','#3b82f6']];const counts=stages.map(([label,stage,color])=>({label,color,count:rows.filter(x=>P.stage(x)===stage).length}));const total=counts.reduce((n,x)=>n+x.count,0);let cursor=0;const stops=counts.filter(x=>x.count).map(x=>{const start=cursor/total*100;cursor+=x.count;return x.color+' '+start+'% '+cursor/total*100+'%'}).join(',');return '<div class="mix-layout"><div class="donut-chart" role="img" aria-label="Active containers by production stage" style="--donut-stops:'+(stops||'#e5e7eb 0 100%')+'"><span>'+total+'<small>active</small></span></div><div class="mix-legend">'+counts.map(x=>'<div><i style="--legend-color:'+x.color+'"></i><span>'+x.label+'</span><b>'+x.count+' ('+(total?Math.round(x.count/total*100):0)+'%)</b></div>').join('')+'</div></div>'}
function strainInventory(rows){return `<div class="table-wrap"><table class="strain-table"><thead><tr><th>Strain</th><th>Stage Breakdown</th><th>Active</th></tr></thead><tbody>${P.groupByStrain(rows).map(([s,rs])=>{const a=rs.filter(P.active),g=a.filter(x=>P.stage(x)==='Grain Spawn').length,b=a.filter(x=>P.stage(x)==='Bulk Substrate').length,f=a.filter(x=>P.stage(x)==='Fruiting').length;return `<tr class="strain-accent" style="${U.strainStyle(s)}"><td><a class="strain-inventory-link" href="${U.href('strain',{strain:s})}"><b>${esc(s)}</b><span aria-hidden="true">›</span></a><small>${esc(scientific[s]||'')}</small></td><td><span>🫙 ${g}</span><span>🟫 ${b}</span><span>🍄 ${f}</span></td><td><b>${a.length}</b></td></tr>`}).join('')}</tbody></table></div>`}
function recentActivities(d,rows,limit=8){
 const items=[];const experimentalParents=new Set((d.parents||[]).filter(p=>U.isExperimental(p)).map(p=>String(p.id)));const isExperimentalActivity=x=>!!x&&(U.isExperimental(x)||experimentalParents.has(String(x.parentId)));const beaker=x=>isExperimentalActivity(x)?'<span style="display:inline-flex;vertical-align:middle;color:#7e22ce;margin-left:4px" title="Experimental batch" aria-label="Experimental batch"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v7L4 20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1l-6-10V3M7 16h10"/></svg></span>':'';
 (d.harvests||[]).forEach((h,i)=>items.push({key:'harvest:'+i,date:h.harvest_date||h.date||h.created_at,strain:h.strain,label:h.batch_id||h.strain||'Harvest',action:'Harvest recorded',detail:`${Number(h.weight_lbs||0).toFixed(2)} lbs · Flush ${h.flush_number||1}`,icon:'🍄',href:U.href('yield')}));
 (d.cultures||[]).forEach((c,i)=>items.push({key:'culture:'+i,date:c.updated_at||c.date||c.created_at,strain:c.strain,label:c.culture_id||'Culture',action:'Culture update',detail:c.status||'Updated',icon:'🫙',href:U.href('cultures')}));
 // Creation is an activity even when no stage-history event has been recorded yet.
 (d.parents||[]).forEach(p=>{const created=p.created_at||p.date;if(!created)return;const parentId=p.id||p.parentId;items.push({key:'batch:'+parentId,date:created,strain:p.strain,label:p.batch_id||p.parentBatchId||p.strain||'New batch',experimental:isExperimentalActivity(p),action:'Batch created',detail:'',icon:'🫙',href:U.href('batch',{id:parentId})})});
 rows.forEach(x=>{const created=x.created_at||x.date;if(!created)return;const id=x.itemId||'legacy-'+x.parentId;items.push({key:'container:'+id,date:created,strain:x.strain,label:P.unitLabel(x),experimental:isExperimentalActivity(x),action:'Container created',detail:P.stage(x),icon:'🫙',href:U.href('container',{id})})});
 rows.forEach(x=>(Array.isArray(x.stage_history)?x.stage_history:[]).forEach(h=>{
  const date=h.date||h.started_on||h.created_at;if(!date)return;
  const id=x.itemId||'legacy-'+x.parentId,action=h.event||h.stage||'Production update',shake=String(action).toLowerCase()==='shake',stage=h.stage||action;
  items.push({key:'container:'+id,date,strain:x.strain,label:P.unitLabel(x),experimental:isExperimentalActivity(x),action:shake?'Grain Spawn shaken':stage==='Bulk Substrate'?'Moved to Bulk Substrate':stage==='Fruiting'?'Moved to Fruiting':action,detail:h.notes||'',icon:shake?'✓':stage==='Bulk Substrate'?'🟫':stage==='Fruiting'?'🍄':'🫙',href:U.href('container',{id})});
 }));
 const groups=new Map();
 items.filter(x=>x.date).sort((a,b)=>String(b.date).localeCompare(String(a.date))).forEach(x=>{
  const key=x.key+'|'+String(x.date).slice(0,10);
  if(!groups.has(key))groups.set(key,{...x,events:[]});
  groups.get(key).events.push(x);
 });
 const latest=[...groups.values()].slice(0,limit);
 return latest.length?`<div class="home-activity-list">${latest.map(x=>`<a class="home-activity-row strain-accent" style="${U.strainStyle(x.strain)}" href="${x.href}"><span class="home-activity-copy"><b>${esc(x.strain||'Unknown strain')} · ${esc(x.label)}${x.experimental?beaker(x):''}</b>${x.events.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))||(a.action==='Grain Spawn shaken'?1:b.action==='Grain Spawn shaken'?-1:0)).map(e=>`<small><span aria-hidden="true">${e.icon}</span> ${esc(e.action)}${e.detail?' · '+esc(e.detail):''}</small>`).join('')}</span><time>${P.fmt(x.date)}</time></a>`).join('')}</div>`:'<p class="muted">No activity has been recorded yet. Harvests, culture updates, and container stage changes will appear here.</p>';
}
function homeBatchSpacing(rows){const stages=[['Grain Spawn','Spawn','grain_started_on'],['Bulk Substrate','Substrate','bulk_started_on'],['Fruiting','Fruiting','fruiting_started_on']];return '<div class="spacing-grid">'+stages.map(([stage,label,key])=>{const dates=rows.filter(P.active).map(x=>x[key]||(P.stage(x)===stage?P.start(x):null)).filter(Boolean).sort();const gaps=dates.slice(1).map((v,i)=>Math.round((new Date(v+'T12:00:00')-new Date(dates[i]+'T12:00:00'))/86400000));const avg=gaps.length?(gaps.reduce((n,x)=>n+x,0)/gaps.length).toFixed(1):'—';return `<div class="spacing-card"><b>${label}</b><small>Last start</small><strong>${dates.length?P.fmt(dates.at(-1)):'—'}</strong><small>Average gap: ${avg} days</small></div>`}).join('')+'</div><p class="muted">Based on recorded starts; use the gaps to plan your next batches.</p>'}
function homeShakeCard(rows){
 const today=P.today(),soon=P.add(today,7),items=P.tasks(rows).filter(t=>t.kind==='shake'&&t.due&&t.due<=soon);
 const links=items.map(t=>{const late=t.due<today,label=P.unitLabel(t.item),status=late?'Overdue':t.due===today?'Due today':'Due soon';return '<a href="'+U.href('container',{id:t.item.itemId||'legacy-'+t.item.parentId})+'" title="'+esc(status+' · '+P.fmt(t.due))+'" aria-label="'+esc(label+' · '+status+' · '+P.fmt(t.due))+'" style="display:inline-block;padding:5px 9px;border-radius:6px;font-size:.85rem;font-weight:600;text-decoration:underline;background:'+(late?'#fee2e2':'#fef3c7')+';color:'+(late?'#991b1b':'#92400e')+'">'+esc(label)+'</a>'}).join('');
 return U.panel('Jars Due for Shake',items.length?'<div style="display:flex;flex-wrap:wrap;gap:6px">'+links+'</div><p class="muted" style="margin:6px 0 0;font-size:.78rem">Red: overdue · Amber: due within 7 days</p>':'<p class="muted">No shakes due within 7 days.</p>',items.length+' pending');
}
function home(d){
 const rows=active(d),counts=P.counts(rows),parents=[...(d.parents||[])].sort((a,b)=>String(b.date||b.created_at||'').slice(0,10).localeCompare(String(a.date||a.created_at||'').slice(0,10)));
 const sections=[['Grain Spawn','Jars','🫙'],['Bulk Substrate','Bags','🟫'],['Fruiting','Fruiting','🍄']].map(([stage,label,icon])=>{
 const sectionRows=rows.filter(x=>P.stage(x)===stage);
 const dateGroups=new Map();
 parents.filter(p=>sectionRows.some(x=>String(x.parentId)===String(p.id))).forEach(p=>{const date=String(p.date||p.created_at||'').slice(0,10)||'undated';if(!dateGroups.has(date))dateGroups.set(date,[]);dateGroups.get(date).push(p)});
 const groups=[...dateGroups.entries()].map(([date,batches])=>{
  const units=batches.flatMap(p=>sectionRows.filter(x=>String(x.parentId)===String(p.id)));
  const activeUnits=units.filter(P.active);
  const stageDefs=[['Grain Spawn','Spawn','🫙'],['Bulk Substrate','Substrate','🟫'],['Fruiting','Fruiting','🍄'],['Harvested','Harvest','🌾']];
  const stageRanks=units.map(x=>P.stage(x)==='Harvested'?3:P.stages.indexOf(P.stage(x))).filter(n=>n>=0);
  const furthestStage=stageRanks.length?Math.max(...stageRanks):-1;
  // The Home summary dot tracks elapsed calendar time, not recorded stage transitions.
  // Multiple containers can differ: show the median and disclose their range.
  const timed=activeUnits.map(x=>{
   const life=P.lifecycle(x,settings);
   const first=P.stageStart(x,'Grain Spawn')||P.iso(x.date)||P.iso(x.created_at);
   if(!first)return null;
   const current=P.stage(x),index=P.stages.indexOf(current);
   const currentStart=index>=0?P.stageStart(x,current):null;
   // A promoted container may have been created/imported on its current-stage
   // date. Never place its schedule marker back in an earlier lifecycle stage.
   const elapsedCurrent=currentStart?Math.max(0,P.diff(currentStart)||0):null;
   const prior=index>0?P.stages.slice(0,index).reduce((n,stage)=>n+life.targets[stage],0):0;
   // Each stage occupies one interval between the four milestone markers.
   // Within Fruiting, move from the Fruiting marker toward Harvest.
   const elapsed=index>=0&&elapsedCurrent!==null?elapsedCurrent:Math.max(0,P.diff(first)||0)-prior;
   const duration=Math.max(1,Number(life.targets[current]||14));
   const stageFraction=Math.max(0,Math.min(1,elapsed/duration));
   const progress=index>=0?(index+stageFraction)/3:0;
   const days=Math.max(0,P.diff(first)||0);
   const total=Math.max(1,life.totalTarget);
   return {days,total,percent:progress*100,overdue:elapsed>duration,stage:current,elapsed,duration};
  }).filter(Boolean).sort((a,b)=>a.percent-b.percent);
  const midpoint=timed.length?timed[Math.floor((timed.length-1)/2)]:null;
  const stageProgress=midpoint?midpoint.percent:0;
  const markerLeft=12.5+stageProgress*.75;
  const range=timed.length?Math.round(timed[0].percent)+'–'+Math.round(timed[timed.length-1].percent)+'%':'unknown';
  const progressTitle=timed.length===1?midpoint.stage+' · Day '+midpoint.elapsed+' of '+midpoint.duration:timed.length+' containers · scheduled progress '+range;
  const marker=midpoint?'<i class="home-time-marker'+(midpoint.overdue?' is-overdue':'')+'" style="left:'+markerLeft+'%" title="'+progressTitle+'" aria-label="'+progressTitle+'"></i>':'';
  const stageTrack=stageDefs.map(([key,label,icon],index)=>{const count=units.filter(x=>P.stage(x)===key).length;const harvested=key==='Harvested'?count:0;const title=harvested?`${label}: ${count} (${harvested} harvested)`: `${label}: ${count}`;const current=index===furthestStage;return `<span class="home-batch-stage ${count?'is-active':''} ${current?'is-current':''}" title="${title}" aria-label="${title}"><i>${icon}</i><small>${label}</small><b>${count}</b></span>`}).join('');
  const jarCount=activeUnits.filter(x=>P.stage(x)==='Grain Spawn').length;
  const bagCount=activeUnits.filter(x=>P.stage(x)==='Bulk Substrate').length;
  const fruitCount=activeUnits.filter(x=>P.stage(x)==='Fruiting').length;
  const expected=activeUnits.map(x=>{const l=P.lifecycle(x,settings),i=P.stages.indexOf(P.stage(x));if(i<0)return null;const from=P.stageStart(x,P.stage(x))||P.start(x)||P.today(),elapsed=Math.max(0,P.diff(from)||0),remaining=Math.max(0,Number(l.targets[P.stage(x)]||0)-elapsed)+P.stages.slice(i+1).reduce((n,s)=>n+Number(l.targets[s]||0),0);return P.add(P.today(),remaining)}).filter(Boolean).sort();
  const harvest=expected.length?P.fmt(expected[Math.floor((expected.length-1)/2)]):'—';
  const taskList=P.tasks(activeUnits),attention=taskList.filter(t=>t.overdue||t.approaching||String(t.due||'')<=P.today()).length;
  const titleDate=date==='undated'?'Undated':P.fmt(date);
  const strainCodes={ 'Blue Oyster':'BO','Blue Oyster Mushroom':'BO','Lion\'s Mane':'LM','Lions Mane':'LM','Shiitake':'SH','Maitake':'MA','Pink Oyster':'PO','Chestnut':'CH','Pioppino':'PI','Reishi':'RE','Yellow Oyster':'YO','Golden Oyster':'GO' };
  const strainAbbreviations=[...new Set(batches.map(p=>String(p.strain||'').trim()).filter(Boolean))].map(name=>`<span class="strain-code" style="${U.strainStyle(name)}">${esc(strainCodes[name]||name.split(/\s+/).map(w=>w[0]).join('').toUpperCase().slice(0,2))}</span>`).join(' ');
  const summary=`<summary class="home-batch-summary"><div class="home-batch-date"><b>${titleDate}</b><small>${strainAbbreviations?`${strainAbbreviations} · `:''}${batches.length} batch${batches.length===1?'':'es'}</small></div><div class="home-batch-quantities">${jarCount?`<span title="Jars">🫙 ${jarCount}</span>`:''}${bagCount?`<span title="Bags">🟫 ${bagCount}</span>`:''}${fruitCount?`<span title="Fruiting">🍄 ${fruitCount}</span>`:''}${!jarCount&&!bagCount&&!fruitCount?`<span>—</span>`:''}</div><div class="home-batch-harvest"><small>Expected harvest</small><b>${harvest}</b></div><span class="home-batch-chevron" aria-hidden="true">⌄</span><div class="home-batch-stage-track" style="--stage-progress:${stageProgress}%" aria-label="Batch stage breakdown and elapsed-time progress">${stageTrack}${marker}</div></summary>`;
  const batchDetails=batches.map(p=>{
   const batchUnits=sectionRows.filter(x=>String(x.parentId)===String(p.id));
   const entries=batchUnits.map(x=>{
    const stage=P.stage(x),icon=stage==='Grain Spawn'?'🫙':stage==='Bulk Substrate'?'🟫':stage==='Fruiting'?'🍄':'✓';
    const life=P.lifecycle(x,settings),first=P.stageStart(x,'Grain Spawn')||P.iso(x.date)||P.iso(x.created_at)||P.today(),elapsed=Math.max(0,P.diff(first)||0),total=Math.max(1,life.totalTarget,elapsed+1),pct=n=>Math.max(0,Math.min(100,n/total*100));
    const colors={'Grain Spawn':'#16a34a','Bulk Substrate':'#d97706','Fruiting':'#3b82f6'};
    const segments=P.stages.map(s=>{const from=P.stageStart(x,s);if(!from)return '';const begin=Math.max(0,P.diff(first,from)||0),next=P.stages.slice(P.stages.indexOf(s)+1).map(n=>P.stageStart(x,n)).find(Boolean),finish=next?Math.max(begin,P.diff(first,next)||begin):(P.active(x)||stage==='Harvested'?elapsed:begin);if(finish<=begin)return '';return `<i style="left:${pct(begin)}%;width:${Math.max(.5,pct(finish)-pct(begin))}%;background:${colors[s]}"></i>`}).join('');
    const currentStart=P.stageStart(x,stage)||P.start(x),stageDays=Math.max(0,P.diff(currentStart)||0),stageTarget=life.targets[stage]||14,progress=Math.min(100,stageDays/stageTarget*100),attention=taskList.filter(t=>String(t.item.itemId)===String(x.itemId)&&(t.overdue||t.approaching||String(t.due||'')<=P.today())).length;
    return `<a class="home-container-row strain-accent" style="${U.strainStyle(x.strain)}" href="${U.href('container',{id:x.itemId||'legacy-'+x.parentId})}"><span class="home-container-icon">${icon}</span><span class="home-container-main"><span class="home-container-heading"><b>${esc(P.unitLabel(x))}</b><small>${esc(x.strain||'Unknown strain')}</small></span><span class="home-actual-line" aria-label="Actual production timeline"><i class="home-actual-track"></i><span class="home-actual-segments">${segments}</span><i class="home-actual-marker" style="left:${pct(elapsed)}%"></i></span><span class="home-container-foot"><small>${esc(stage)} · Day ${stageDays} of ${stageTarget}</small><span class="home-stage-progress"><i style="width:${progress}%"></i></span></span></span><span class="home-container-alert">${attention?`<b title="Attention needed">! ${attention}</b>`:`<small>›</small>`}</span></a>`;
   }).join('');
   return `<div class="home-parent-group strain-accent" style="${U.strainStyle(p.strain)}"><div class="home-parent-heading"><b>${esc(p.batch_id||'Batch')}</b><span>${esc(p.strain||'Unknown strain')} · ${batchUnits.length||Number(p.quantity)||1} container${(batchUnits.length||Number(p.quantity)||1)===1?'':'s'}</span></div>${entries||`<p class="muted home-legacy-note">No individual container records · ${Number(p.quantity)||1} planned containers · <a href="${U.href('batch',{id:p.id})}">Batch details</a></p>`}</div>`;
  }).join('');
  return `<details class="home-batch-card"><summary class="home-batch-summary">${summary.replace(/^<summary class="home-batch-summary">|<\/summary>$/g,'')}</summary><div class="home-batch-expanded">${batchDetails}</div></details>`;
 }).join('')||'<div class="empty">No production batches yet.</div>';
 const dueTasks=P.tasks(sectionRows),shakeDue=dueTasks.filter(t=>/shake/i.test(String(t.action||t.label||t.type||t.title||t.nextStage||''))&&(t.overdue||t.approaching||String(t.due||'')<=P.today())).length,nextDue=dueTasks.filter(t=>!/shake/i.test(String(t.action||t.label||t.type||t.title||t.nextStage||''))&&(t.overdue||t.approaching||String(t.due||'')<=P.today())).length;const targetDates=sectionRows.map(x=>{const start=P.stageStart(x,stage)||P.start(x);const days=Number(P.lifecycle(x,settings).targets[stage]||0);if(!start||!days)return null;return {item:x,remaining:P.diff(P.today(),P.add(start,days))}}).filter(x=>x&&Number.isFinite(x.remaining));const overdue=targetDates.filter(x=>x.remaining<0).length,soon=targetDates.filter(x=>x.remaining>=0&&x.remaining<=3).length,week=targetDates.filter(x=>x.remaining>=4&&x.remaining<=7).length,later=targetDates.filter(x=>x.remaining>7).length;const nextName=stage==='Grain Spawn'?'substrate':stage==='Bulk Substrate'?'fruiting':'harvest';const horizon=targetDates.length?`${overdue} past target · ${soon} within 3 days · ${week} in 4–7 days · ${later} later`:'No dated targets';const stageSummary=`<span class="stage-summary-line"><b>${sectionRows.length}</b> active</span>${stage==='Grain Spawn'?`<span class="stage-summary-line"><b>${shakeDue}</b> shake alerts</span>`:''}<span class="stage-summary-line stage-summary-label">To ${nextName}: <b>${overdue}</b> past target</span><span class="stage-summary-line"><b>${soon}</b> within 3 days</span><span class="stage-summary-line"><b>${week}</b> in 4–7 days</span><span class="stage-summary-line"><b>${later}</b> later</span>${!targetDates.length?'<span class="stage-summary-line">No dated targets</span>':''}`;
 return `<details class="home-stage-section ipad-collapsible-stage" data-stage="${stage}" open><summary class="home-batches-heading"><h3>${icon} ${label}</h3><span class="ipad-stage-summary">${stageSummary} <i class="ipad-collapse-chevron" aria-hidden="true">⌄</i></span></summary><div class="ipad-stage-content">${sectionRows.length?groups:'<p class="muted">No active containers.</p>'}</div></details>`;
 }).join('');
 const mobileSnapshot='<div class="mobile-production-snapshot" style="display:none">'+[['Grain Spawn','Jars','🫙'],['Bulk Substrate','Bags','🟫'],['Fruiting','Fruiting','🍄']].map(([stage,label,icon])=>{const units=rows.filter(x=>P.stage(x)===stage),tasks=P.tasks(units),overdue=tasks.filter(t=>t.overdue).length,upcoming=tasks.filter(t=>!t.overdue&&(t.approaching||String(t.due||'')<=P.add(P.today(),3))).length,byStrain=[...new Set(units.map(x=>x.strain||'Unknown'))];return `<a href="${U.href(stage==='Grain Spawn'?'jars':stage==='Bulk Substrate'?'bags':'fruiting')}" class="mobile-production-stage" style="display:block;text-decoration:none;color:inherit;padding:12px 14px;margin:0 0 9px;border:1px solid #dbe3e7;border-radius:10px;background:var(--card-bg,#fff)"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong>${icon} ${label}</strong><strong>${units.length} active ›</strong></div><div style="height:5px;background:#e5e7eb;border-radius:8px;margin:9px 0"><div style="width:${rows.length?Math.round(units.length/rows.length*100):0}%;height:100%;background:${stage==='Grain Spawn'?'#16a34a':stage==='Bulk Substrate'?'#d97706':'#3b82f6'};border-radius:8px"></div></div><div style="font-size:.82rem;color:#64748b">${overdue} overdue · ${upcoming} due soon${filterStrain?' · '+(units.length?units.map(x=>x.container||'Container').filter((v,i,a)=>a.indexOf(v)===i).join(', '):'No active containers'):' · '+byStrain.length+' strains'}</div></a>`}).join('')+'</div>';
 const calendar=U.panel('Production Calendar',calendarBody(rows,'home'),'Upcoming stage dates and care tasks');
 const activities=recentActivities(d,d.containers);
 return U.title('Production at a Glance',`${rows.length} active containers · ${new Set(rows.map(x=>x.parentId)).size} batches`)
  +homeShakeCard(rows)+mobileSnapshot+`<section class="home-batches-section mobile-hide-batch-details">${sections}</section>`
  +`<div class="home-strain-overview"><div class="home-strain-left">${U.panel(filterStrain?'Production Stage Breakdown':'Strain Breakdown',filterStrain?stageDonut(rows):donut(rows),filterStrain?'Jars, bags, and fruiting for this strain':'Active containers by strain')}${U.panel('Recent Activity',`<div class="activity-all-link"><a href="${U.href('activities')}">View all activity ›</a></div>${activities}`,'Latest eight activity groups')}${U.panel('Production','<a class="btn outline" href="'+U.href('tinctures',{filter:''})+'">Tinctures ›</a>')}</div>${U.panel('Strain Summary & Inventory',strainInventory(rows),'Active jars, bags, and fruiting by strain')}</div>`
  +U.panel('Batch Spacing & Next-Start Planning',homeBatchSpacing(rows),'Recorded production start intervals')
  +calendar;
}
function strainPage(d,detailsOnly=false){
if(!strain)return home(d);
const rows=d.containers.filter(x=>x.strain===strain),a=rows.filter(P.active),c=P.counts(a),grouped=[['Grain Spawn','Jars',a.filter(x=>P.stage(x)==='Grain Spawn')],['Bulk Substrate','Bags',a.filter(x=>P.stage(x)==='Bulk Substrate')],['Fruiting','Blocks',a.filter(x=>P.stage(x)==='Fruiting')]];
const left=new Date(P.today()+'T12:00:00');left.setDate(left.getDate()-30);
const right=new Date(P.today()+'T12:00:00');right.setDate(right.getDate()+60);
const offset=d=>Math.max(0,Math.min(100,(d-left)/86400000/90*100));
const stageNames=['Grain Spawn','Bulk Substrate','Fruiting'];
const stageKeys=['grain_started_on','bulk_started_on','fruiting_started_on'];
const stageColors=['#16a34a','#d97706','#3b82f6'];
const day=d=>new Date(d+'T12:00:00');
const historyDate=(x,name)=>{
 const h=Array.isArray(x.stage_history)?x.stage_history.find(v=>(v.stage||'')===name):null;
 return h?.date||h?.started_on||null;
};
const timeline=a.map(x=>{
 const current=P.stage(x);
 const dates=stageNames.map((name,i)=>x[stageKeys[i]]||historyDate(x,name)||(current===name?P.start(x):null));
 const first=dates.filter(Boolean).sort()[0]||P.start(x);
 if(!first)return '';
 const targets=P.targets(x,settings);
 let cursor=day(first);
 const targetBars=stageNames.map((name,i)=>{
   const begin=new Date(cursor),finish=new Date(cursor);
   finish.setDate(finish.getDate()+targets[name]);
   cursor=new Date(finish);
   const l=offset(begin),r=offset(finish);
   return `<i class="target-bar" style="--target-left:${l}%;--target-width:${Math.max(.7,r-l)}%;--stage-color:${stageColors[i]}"></i>`;
 }).join('');
 const actualBars=stageNames.map((name,i)=>{
   if(!dates[i])return '';
   const begin=day(dates[i]);
   const later=dates.slice(i+1).find(Boolean);
   const end=later?day(later):(current===name?day(P.today()):null);
   if(!end)return '';
   const l=offset(begin),r=offset(end);
   if(r<=l)return '';
   return `<i class="actual-bar" style="--actual-left:${l}%;--actual-width:${Math.max(.7,r-l)}%;--stage-color:${stageColors[i]}"></i>`;
 }).join('');
 const index=Math.max(0,stageNames.indexOf(current)),from=dates[index]||P.start(x);
 const icon=current==='Grain Spawn'?'🫙':current==='Bulk Substrate'?'🟫':'🍄';
 return `<a class="strain-timeline-row strain-accent" style="${U.strainStyle(x.strain)}" href="${U.href('container',{id:x.itemId||'legacy-'+x.parentId})}"><span class="strain-timeline-name"><b>${esc(P.unitLabel(x))}</b><small>${icon} ${esc(current)} · ${Math.max(0,P.diff(from)||0)}d elapsed</small></span><span class="strain-timeline-track"><i class="today-marker"></i>${targetBars}${actualBars}</span></a>`;
}).join('');
function spacing(stage){const key={'Grain Spawn':'grain_started_on','Bulk Substrate':'bulk_started_on','Fruiting':'fruiting_started_on'}[stage],dates=a.map(x=>x[key]||(P.stage(x)===stage?P.start(x):null)).filter(Boolean).sort();const gaps=dates.slice(1).map((v,i)=>Math.round((new Date(v+'T12:00:00')-new Date(dates[i]+'T12:00:00'))/86400000));const avg=gaps.length?(gaps.reduce((n,x)=>n+x,0)/gaps.length).toFixed(1):'—';return `<div class="spacing-card"><b>${stage==='Grain Spawn'?'Spawn':stage==='Bulk Substrate'?'Substrate':'Fruiting'}</b><small>Last start</small><strong>${dates.at(-1)||'—'}</strong><small>Average gap: ${avg} days</small></div>`}
const stagePanels=grouped.map(([s,label,rs])=>U.panel(`${s} · ${label}`,U.cards(rs),String(rs.length))).join('');
const strainTitle=`<div class="page-title strain-page-title"><div><h2>${esc(strain)}</h2><p class="muted">${esc(scientific[strain]||'Strain production')}</p></div></div>`;
return (detailsOnly?'':strainTitle)+ (detailsOnly?'':U.panel('Production at a glance',`<div class="stage-breakdown"><div><b>${c.jars}</b><span>🫙 Jars</span></div><div><b>${c.bags}</b><span>🟫 Bags</span></div><div><b>${c.fruiting}</b><span>🍄 Fruiting</span></div></div>` ,'Current active inventory'))+U.panel('90-day production timeline',`<div class="timeline-key"><span>30 days ago</span><b>${P.fmt(P.today())}</b><span>60 days ahead</span></div><div class="strain-timeline">${timeline||'<p class="muted">No dated active containers to plot yet.</p>'}</div><p class="muted">Solid colored segments show recorded progress through Grain Spawn, Bulk Substrate, and Fruiting. Dashed segments show the full targeted lifecycle from the original start date. The vertical line marks today.</p>`,'Actual + target stage dates')+U.panel('Batch spacing & next-start planning',`<div class="spacing-grid">${spacing('Grain Spawn')}${spacing('Bulk Substrate')}${spacing('Fruiting')}</div><p class="muted">Average spacing is calculated between successive recorded starts. Use this to plan future starts without changing recorded history.</p>` ,'Based on recorded starts')+(detailsOnly?'':stagePanels)+U.panel('Harvest History',harvestTable(d.harvests.filter(h=>h.strain===strain)))}
function calendarBody(rows,returnPage='calendar'){
 const now=new Date(),raw=params.get('month'),parsed=raw&&/^\d{4}-\d{2}$/.test(raw)?raw.split('-').map(Number):[now.getFullYear(),now.getMonth()+1],y=parsed[0],m=parsed[1]-1,first=new Date(y,m,1),offset=first.getDay(),n=new Date(y,m+1,0).getDate(),prev=new Date(y,m-1,1),next=new Date(y,m+1,1),monthKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,monthLabel=first.toLocaleDateString('en-US',{month:'long',year:'numeric'}),selected=params.get('day')||'';
 const tasks=P.tasks(rows),tasksByDay=new Map();tasks.forEach(t=>{if(!tasksByDay.has(t.due))tasksByDay.set(t.due,[]);tasksByDay.get(t.due).push(t)});
 let html=`<div class="calendar-toolbar"><a class="calendar-nav" href="${U.href(returnPage,{month:monthKey(prev)})}" aria-label="Previous month">‹</a><b>${monthLabel}</b><a class="calendar-nav" href="${U.href(returnPage,{month:monthKey(next)})}" aria-label="Next month">›</a></div><div class="calendar"><div class="calendar-weekdays">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>`<b>${x}</b>`).join('')}</div><div class="calendar-days">`;
 for(let i=0;i<offset;i++)html+='<div class="day empty-day"></div>';
 for(let day=1;day<=n;day++){
  const key=`${y}-${String(m+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`,seen=new Set(),hits=rows.filter(x=>[x.grain_started_on,x.bulk_started_on,x.fruiting_started_on,x.date].includes(key)).filter(x=>{const k=String(x.itemId||x.parentId)+'|'+P.unitLabel(x);if(seen.has(k))return false;seen.add(k);return true}),dayTasks=tasksByDay.get(key)||[],shown=hits.slice(0,1),taskCount=dayTasks.length;
  html+=`<div class="day${key===P.today()?' today':''}${key===selected?' selected-day':''}"><a class="day-select" href="${U.href(returnPage,{month:monthKey(first),day:key})}" aria-label="Show tasks for ${key}"><b class="day-number">${day}</b><span class="day-task-count">${taskCount?`${taskCount} task${taskCount===1?'':'s'}`:'+'}</span></a><div class="day-events">${shown.map(x=>`<a class="calendar-event strain-accent" style="${U.strainStyle(x.strain)}" title="${esc(P.unitLabel(x))} · ${esc(x.strain||'')}" href="${U.href('container',{id:x.itemId||'legacy-'+x.parentId})}">${esc(P.unitLabel(x))}</a>${U.experimentalBadge(x)}`).join('')}${hits.length>1?`<span class="calendar-more">+${hits.length-1} records</span>`:''}</div></div>`;
 }
 html+='</div></div>';
 if(selected){const dayTasks=tasksByDay.get(selected)||[];html+=`<section class="calendar-day-detail"><div class="calendar-day-detail-head"><h4>${P.fmt(selected)||esc(selected)}</h4><a href="${U.href(returnPage,{month:monthKey(first)})}">Close</a></div>${dayTasks.length?dayTasks.map(t=>`<a class="calendar-task strain-accent" style="${U.strainStyle(t.item.strain)}" href="${U.href('container',{id:t.item.itemId||'legacy-'+t.item.parentId})}"><span><b>${esc(P.unitLabel(t.item))} · ${esc(t.item.strain||'')}</b><small>${esc(t.action)} · ${t.elapsed??'—'} / ${t.limit} days</small></span><strong>${t.overdue?'Overdue':P.fmt(t.due)}</strong></a>`).join(''):'<p class="muted">No care tasks are due on this day.</p>'}</section>`}
 return html;
}
function harvestTable(h){return h.length?`<div class="table-wrap"><table><tr><th>Date</th><th>Flush</th><th>Weight</th><th>Batch</th></tr>${h.map(x=>`<tr class="strain-accent" style="${U.strainStyle(x.strain)}"><td>${P.fmt(x.harvest_date)}</td><td>${x.flush_number}</td><td>${Number(x.weight_lbs).toFixed(2)} lbs</td><td>${esc(x.batch_id)}</td></tr>`).join('')}</table></div>`:'<p class="muted">No harvests recorded.</p>'}
function field(label,name,type='text',value='',opts=''){return `<label class="field">${label}${type==='textarea'?`<textarea name="${name}">${esc(value)}</textarea>`:type==='select'?`<select name="${name}">${opts}</select>`:`<input name="${name}" type="${type}" value="${esc(value)}" required>`}</label>`}
function form(title,sub,fields,id,button){return U.title(title,sub)+`<form class="form-card" id="${id}"><div class="form-grid">${fields}</div><div class="form-actions"><button class="btn primary">${button}</button></div></form>`}
function lineageLink(d,x){const c=d.cultures.find(c=>String(c.id)===String(x.source_culture_id));return c?'<a href="'+U.href('cultures',{culture:c.id})+'">'+esc(c.culture_id)+'</a>'+(x.source_culture_estimated?' (estimated)':''):'Not linked';}
function lineageOptions(d,strain,id){return '<option value="">Not linked</option>'+d.cultures.filter(c=>c.strain===strain).map(c=>'<option value="'+esc(c.id)+'" '+(String(c.id)===String(id)?'selected':'')+'>'+esc(c.culture_id)+'</option>').join('')}
function newBatch(d){const codes={"Blue Oyster":"BO","Lion's Mane":"LM","Shiitake":"SH","Maitake":"MA","Pink Oyster":"PO","Chestnut":"CH","Golden Teacher":"GT","Pioppino":"PI","Reishi":"RE","Unknown":"UN"};return form('New Batch','Create a parent batch and its individual container records',field('Strain','strain','select','',Object.keys(codes).map(x=>`<option ${(filterStrain||(page==='strain'?strain:''))===x?'selected':''}>${x}</option>`).join(''))+field('Batch ID','batch_id','text',`LM-${dateInput.slice(5,7)}${dateInput.slice(8,10)}${dateInput.slice(2,4)}`)+field('Start date','date','date',dateInput)+field('Quantity','quantity','select','1',Array.from({length:20},(_,i)=>`<option value="${i+1}" ${i===0?'selected':''}>${i+1}</option>`).join(''))+field('Container type','container','select','',['Jar','Bag','Block'].map(k=>`<option ${k==='Jar'?'selected':''}>${k}</option>`).join(''))+field('Source culture','source_culture_id','select','','<option value="">Not linked</option>')+field('Substrate','substrate','text','Master Mix')+field('Notes','notes','textarea')+'<label class="new-batch-verify"><input type="checkbox" name="experimental" value="yes"> Experimental batch</label><div id="experimental-fields" style="display:none;grid-column:1/-1"><div class="form-grid">'+field('Experiment name','experiment_name')+field('Objective','experiment_objective','textarea')+field('Method','experiment_method','textarea')+field('Detailed notes','experiment_details','textarea')+'</div></div><label class="new-batch-verify"><input type="checkbox" name="verify_on_create" value="yes" checked> Verify all new containers when created</label>','newBatch','Create batch')}
function harvestForm(d){const selected=params.get('item')||'';const opts=active(d).map(x=>`<option value="${esc(x.itemId||'')}" ${String(x.itemId)===selected?'selected':''}>${esc(P.unitLabel(x))} · ${esc(x.strain)}</option>`).join('');return form('Record Harvest','Record each flush against the selected container',field('Container','item','select',selected,opts)+field('Harvest date','date','date',dateInput)+field('Weight (lbs)','weight','number','0').replace('name="weight" type="number"','name="weight" type="number" min="0.001" step="any"')+field('Flush number','flush','number','1')+field('Notes','notes','textarea'),'harvestForm','Save harvest')}
function inventoryKey(x){return String(x.itemId||'legacy-'+x.parentId+'-'+x.unitIndex)}
function inventoryState(){return Object.fromEntries((GF.store.current?.containers||[]).filter(x=>x.itemId).map(x=>[String(x.itemId),x.inventory_verification||'unverified']))}
function inventoryActions(x){if(x.isLegacy)return '<p class="muted">Legacy placeholder: review parent batch separately.</p>';const id=esc(x.itemId);return `<div class="form-actions"><button class="btn outline" data-inv-action="verify" data-inv-id="${id}">Verify</button><a class="btn outline" href="${U.href('container',{id:x.itemId})}">Edit</a><button class="btn outline" data-inv-action="flag" data-inv-id="${id}">Flag</button><button class="btn outline" data-inv-action="${P.active(x)?'archive':'restore'}" data-inv-id="${id}">${P.active(x)?'Archive':'Restore'}</button>${P.active(x)?`<button class="btn outline" data-inv-action="unresolved" data-inv-id="${id}">Unresolved</button>`:'' }<button class="btn outline" data-inv-action="delete" data-inv-id="${id}">Delete</button></div>`}
function inventoryPage(d){
 const only=params.get('unverified')==='1';
 const active=d.containers.filter(x=>P.active(x)&&(!filterStrain||x.strain===filterStrain));
 const verified=x=>x.inventory_verification==='verified';
 const counts=active.filter(verified).length;
 const dot=x=>'<span class="gf-audit-dot '+(verified(x)?'is-verified':'')+'" aria-label="'+(verified(x)?'Verified':'Not verified')+'"></span>';
 const kinds=[['Jars',x=>P.stage(x)!=='Fruiting'&&/jar/i.test(x.container||'')],['Bags',x=>P.stage(x)!=='Fruiting'&&!/jar/i.test(x.container||'')],['Fruiting',x=>P.stage(x)==='Fruiting']];
 const actions=x=>'<span class="gf-audit-actions"><button type="button" class="gf-audit-action" data-audit-action="verify" data-audit-id="'+esc(x.itemId)+'"'+(verified(x)?' disabled':'')+'>'+(verified(x)?'Verified':'Verify')+'</button><button type="button" class="gf-audit-action gf-audit-unresolved" data-audit-action="unresolved" data-audit-id="'+esc(x.itemId)+'">Unresolved</button></span>';
 const section=([label,test])=>{
  const all=active.filter(test),map=new Map();
  all.forEach(x=>{const key=String(x.parentId||x.parentBatchId||x.itemId);if(!map.has(key))map.set(key,[]);map.get(key).push(x)});
  const batches=[...map.values()].sort((a,b)=>String(P.start(b[0])||'').localeCompare(String(P.start(a[0])||'')));
  const html=batches.map(items=>{
   const visible=only?items.filter(x=>!verified(x)):items;if(!visible.length)return '';
   const first=items[0],id=first.parentBatchId||first.batch_id||P.unitLabel(first),date=P.fmt(P.start(first)),allVerified=items.every(verified);
   const parentDot='<span class="gf-audit-dot '+(allVerified?'is-verified':'')+'" aria-label="'+(allVerified?'All verified':'Verification incomplete')+'"></span>';
   if(items.length===1)return '<div class="gf-audit-row">'+dot(first)+'<a href="'+U.href('container',{id:first.itemId})+'">'+esc(P.unitLabel(first))+'</a>'+U.experimentalBadge(first)+'<span class="gf-audit-date">'+esc(date)+'</span>'+actions(first)+'</div>';
   return '<details class="gf-audit-batch" data-audit-batch="'+esc(label+'-'+String(first.parentId||first.parentBatchId||first.itemId))+'"><summary class="gf-audit-row">'+parentDot+'<span class="gf-audit-id">'+esc(id)+U.experimentalBadge(first)+'</span><span class="gf-audit-date">'+esc(date)+'</span></summary><div class="gf-audit-children">'+visible.map(x=>'<div class="gf-audit-row">'+dot(x)+'<a href="'+U.href('container',{id:x.itemId})+'">'+esc(P.unitLabel(x))+'</a>'+U.experimentalBadge(x)+'<span class="gf-audit-date">'+esc(P.fmt(P.start(x)))+'</span>'+actions(x)+'</div>').join('')+'</div></details>';
  }).join('');
  return '<section class="gf-audit-section"><h3>'+label+' <small>'+all.filter(verified).length+' / '+all.length+' verified</small></h3>'+(html||'<p class="muted">No '+(only?'unverified ':'')+label.toLowerCase()+'.</p>')+'</section>';
 };
 const base=U.href('inventory');
 return U.title('Inventory Audit','Physical inventory checklist')+'<div class="gf-audit-top"><strong>'+counts+' of '+active.length+' verified</strong><progress value="'+counts+'" max="'+Math.max(1,active.length)+'"></progress><div class="gf-audit-filters"><a class="btn outline" href="'+base+'">'+(!only?'✓ ':'')+'All active</a><a class="btn outline" href="'+U.href('inventory',{unverified:'1'})+'">'+(only?'✓ ':'')+'Unverified only</a></div></div>'+kinds.map(section).join('')+'<p class="muted">Verify or mark unresolved directly here; tap an ID to edit its default card. Green means verified; gray means not yet verified. Batch dots turn green only when every active container in that section is verified.</p>';
}
function identityEditor(x){return x.isLegacy?'':`<form class="form-card" id="identityForm"><h3>Correct inventory details</h3><div class="form-grid">${field('Container ID','container_id','text',P.unitLabel(x))}${field('Strain','strain','select','',[...new Set([...U.strains.map(([s])=>s),'Unknown',x.strain].filter(Boolean))].map(s=>`<option ${s===x.strain?'selected':''}>${esc(s)}</option>`).join(''))}${field('Original inoculation date','date','date',P.stageStart(x,'Grain Spawn')||x.date||dateInput)}</div><button class="btn primary">Save corrections</button></form>`+inventoryActions(x)}
function containerPage(d){const id=params.get('id'),x=d.containers.find(r=>String(r.itemId)===id||`legacy-${r.parentId}`===id);if(!x)return U.title('Container not found')+'<div class="empty">This record could not be found.</div>';const st=P.stage(x),hist=Array.isArray(x.stage_history)?x.stage_history:[];return U.title('Manage Container',`${esc(P.unitLabel(x))} · ${esc(x.strain)}`)+U.cards([x])+U.panel('Source culture','<p>'+lineageLink(d,x)+'</p>'+(x.isLegacy?'':'<form id="lineageForm"><label>Source culture<select name="source_culture_id">'+lineageOptions(d,x.strain,x.source_culture_id)+'</select></label><label><input type="checkbox" name="estimated" '+(x.source_culture_estimated?'checked':'')+'> Estimated source</label><button class="btn primary">Save source</button></form>'))+((params.get('from')==='inventory')?`<a class="btn outline" href="${U.href('inventory',{kind:params.get('kind')||'Jar',view:params.get('view')||'remaining'})}">Back to inventory</a>`:'')+identityEditor(x)+U.panel('Lifecycle history',hist.length?`<ol>${hist.map(h=>`<li>${esc(h.stage||'Stage')} · ${P.fmt(h.date||h.started_on)}</li>`).join('')}</ol>`:'<p class="muted">No recorded transition history. Existing stage dates are preserved as recorded.</p>')+(x.isLegacy?'<div class="notice">This is a legacy parent-batch placeholder, not an individual database container. Add individual containers by creating a new batch or updating inventory separately.</div>':`<form class="form-card" id="stageForm"><h3>Update container</h3><div class="form-grid">${field('Current stage','stage','select',st,['Grain Spawn','Bulk Substrate','Fruiting','Harvested'].map(s=>`<option ${s===st?'selected':''}>${s}</option>`).join(''))}${field('Transition date','date','date',dateInput)}${field('Container type','container','select',x.container||'Jar',['Jar','Bag','Block'].map(k=>`<option ${k===(x.container||'Jar')?'selected':''}>${k}</option>`).join(''))}${field('Notes','notes','textarea',x.notes||'')}</div><button class="btn primary">Save update</button></form>`)+(x.isLegacy?'':`<form class="form-card target-override-form" id="targetOverrideForm"><h3>Container target override</h3><p class="muted">Optional. These values override the farm-wide plan for this container only. Original batch targets and actual dates remain unchanged.</p><div class="form-grid">${field('Grain Spawn target (days)','target_grain','number',P.targets(x,settings)['Grain Spawn'])}${field('Bulk Substrate target (days)','target_bulk','number',P.targets(x,settings)['Bulk Substrate'])}${field('Fruiting target (days)','target_fruit','number',P.targets(x,settings).Fruiting)}</div><div class="form-actions"><button class="btn primary">Save container targets</button><button class="btn outline" type="button" id="resetTargetOverrides">Use farm defaults</button></div></form>`)}
function calendarPage(d){return U.title('Production Calendar','Select an ID to open its production card')+U.panel('Production schedule',calendarBody(d.containers))}
function upcoming(d){const tasks=P.tasks(d.containers);return U.title('Upcoming Tasks',`${tasks.length} active containers with next actions`)+U.panel('Next actions',tasks.map(t=>`<a class="task-row strain-accent" style="${U.strainStyle(t.item.strain)}" href="${U.href('container',{id:t.item.itemId||'legacy-'+t.item.parentId})}"><span><b>${esc(P.unitLabel(t.item))} · ${esc(t.item.strain)}</b><small>${t.action} · ${t.elapsed??'—'} / ${t.limit} days</small></span><strong>${P.fmt(t.due)}${t.overdue?' · Due':''}</strong></a>`).join('')||'<p class="muted">No active tasks.</p>')}
function yieldPage(d){const total=d.harvests.reduce((n,h)=>n+Number(h.weight_lbs||0),0),groups=new Map();d.harvests.forEach(h=>groups.set(h.strain,(groups.get(h.strain)||0)+Number(h.weight_lbs||0)));return U.title('Farm Yield',`${total.toFixed(2)} lbs lifetime recorded yield`)+U.panel('Yield by strain',`<div class="table-wrap"><table><tr><th>Strain</th><th>Weight</th></tr>${[...groups].map(([s,w])=>`<tr><td>${esc(s)}</td><td>${w.toFixed(2)} lbs</td></tr>`).join('')}</table></div>`)+U.panel('Harvest History',harvestTable(d.harvests))}
function cultureCode(strain){const name=String(strain||'').trim().toLowerCase().replace(/[’']/g,'');const codes={'blue oyster':'BO','blue oyster mushroom':'BO','lions mane':'LM','pink lions mane':'PLM','shiitake':'SH','maitake':'MA','pink oyster':'PO','yellow oyster':'YO','golden oyster':'GO','chestnut':'CH','golden teacher':'GT','pioppino':'PI','reishi':'RE','red reishi':'RE','unknown':'UN'};return codes[name]||name.split(/[^a-z0-9]+/).filter(Boolean).map(x=>x[0]).join('').toUpperCase()||'UN';}
function cultureIdSet(cultures){const ids=new Set();for(const c of cultures){const id=String(c.culture_id||'').toUpperCase();ids.add(id);const legacy=id.match(/^([A-Z]+)-A-?(\d{6})-(\d+)$/);if(legacy)ids.add('A-'+legacy[1]+'-'+legacy[2]+'-'+legacy[3]);}return ids;}
function cultureQuantity(value){const n=Number(value);if(!Number.isInteger(n)||n<1||n>20)throw Error('Choose a quantity from 1 to 20.');return n;}
function nextCultureId(prefix,strain,date,cultures,quantity=1){
 if(!strain.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(date))return '';
 const base=prefix+'-'+cultureCode(strain)+'-'+date.slice(5,7)+date.slice(8,10)+date.slice(2,4),ids=cultureIdSet(cultures);
 let max=ids.has(base)?1:0;for(const id of ids){if(id.startsWith(base+'-')){const suffix=id.slice(base.length+1);if(/^\d+$/.test(suffix))max=Math.max(max,Number(suffix));}}
 if(prefix==='LC'&&quantity===1&&max===0)return base;return base+'-'+(max+1);
}
function cultureBatchIds(first,quantity){
 const n=cultureQuantity(quantity),id=String(first||'').trim();
 if(!id)throw Error('Enter an ID.');if(n===1)return {ids:[id],batch:null};
 const suffix=id.match(/^(.*)-(\d{1,5})$/),base=suffix?suffix[1]:id,start=suffix?Number(suffix[2]):1;
 if(start<1||start+n-1>99999)throw Error('Choose a valid starting ID.');
 return {ids:Array.from({length:n},(_,i)=>base+'-'+(start+i)),batch:base+' ('+start+'-'+(start+n-1)+')'};
}
function prepareCultureRows(p,prefix,cultures){
 const n=cultureQuantity(p.quantity),strain=String(p.strain||'').trim(),source=String(p.source_culture||'').trim(),first=String(p.culture_id||'').trim();
 if(!strain||!p.date||!first)throw Error('Enter a strain, date and ID.');
 const parent=cultures.find(x=>x.culture_id===source);if(parent&&parent.strain!==strain)throw Error('Choose a source culture matching the selected strain.');
 const {ids,batch}=cultureBatchIds(first,n),used=cultureIdSet(cultures);
 if(ids.some(id=>used.has(id.toUpperCase())))throw Error('One or more culture IDs already exist. Choose a different starting ID.');
 const notes=(prefix==='A'?'[Agar] ':'')+(source?'[Source:'+source+'] ':'')+String(p.notes||'').replace(/\[Source:[^\]]+\]\s*/gi,'').replace(/^\[Agar\]\s*/i,'');
 return ids.map(culture_id=>({culture_id,strain,date:p.date,status:p.status,notes,culture_batch_id:batch}));
}
function bindCultureBatch(form,prefix,d){
 if(!form)return;const f=form.elements,all=d.cultures||[],preview=form.querySelector('.culture-batch-preview'),button=form.querySelector('button'),unit=prefix==='A'?'plate':'culture';
 const show=()=>{const n=Number(f.quantity.value);button.textContent=n===1?'Save '+unit:'Create '+n+' '+unit+'s';try{const rows=prepareCultureRows(Object.fromEntries(new FormData(form)),prefix,all);preview.textContent=n===1?'':rows[0].culture_batch_id+' · '+rows.map(x=>x.culture_id).join(', ');}catch(err){preview.textContent=n===1?'':err.message;}};
 const sync=()=>{f.culture_id.value=nextCultureId(prefix,f.strain.value,f.date.value,all,Number(f.quantity.value));show();};
 f.strain.addEventListener('input',sync);f.strain.addEventListener('change',sync);f.date.addEventListener('input',sync);f.date.addEventListener('change',sync);f.quantity.addEventListener('change',sync);f.culture_id.addEventListener('input',show);f.source_culture.addEventListener('change',show);sync();
 form.onsubmit=async e=>{e.preventDefault();button.disabled=true;try{const fresh=await GF.store.refresh(true);const rows=prepareCultureRows(Object.fromEntries(new FormData(form)),prefix,fresh.cultures);await GF.store.addCultures(rows);location.reload();}catch(err){button.disabled=false;alert(err.message||'Could not save cultures.');}};
}
function cultures(d){
 const kind=c=>String(c.notes||'').toLowerCase().startsWith('[agar]')||/^(A|AG|AGAR)[-_]/i.test(c.culture_id||'')||/^[A-Z]+-A\d{6}(?:-\d+)?$/i.test(c.culture_id||'')?'Agar':'Liquid Culture';
 const records=(type)=>d.cultures.filter(c=>kind(c)===type);
 const sourceOf=c=>(String(c.notes||'').match(/\[Source:([^\]]+)\]/i)||[])[1]||'';
 const sourceOptions=c=>'<option value="">Not linked yet</option>'+d.cultures.filter(x=>x.id!==c.id&&x.strain===c.strain).map(x=>'<option value="'+esc(x.culture_id)+'" '+(sourceOf(c)===x.culture_id?'selected':'')+'>'+esc(x.culture_id)+'</option>').join('')+['Clone / tissue biopsy','Spore inoculation','Other source'].map(v=>'<option value="'+v+'" '+(sourceOf(c)===v?'selected':'')+'>'+v+'</option>').join('');
 const card=c=>'<details '+(String(c.id)===params.get('culture')?'open ':'')+'class="culture-card" style="'+U.strainStyle(c.strain)+'"><summary><strong>'+esc(c.strain)+'</strong><span>'+esc(c.culture_id)+'</span><span>'+esc(c.status)+' · '+P.fmt(c.date)+'</span><small>Tap to manage</small></summary><form class="culture-edit-form" data-culture-id="'+esc(c.id)+'"><label>Status<select name="status">'+['Active','Colonizing','Ready','Used','Contaminated','Archived'].map(v=>'<option value="'+v+'" '+(c.status===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Date<input type="date" name="date" value="'+esc(String(c.date||'').slice(0,10))+'" required></label><label>Source culture<select name="source_culture">'+sourceOptions(c)+'</select></label><label>Notes<textarea name="notes" rows="3">'+esc(String(c.notes||'').replace(/\[Source:[^\]]+\]\s*/gi,'').replace(/^\[Agar\]\s*/i,''))+'</textarea></label><button class="btn primary" type="submit">Save changes</button><span class="culture-save-status" role="status"></span></form><div><strong>Production lineage</strong>'+ (d.containers.filter(x=>String(x.source_culture_id)===String(c.id)).map(x=>'<p><a href="'+U.href('container',{id:x.itemId})+'">'+esc(P.unitLabel(x))+'</a> · '+esc(P.stage(x))+(x.source_culture_estimated?' · Estimated':'')+'</p>').join('')||'<p>No linked containers yet.</p>')+'</div></details>';
 const section=type=>{
  const all=records(type),groups=new Map();for(const c of all){const key=c.culture_batch_id?'batch:'+c.culture_batch_id:'single:'+c.id;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(c);}
  const content=[...groups.values()].map(items=>{const first=items[0];if(!first.culture_batch_id)return card(first);const ordered=[...items].sort((a,b)=>String(a.culture_id).localeCompare(String(b.culture_id),undefined,{numeric:true}));const open=items.some(c=>String(c.id)===params.get('culture'));return '<details class="culture-batch" style="'+U.strainStyle(first.strain)+'" '+(open?'open':'')+'><summary><strong>'+esc(first.culture_batch_id)+'</strong><span>'+esc(first.strain)+' · '+items.length+' '+(type==='Agar'?'plates':'cultures')+'</span></summary><div class="culture-cards">'+ordered.map(card).join('')+'</div></details>';}).join('');
  return U.panel(type+' · '+all.length,all.length?'<div class="culture-cards">'+content+'</div>':'<p class="muted">No '+type.toLowerCase()+' records yet.</p>');
 };
 const strainNames=[...new Set([...U.strains.map(v=>v[0]),'Pink Lion\'s Mane','Yellow Oyster',...d.cultures.map(v=>v.strain)].filter(Boolean))],defaultStrain=filterStrain||strainNames[0]||'';
 const qty=field('Quantity','quantity','select','1',Array.from({length:20},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'</option>').join(''));
 const sources=field('Source culture','source_culture','select','','<option value="">Not linked yet</option>'+d.cultures.filter(c=>!String(c.culture_id||'').startsWith('A-')&&!/^\[Agar\]/i.test(String(c.notes||''))).map(c=>'<option value="'+esc(c.culture_id)+'">'+esc(c.culture_id)+' · '+esc(c.strain)+'</option>').join('')+['Clone / tissue biopsy','Spore inoculation','Other source'].map(v=>'<option>'+v+'</option>').join(''));
 const preview='<p class="muted culture-batch-preview" aria-live="polite"></p>';
 const input=field('First culture ID','culture_id')+field('Strain','strain','text',defaultStrain).replace('name="strain"','name="strain" list="culture-strains"')+'<datalist id="culture-strains">'+strainNames.map(s=>'<option value="'+esc(s)+'"></option>').join('')+'</datalist>'+field('Date','date','date',dateInput)+qty+sources+field('Status','status','select','','<option>Active</option><option>Colonizing</option><option>Ready</option><option>Used</option><option>Contaminated</option><option>Archived</option>')+field('Notes','notes','textarea')+preview;
 const agarInput=field('First plate ID','culture_id')+field('Strain','strain','select','',strainNames.map(s=>'<option '+(s===defaultStrain?'selected':'')+'>'+esc(s)+'</option>').join(''))+field('Inoculation date','date','date',dateInput)+qty+sources+field('Status','status','select','','<option>Colonizing</option><option>Active</option><option>Ready</option><option>Used</option><option>Contaminated</option><option>Archived</option>')+field('Notes','notes','textarea')+preview;
 return U.title('Cultures',d.cultures.length+' tracked cultures · Liquid Culture & Agar')+section('Liquid Culture')+section('Agar')+form('Add Culture','Create one culture or a batch with individual records.',input,'cultureForm','Save culture')+form('Add Agar Plate','Create one plate or a batch sharing the same source.',agarInput,'agarForm','Save plate');
}
function shakeSettingsPanel(){let cfg={};try{cfg=JSON.parse(localStorage.getItem('gf-shake-settings')||'{}')}catch{}const names=[...new Set([...U.strains.map(v=>v[0]),...(GF.store.current?.containers||[]).map(x=>x.strain).filter(Boolean)])].sort();return U.panel('Shake reminder settings',`<form id="shakeSettingsForm"><p class="muted">Days after grain inoculation. Changes update pending reminders; completed shakes remain recorded. Settings are saved on this device.</p><label>Farm default (days)<input type="number" name="default" min="1" max="90" value="${Number(cfg.default)||14}"></label><div class="form-grid">${names.map((name,i)=>`<label>${esc(name)}<input type="number" name="strain_${i}" data-strain="${esc(name)}" min="1" max="90" placeholder="Use farm default" value="${cfg.strains?.[name]??''}"></label>`).join('')}</div><button class="btn primary" type="submit">Save shake reminders</button></form>`)}
function settingsPage(){const d={...P.defaults,...settings};return shakeSettingsPanel()+form('Settings','Farm-wide current target durations. These update the operating plan without changing recorded stage dates or the original target_days baseline.',field('Grain Spawn target (days)','grain','number',d['Grain Spawn'])+field('Bulk Substrate target (days)','bulk','number',d['Bulk Substrate'])+field('Fruiting target (days)','fruit','number',d.Fruiting),'settingsForm','Save farm targets')+U.panel('Target history','<p>Original targets remain on each batch record. Farm-wide targets set the current operating plan; individual container overrides can be saved separately. Actual stage dates are never rewritten when targets change.</p>')+U.panel('VIVOSUN Integration',`<div id="vivosun-status" class="muted" role="status">Checking connection…</div><form id="vivosun-connect-form" autocomplete="on"><label for="vivosun-email">VIVOSUN email</label><input id="vivosun-email" name="email" type="email" autocomplete="username" required maxlength="254" placeholder="Email address"><label for="vivosun-password">VIVOSUN password</label><input id="vivosun-password" name="password" type="password" autocomplete="current-password" required><div class="gf-vivosun-actions"><button class="btn" type="submit">Connect VIVOSUN</button></div></form><button class="btn outline" type="button" id="vivosun-disconnect" hidden>Disconnect VIVOSUN</button><p class="muted">Read-only integration · Credentials are sent directly to the secure server. Your password is not saved by Garnish Farms. The climate feed will be enabled separately after device readings are verified.</p>` )+U.panel('Account','<p>Sign out of Garnish Farms on this device.</p><button class="btn outline" type="button" id="settingsSignout">Sign out</button>')+U.panel('Data protection','<p>Uses the existing Supabase project and tables. No schema migration is part of this dashboard.</p>')}
function physicalStageRows(rows,stage){
 return rows.filter(x=>{
  if(!P.active(x))return false;
  const type=String(x.container||'').toLowerCase(),s=P.stage(x);
  if(stage==='Jars')return type?type.includes('jar'):s==='Grain Spawn';
  if(stage==='Bags')return type?type.includes('bag')||type.includes('block'):s==='Bulk Substrate';
  return s===stage;
 });
}
function dueFilterControls(rows,stage){
 const eligible=physicalStageRows(rows,stage);
 const today=P.today(),soon=P.add(today,7),status=x=>{const tasks=P.tasks([x]).filter(t=>t.kind===(stage==='Jars'?'shake':'stage')&&t.due);return tasks.some(t=>t.due<today)?'overdue':tasks.some(t=>t.due>=today&&t.due<=soon)?'soon':'all'};
 const counts={all:eligible.length,soon:eligible.filter(x=>status(x)==='soon').length,overdue:eligible.filter(x=>status(x)==='overdue').length};
 const current=['all','soon','overdue'].includes(params.get('due'))?params.get('due'):'all';
 const links=[['all','All'],['soon','Due Soon (7 days)'],['overdue','Overdue']].map(([key,label])=>{const url=new URL(location.href);url.searchParams.set('due',key);return '<a class="btn '+(current===key?'primary':'outline')+'" href="'+esc(url.pathname.split('/').pop()+url.search)+'" aria-current="'+(current===key?'page':'false')+'">'+label+' · '+counts[key]+'</a>'}).join(' ');
 return {html:'<nav aria-label="'+stage+' due-date filters" style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 18px">'+links+'</nav>',rows:current==='all'?eligible:eligible.filter(x=>status(x)===current)};
}
function shakeWorklist(rows){
 const today=P.today(),tomorrow=P.add(today,1),items=P.tasks(rows).filter(t=>t.kind==='shake');
 const groups=[['Overdue',items.filter(t=>t.due<today)],['Due Today',items.filter(t=>t.due===today)],['Tomorrow',items.filter(t=>t.due===tomorrow)],['Later',items.filter(t=>t.due>tomorrow)]];
 return U.title('Shake Worklist','Tap a container to record its shake')+groups.map(([name,tasks])=>U.panel(name,tasks.map(t=>'<a class="forecast-row" href="'+U.href('container',{id:t.item.itemId||'legacy-'+t.item.parentId})+'"><span><b>'+esc(P.unitLabel(t.item))+'</b><small>'+esc(t.item.strain||'Unknown')+'</small></span><strong>'+P.fmt(t.due)+'</strong></a>').join('')||'<p class="muted">None pending.</p>',tasks.length+' pending')).join('');
}
function stageSortedCards(rows,stage){
 const selected=physicalStageRows(rows,stage),groups=new Map();
 selected.forEach(x=>{const key=String(x.parentId||x.parentBatchId||x.itemId);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x)});
 const date=x=>String(x.date||x.created_at||P.stageStart(x,P.stage(x))||'').slice(0,10);
 return [...groups.values()].sort((a,b)=>date(b[0]).localeCompare(date(a[0]))||String(a[0].parentBatchId||'').localeCompare(String(b[0].parentBatchId||''))).map(group=>{
  group.sort((a,b)=>(Number(a.unitIndex)||Number(String(a.container_id||'').match(/-(\d+)$/)?.[1])||0)-(Number(b.unitIndex)||Number(String(b.container_id||'').match(/-(\d+)$/)?.[1])||0));const first=group[0];
  return '<section class="stage-batch-group"><div class="stage-batch-heading"><b>'+esc(first.parentBatchId||first.batch_id||'Batch')+'</b><small>'+P.fmt(first.date||first.created_at)+' · '+esc(first.strain)+' · '+group.length+' container'+(group.length===1?'':'s')+'</small></div>'+U.cards(group)+'</section>';
 }).join('')||'<p class="muted">No active containers in this stage.</p>';
}
function failurePage(d){
 const id=params.get('id'),x=d.containers.find(r=>String(r.itemId)===id);
 if(!x||x.isLegacy)return U.title('Batch Failure')+U.panel('Not found','<p>Choose an individual container from its batch card.</p>');
 const failure=(Array.isArray(x.stage_history)?x.stage_history:[]).findLast(h=>h.event==='failure');
 const reasons=['Contamination','Stalled growth','Failed to fruit','Environmental damage','Other'];
 return U.title('Batch Failure',esc(P.unitLabel(x))+' · '+esc(x.strain))+U.cards([x])+
 (failure?U.panel('Recorded failure',`<p><strong>${esc(failure.reason)}</strong> · ${esc(failure.date)}</p><p>${esc(failure.notes||'No additional notes')}</p>`):
 !P.active(x)?U.panel('Inactive container','<p>This container is already inactive. Its history remains available on its card.</p>'):
 `<form class="form-card" id="failureForm"><h3>Mark container as failed</h3><p class="muted">This removes only this container from active inventory and future tasks. The batch and history are preserved.</p><div class="form-grid"><label class="field">Reason<select name="reason" required>${reasons.map(r=>`<option value="${esc(r)}">${esc(r)}</option>`).join('')}</select></label>${field('Failure date','date','date',P.today())}${field('Notes','notes','textarea')}</div><div class="form-actions"><button class="btn primary" type="submit">Save Failure</button><a class="btn outline" href="${U.href('container',{id:x.itemId})}">Cancel</a></div></form>`);
}
function render(d){if(!document.querySelector('#gf-header .site-header'))U.header(d);const allRows=d.containers,rows=filterStrain?allRows.filter(x=>x.strain===filterStrain):allRows,visibleParents=filterStrain?d.parents.filter(p=>p.strain===filterStrain):d.parents,visibleHarvests=filterStrain?d.harvests.filter(h=>h.strain===filterStrain):d.harvests;switch(page){
case'home':return home({...d,containers:rows,parents:visibleParents,harvests:visibleHarvests,cultures:filterStrain?d.cultures.filter(c=>c.strain===filterStrain):d.cultures});
case'strain':{const selected=strain||filterStrain;const selectedRows=selected?allRows.filter(x=>x.strain===selected):rows;const subset={...d,containers:selectedRows,parents:d.parents.filter(p=>p.strain===selected),harvests:d.harvests.filter(h=>h.strain===selected)};const priorFilter=filterStrain;filterStrain=selected;const dashboard=home(subset);filterStrain=priorFilter;return dashboard+strainPage(subset,true);}
case'batches':{
 const sortedParents=[...visibleParents].sort((a,b)=>String(b.date||b.created_at||'').slice(0,10).localeCompare(String(a.date||a.created_at||'').slice(0,10)));
 const dateGroups=new Map();
 sortedParents.forEach(p=>{const key=String(p.date||p.created_at||'').slice(0,10)||'undated';if(!dateGroups.has(key))dateGroups.set(key,[]);dateGroups.get(key).push(p)});
 const sections=[...dateGroups.entries()].map(([dateKey,batches])=>{
  const heading=dateKey==='undated'?'Undated batches':P.fmt(dateKey);
  const cards=batches.map(p=>{
   const units=rows.filter(x=>String(x.parentId)===String(p.id));
   const quantity=units.length||Number(p.quantity)||1;
   const stageOrder=['Grain Spawn','Bulk Substrate','Fruiting','Harvested'];
   const stageCounts=stageOrder.map(name=>({name,count:units.filter(x=>P.stage(x)===name).length})).filter(x=>x.count);
   const stageSummary=stageCounts.length?stageCounts.map(x=>`${x.count} ${x.name}`).join(' · '):(p.stage||'Stage not recorded');
   const tasks=P.tasks(units),today=P.today();
   const alerts=tasks.filter(t=>t.overdue||(t.approaching)||String(t.due||'')<=today);
   const alertText=alerts.length?`${alerts.length} attention item${alerts.length===1?'':'s'}`:'No outstanding alerts';
   const harvestDates=units.filter(P.active).map(x=>P.lifecycle(x,settings).forecast[2]?.end).filter(Boolean).sort();
   const expectedHarvest=harvestDates.length?P.fmt(harvestDates[Math.floor((harvestDates.length-1)/2)]):'—';
   const summary=`<div class="batch-log-details"><div class="record-meta">Started ${P.fmt(p.date||p.created_at)} · Expected harvest ${expectedHarvest}</div><div class="record-meta">${esc(stageSummary)} · ${quantity} container${quantity===1?'':'s'} · ${esc(alertText)}</div></div>`;
   const detail=units.length?U.cards(units):`<p class="muted">Legacy batch · ${quantity} planned containers, but no individual container records are available. <a href="${U.href('batch',{id:p.id})}">Open batch details</a></p>`;
   return `<details class="batch-group strain-accent" style="${U.strainStyle(p.strain)}" open><summary><b>${esc(p.batch_id||'Batch')} · ${esc(p.strain||'Unknown strain')}${U.experimentalBadge(p)}</b><span>${quantity} container${quantity===1?'':'s'} · ${esc(stageSummary)}</span></summary>${summary}<div class="batch-log-details">${detail}</div></details>`;
  }).join('');
  return U.panel(heading,cards,`${batches.length} batch${batches.length===1?'':'es'}`);
 }).join('');
 return U.title('All Batches',`${visibleParents.length} parent batches · ${rows.length} container records`)+sections;
}
case'jars':{const f=dueFilterControls(rows,'Jars');return U.title('Jars / Grain Spawn',f.rows.length+' matching records')+f.html+stageSortedCards(f.rows,'Jars');}
case'bags':{const f=dueFilterControls(rows,'Bags');return U.title('Bags / Bulk Substrate',f.rows.length+' matching records')+f.html+stageSortedCards(f.rows,'Bags');}
case'fruiting':return U.title('Fruiting',rows.filter(x=>P.active(x)&&P.stage(x)==='Fruiting').length+' active records')+stageSortedCards(rows,'Fruiting');
case'container':return containerPage(d);
case'failure':return failurePage(d);
case'batch':{const p=d.parents.find(x=>String(x.id)===params.get('id'));const units=rows.filter(x=>String(x.parentId)===String(p?.id));return U.title('Batch Details',esc(p?.batch_id||'Batch not found'))+U.panel('Batch information',p?`<p>${esc(p.strain)} · ${esc(p.stage)} · ${P.fmt(p.date)}</p>`:'')+U.panel('Source cultures',units.map(x=>'<p>'+esc(P.unitLabel(x))+' · '+lineageLink(d,x)+'</p>').join(''))+U.panel('Individual containers',U.cards(units))}
case'new-batch':return newBatch(d);
case'harvest':return harvestForm({...d,containers:rows,harvests:visibleHarvests});
case'upcoming':return upcoming({...d,containers:rows});
case'shakes':return shakeWorklist(rows);
case'calendar':return calendarPage({...d,containers:rows});
case'yield':return yieldPage({...d,harvests:visibleHarvests});
case'tinctures':return GFTinctures.page();
case'cultures':return cultures({...d,cultures:filterStrain?d.cultures.filter(x=>x.strain===filterStrain):d.cultures});
case'activities':return U.title('All Activity','Batch creations, container changes, cultures, and harvests')+U.panel('Activity History',recentActivities({...d,harvests:visibleHarvests,cultures:filterStrain?d.cultures.filter(x=>x.strain===filterStrain):d.cultures},rows,Infinity),'Most recent first');
case'experiments':{const markedParents=new Set(d.parents.filter(p=>String(p.notes||'').includes('[EXPERIMENTAL BATCH]')).map(p=>String(p.id)));const experiments=d.containers.filter(x=>String(x.notes||'').includes('[EXPERIMENTAL BATCH]')||markedParents.has(String(x.parentId)));const grouped=new Map();experiments.forEach(x=>{const k=x.strain||'Unknown';if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(x)});return U.title('Experimental Batches',experiments.length+' experimental containers')+([...grouped.entries()].map(([name,items])=>U.panel(esc(name),items.map(x=>{const parent=d.parents.find(p=>String(p.id)===String(x.parentId));const marker='[EXPERIMENTAL BATCH]',parentNotes=String(parent?.notes||'').replace(/\[EXPERIMENTAL BATCH\]/g,'').trim(),itemNotes=String(x.notes||'').replace(/\[EXPERIMENTAL BATCH\]/g,'').trim(),started=P.start(x),key=x.itemId||'';const noteBlock=`<div class="experiment-notes" style="margin:0 0 12px;padding:12px 14px;background:#f7f7fa;border-left:3px solid #7e22ce;border-radius:8px"><strong>Experiment notes</strong><div class="muted" style="margin:4px 0 8px">Started: ${P.fmt(started)} · ${esc(P.unitLabel(x))}</div><form class="experiment-notes-form" data-experiment-id="${esc(key)}"><label for="experiment-note-${esc(key)}">Add or update observations</label><textarea id="experiment-note-${esc(key)}" name="notes" rows="4" style="width:100%;min-height:90px;margin:6px 0 8px;padding:9px;border:1px solid #cbd5e1;border-radius:7px">${esc(itemNotes)}</textarea><button type="submit" class="btn primary">Save notes</button><span class="experiment-save-status muted" role="status" style="margin-left:8px"></span></form>${parentNotes?`<details style="margin-top:12px"><summary style="cursor:pointer;font-weight:600">Original experiment details (tap to expand)</summary><p style="white-space:pre-wrap;margin:8px 0">${esc(parentNotes)}</p></details>`:''}</div>`;return noteBlock+U.card(x)}).join(''),items.length+' container'+(items.length===1?'':'s'))).join('')||U.panel('Experimental Batches','<p class="muted">No experimental batches recorded yet.</p>'));}
case'inventory':return inventoryPage(d);
case'settings':return settingsPage()+U.panel('Experimental Batches',`<a class="btn" href="${U.href('experiments')}">Open Experimental Batches</a><p class="muted">Review all experimental containers by strain.</p>`)+U.panel('Inventory Audit',`<a class="btn" href="${U.href('inventory')}">Open Inventory Audit</a><p class="muted">Review jars, bags, and fruiting containers.</p>`);
default:return home({...d,containers:rows,parents:visibleParents,harvests:visibleHarvests,cultures:filterStrain?d.cultures.filter(x=>x.strain===filterStrain):d.cultures})
}}
function bindAudit(){
 if(page!=='inventory')return;
 app.querySelectorAll('[data-audit-action]').forEach(button=>button.addEventListener('click',async()=>{
  if(button.disabled)return;
  const action=button.dataset.auditAction,id=button.dataset.auditId;
  if(action==='unresolved'&&!confirm('Mark this container unresolved and remove it from active inventory? Its history will be preserved.'))return;
  const open=[...app.querySelectorAll('details.gf-audit-batch[open]')].map(el=>el.dataset.auditBatch);
  button.disabled=true;
  try{
   await GF.store.updateContainer(id,action==='verify'?{inventory_verification:'verified'}:{status:'Unresolved'});
   const fresh=await GF.store.refresh(true);
   app.innerHTML=render(fresh);
   app.querySelectorAll('details.gf-audit-batch').forEach(el=>{if(open.includes(el.dataset.auditBatch))el.open=true});
   bind(fresh);
  }catch(e){button.disabled=false;alert(e.message)}
 }));
}
function bind(d){bindAudit();if(page==='tinctures')GFTinctures.mount(d);const lf=document.querySelector('#lineageForm');if(lf)lf.onsubmit=async e=>{e.preventDefault();const f=new FormData(lf);try{await GF.store.updateContainer(params.get('id'),{source_culture_id:f.get('source_culture_id')||null,source_culture_estimated:!!f.get('source_culture_id')&&f.has('estimated')});location.reload()}catch(e){alert(e.message)}};const failureForm=document.querySelector('#failureForm');if(failureForm)failureForm.onsubmit=async e=>{e.preventDefault();const id=params.get('id'),x=d.containers.find(v=>String(v.itemId)===id);if(!x||!P.active(x))return alert('This container is no longer active.');const f=new FormData(failureForm),reason=String(f.get('reason')||''),date=String(f.get('date')||''),notes=String(f.get('notes')||'').trim();if(!['Contamination','Stalled growth','Failed to fruit','Environmental damage','Other'].includes(reason)||!/^\d{4}-\d{2}-\d{2}$/.test(date))return alert('Choose a valid reason and date.');if(!confirm('Mark '+P.unitLabel(x)+' as failed and remove it from active inventory?'))return;const button=failureForm.querySelector('button[type=submit]');button.disabled=true;try{const history=Array.isArray(x.stage_history)?x.stage_history.slice():[];history.push({event:'failure',stage:'Failed',date,reason,notes});await GF.store.updateContainer(id,{status:'Failed',stage_history:history});location.replace(failureReturnHref(id));}catch(error){button.disabled=false;alert(error.message)}};document.querySelectorAll('[data-inv-action]').forEach(btn=>btn.onclick=async()=>{const action=btn.dataset.invAction,id=btn.dataset.invId,state=inventoryState(),x=d.containers.find(v=>String(v.itemId)===id);try{if(action==='reset'){if(!confirm('Clear all inventory verification and flag statuses in Supabase? This affects all devices.'))return;for(const row of d.containers.filter(v=>v.itemId&&['verified','flagged'].includes(v.inventory_verification))){await GF.store.updateContainer(row.itemId,{inventory_verification:'unverified'})}}else if(!x)return;else if(action==='verify'||action==='flag'){await GF.store.updateContainer(id,{inventory_verification:action==='verify'?'verified':'flagged'})}else if(action==='unresolved'){if(!confirm('Remove this container from active inventory while preserving history?'))return;await GF.store.updateContainer(id,{status:'Unresolved'})}else if(action==='archive'){if(!confirm('Archive this container and preserve history?'))return;await GF.store.updateContainer(id,{status:'Archived'})}else if(action==='restore'){if(!['archived','unresolved'].includes(String(x.status).toLowerCase())||P.stage(x)==='Harvested')throw Error('Only archived or unresolved, non-harvested containers can be restored.');await GF.store.updateContainer(id,{status:'Active'})}else if(action==='delete'){if(!confirm('Permanently delete '+P.unitLabel(x)+'? Shake and transition history on this record will be lost. Archive instead to preserve history.'))return;if(prompt('Type DELETE to confirm')!=='DELETE')return;await GF.store.deleteContainer(id);location.href=U.href('inventory');return}location.reload()}catch(e){alert(e.message)}});const identity=document.querySelector('#identityForm');if(identity)identity.onsubmit=async e=>{e.preventDefault();const x=d.containers.find(v=>String(v.itemId)===params.get('id')),f=new FormData(identity),id=String(f.get('container_id')).trim(),date=f.get('date');if(!x||!id)return;if(d.containers.some(v=>v.itemId!==x.itemId&&(P.unitLabel(v)===id||v.container_id===id))){alert('Container ID already exists.');return}if([P.shakeDate(x),x.bulk_started_on,x.fruiting_started_on].some(v=>v&&date>String(v).slice(0,10))){alert('Inoculation cannot be after recorded history.');return}const patch={container_id:id,strain:f.get('strain'),date,grain_started_on:date};if(P.stage(x)==='Grain Spawn')patch.current_stage_started_on=date;try{await GF.store.updateContainer(x.itemId,patch);location.reload()}catch(e){alert(e.message)}};const nf=document.querySelector('#newBatch');if(nf){const strainField=nf.querySelector('[name="strain"]'),dateField=nf.querySelector('[name="date"]'),idField=nf.querySelector('[name="batch_id"]');const codeFor=s=>({'Blue Oyster':'BO',"Lion's Mane":'LM','Shiitake':'SH','Maitake':'MA','Pink Oyster':'PO','Chestnut':'CH','Golden Teacher':'GT','Pioppino':'PI','Reishi':'RE','Unknown':'UN'}[s]||'UN');const syncId=()=>{const d=(dateField.value||dateInput).slice(5,7)+(dateField.value||dateInput).slice(8,10)+(dateField.value||dateInput).slice(2,4);idField.value=`${codeFor(strainField.value)}-${d}`};const cultureField=nf.querySelector('[name="source_culture_id"]');const syncCulture=()=>{cultureField.innerHTML=lineageOptions(d,strainField.value,null)};strainField.addEventListener('change',syncCulture);syncCulture();strainField.addEventListener('change',syncId);dateField.addEventListener('change',syncId);syncId();const exp=nf.querySelector('[name="experimental"]'),expFields=nf.querySelector('#experimental-fields');const syncExperiment=()=>{expFields.style.display=exp.checked?'block':'none';expFields.hidden=!exp.checked;expFields.querySelectorAll('[required]').forEach(input=>{input.required=exp.checked});exp.setAttribute('aria-expanded',String(exp.checked))};exp.addEventListener('change',syncExperiment);exp.addEventListener('input',syncExperiment);syncExperiment();nf.onsubmit=async e=>{e.preventDefault();const f=new FormData(nf),s=f.get('strain'),code=codeFor(s),d=String(f.get('date')||dateInput).slice(5,7)+String(f.get('date')||dateInput).slice(8,10)+String(f.get('date')||dateInput).slice(2,4),parentId=`${code}-${d}`;try{await GF.store.createBatch({batch_id:parentId,date:f.get('date'),strain:s,stage:'Grain Spawn',quantity:Number(f.get('quantity')),container:f.get('container'),substrate:f.get('substrate'),source_culture_id:f.get('source_culture_id')||null,notes:[String(f.get('notes')||'').trim(),...(f.get('experimental')==='yes'?['[EXPERIMENTAL BATCH]','Experiment: '+String(f.get('experiment_name')||'').trim(),'Objective: '+String(f.get('experiment_objective')||'').trim(),'Method: '+String(f.get('experiment_method')||'').trim(),'Details: '+String(f.get('experiment_details')||'').trim()]:[])].filter(Boolean).join('\n\n'),status:'Active',target_days:{...P.defaults,...settings}},Math.max(1,Number(f.get('quantity'))),f.get('verify_on_create')==='yes');location.href=U.href('batches')}catch(e){alert(e.message)}};}
const hf=document.querySelector('#harvestForm');if(hf)hf.onsubmit=async e=>{e.preventDefault();const f=new FormData(hf),x=d.containers.find(x=>String(x.itemId)===f.get('item'));try{await GF.store.recordHarvest(x,{date:f.get('date'),weight:Number(f.get('weight')),flush:Number(f.get('flush')),notes:f.get('notes')});location.href=U.href('yield')}catch(e){alert(e.message)}};
const sf=document.querySelector('#stageForm');if(sf)sf.onsubmit=async e=>{e.preventDefault();const f=new FormData(sf),id=params.get('id'),x=d.containers.find(x=>String(x.itemId)===id),next=f.get('stage'),patch={stage:next,container:f.get('container'),notes:f.get('notes')};if(next!==P.stage(x)){const key={'Grain Spawn':'grain_started_on','Bulk Substrate':'bulk_started_on','Fruiting':'fruiting_started_on'}[next];patch.current_stage_started_on=f.get('date');if(key)patch[key]=f.get('date');const history=Array.isArray(x.stage_history)?x.stage_history.slice():[];history.push({stage:next,date:f.get('date')});patch.stage_history=history;if(next==='Harvested')patch.status='Harvested';}try{await GF.store.updateContainer(id,patch);location.reload()}catch(e){alert(e.message)}};
 document.querySelectorAll('.promote-btn[data-promote-id]').forEach(btn=>btn.addEventListener('click',async()=>{const id=btn.dataset.promoteId,x=d.containers.find(x=>String(x.itemId)===String(id)),next=btn.dataset.promoteStage;if(!x||!next)return;const date=P.today(),key={'Bulk Substrate':'bulk_started_on','Fruiting':'fruiting_started_on'}[next];const history=Array.isArray(x.stage_history)?x.stage_history.slice():[];history.push({stage:next,date});const patch={stage:next,current_stage_started_on:date,stage_history:history};if(key)patch[key]=date;if(next==='Bulk Substrate')patch.container='Bag';btn.disabled=true;btn.textContent='Updating…';try{await GF.store.updateContainer(id,patch);location.reload()}catch(e){btn.disabled=false;btn.textContent=next==='Bulk Substrate'?'Move to Substrate':'Move to Fruiting';alert(e.message)}}));
const targetForm=document.querySelector('#targetOverrideForm');if(targetForm){targetForm.onsubmit=e=>{e.preventDefault();const f=new FormData(targetForm),cfg={...settings,overrides:{...(settings.overrides||{})}};cfg.overrides[String(params.get('id'))]={'Grain Spawn':Math.max(1,Number(f.get('target_grain'))||P.defaults['Grain Spawn']),'Bulk Substrate':Math.max(1,Number(f.get('target_bulk'))||P.defaults['Bulk Substrate']),Fruiting:Math.max(1,Number(f.get('target_fruit'))||P.defaults.Fruiting)};localStorage.setItem('gf-targets',JSON.stringify(cfg));location.reload()};const reset=document.querySelector('#resetTargetOverrides');if(reset)reset.onclick=()=>{const cfg={...settings,overrides:{...(settings.overrides||{})}};delete cfg.overrides[String(params.get('id'))];localStorage.setItem('gf-targets',JSON.stringify(cfg));location.reload()};}
document.querySelectorAll('.culture-edit-form').forEach(form=>form.addEventListener('submit',async e=>{e.preventDefault();const status=form.querySelector('.culture-save-status'),button=form.querySelector('button');status.textContent='Saving…';button.disabled=true;try{const patch=Object.fromEntries(new FormData(form));const source=patch.source_culture;delete patch.source_culture;patch.notes=(String(d.cultures.find(c=>String(c.id)===form.dataset.cultureId)?.notes||'').startsWith('[Agar]')?'[Agar] ':'')+(source?'[Source:'+source+'] ':'')+(patch.notes||'').replace(/\[Source:[^\]]+\]\s*/gi,'').replace(/^\[Agar\]\s*/i,'');const {error}=await GF.client.from('cultures').update(patch).eq('id',form.dataset.cultureId);if(error)throw error;GF.store.invalidate();status.textContent='Saved';setTimeout(()=>location.reload(),400)}catch(err){status.textContent='Could not save: '+err.message;button.disabled=false}}));
bindCultureBatch(document.querySelector('#agarForm'),'A',d);
bindCultureBatch(document.querySelector('#cultureForm'),'LC',d);
if(page==='settings'){
 const form=document.querySelector('#vivosun-connect-form'),status=document.querySelector('#vivosun-status'),disconnect=document.querySelector('#vivosun-disconnect');
 const request=async payload=>{const {data:{session}}=await GF.client.auth.getSession();if(!session)throw Error('Please sign in to Garnish Farms again');const response=await fetch('https://odtalucpwmxcydxbypke.supabase.co/functions/v1/vivosun-connection',{method:'POST',headers:{'Content-Type':'application/json','apikey':'sb_publishable_FjnWmIJaLHxxf0nIOB1SSQ_gOMJxbrm','Authorization':'Bearer '+session.access_token},body:JSON.stringify(payload)});const result=await response.json();if(!response.ok)throw Error(result.error||'Connection failed');return result};
 const update=connected=>{status.textContent=connected?'Connected to VIVOSUN · Sensor sync pending':'Not connected';form.hidden=connected;disconnect.hidden=!connected};
 request({action:'status'}).then(r=>update(r.connected)).catch(e=>{status.textContent='Connection status unavailable: '+e.message});
 form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button[type=submit]');button.disabled=true;status.textContent='Connecting securely…';const email=form.elements.email.value,password=form.elements.password.value;try{const result=await request({action:'connect',email,password});form.reset();update(result.connected)}catch(error){status.textContent=error.message}finally{button.disabled=false}};
 disconnect.onclick=async()=>{if(!confirm('Disconnect VIVOSUN from Garnish Farms?'))return;disconnect.disabled=true;try{await request({action:'disconnect'});update(false)}catch(error){status.textContent=error.message}finally{disconnect.disabled=false}};
}
const settingsSignout=document.querySelector('#settingsSignout');if(settingsSignout)settingsSignout.onclick=async()=>{try{await GF.auth.signOut();location.replace('login.html')}catch(e){alert(e.message)}};
const shakeSettingsForm=document.querySelector('#shakeSettingsForm');if(shakeSettingsForm)shakeSettingsForm.onsubmit=e=>{e.preventDefault();let cfg={};try{cfg=JSON.parse(localStorage.getItem('gf-shake-settings')||'{}')}catch{}const strains={};shakeSettingsForm.querySelectorAll('[data-strain]').forEach(input=>{if(input.value.trim())strains[input.dataset.strain]=Math.max(1,Math.min(90,Number(input.value)||14))});localStorage.setItem('gf-shake-settings',JSON.stringify({...cfg,default:Math.max(1,Math.min(90,Number(shakeSettingsForm.elements.default.value)||14)),strains}));location.reload()};
const set=document.querySelector('#settingsForm');if(set)set.onsubmit=e=>{e.preventDefault();const f=new FormData(set);localStorage.setItem('gf-targets',JSON.stringify({...settings,'Grain Spawn':Math.max(1,Number(f.get('grain'))||P.defaults['Grain Spawn']),'Bulk Substrate':Math.max(1,Number(f.get('bulk'))||P.defaults['Bulk Substrate']),Fruiting:Math.max(1,Number(f.get('fruit'))||P.defaults.Fruiting)}));location.reload()};
}
function initIpadStages(){if(!window.matchMedia('(min-width:980px) and (orientation:landscape) and (pointer:coarse)').matches)return;app.querySelectorAll('.ipad-collapsible-stage').forEach(el=>{const key='gf-ipad-stage-'+el.dataset.stage;el.open=sessionStorage.getItem(key)==='open';el.addEventListener('toggle',()=>sessionStorage.setItem(key,el.open?'open':'closed'))})}
async function boot(){try{const session=await GF.auth.session();if(!session){location.replace('login.html');return}const d=await GF.store.refresh(true);app.innerHTML=render(d);bind(d);initIpadStages();document.dispatchEvent(new Event('gf:dashboard-ready'));if(returnedFailurePosition)restoreFailurePosition(returnedFailurePosition);else{const id=params.get('id');if(id){const el=document.querySelector('#record-'+CSS.escape(id));if(el){el.scrollIntoView({behavior:'smooth',block:'center'})}}}}catch(e){app.innerHTML=`<div class="empty error-box"><b>Unable to load Garnish Farms</b><p>${esc(e.message)}</p><p>Check sign-in and Supabase access. Your database has not been changed by this error.</p></div>`}}
let navigating=false;
async function navigate(url,{pop=false}={}){
 if(navigating)return false;
 const target=new URL(url,location.href);
 if(target.origin!==location.origin||target.pathname!==new URL('index.html',location.href).pathname)return false;
 navigating=true;
 try{
  if(!pop)history.pushState({gfRoute:true},'',target.href);
  const next=new URLSearchParams(target.search);
  page=next.get('page')||'home';strain=next.get('strain')||'';filterStrain=next.get('filter')||'';
  for(const key of [...params.keys()])params.delete(key);
  for(const [key,value] of next)params.append(key,value);
  const data=await GF.store.refresh();
  app.innerHTML=render(data);
  bind(data);
  const head=document.querySelector('#gf-header .site-header');
  if(head){
   head.querySelectorAll('.kpi').forEach(el=>{const u=new URL(el.href,location.href),destination=u.searchParams.get('page'),active=destination===page;el.href=GFUI.href(destination);el.classList.toggle('active',active);el.setAttribute('aria-current',active?'page':'false')});
   head.querySelectorAll('.strain-nav a').forEach(el=>{const u=new URL(el.href,location.href);if(el.dataset.gfExperiments==='true'||u.searchParams.get('page')==='experiments'){el.dataset.gfExperiments='true';el.href=GFUI.href('experiments',{filter:''});el.classList.toggle('active',page==='experiments');el.setAttribute('aria-current',page==='experiments'?'page':'false');return;}const name=u.searchParams.get('filter')||'',destination=['home','jars','bags','fruiting','batches','yield'].includes(page)?page:'home',next=new URL('index.html',location.href);next.searchParams.set('page',destination);if(name)next.searchParams.set('filter',name);el.href=next.pathname.split('/').pop()+next.search;const active=name===(strain||filterStrain);el.classList.toggle('active',active);el.setAttribute('aria-current',active?'true':'false')});
   const home=head.querySelector('.brand-home-link');if(home)home.href=GFUI.href('home');
  }
  initIpadStages();
  document.dispatchEvent(new Event('gf:dashboard-ready'));
  const id=params.get('id'),record=id?document.getElementById('record-'+id):null;
  if(record)record.scrollIntoView({block:'center'});else window.scrollTo({top:0,behavior:'instant'});
  return true;
 }finally{navigating=false}
}
document.addEventListener('submit',async event=>{const form=event.target.closest('.experiment-notes-form');if(!form)return;event.preventDefault();const id=form.dataset.experimentId,button=form.querySelector('button[type="submit"]'),status=form.querySelector('.experiment-save-status'),notes=form.elements.notes.value.trim();if(!id){status.textContent='Unable to identify container';return;}button.disabled=true;status.textContent='Saving…';try{await GF.store.updateContainer(id,{notes:'[EXPERIMENTAL BATCH]'+(notes?'\n'+notes:'')});status.textContent='Saved';}catch(error){status.textContent='Could not save: '+error.message;}finally{button.disabled=false;}});
document.addEventListener('click',event=>{
 const link=event.target.closest('a[href]');
 if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target&&link.target!=='_self'||link.hasAttribute('download'))return;
 const url=new URL(link.href,location.href);
 if(url.origin!==location.origin||url.pathname!==new URL('index.html',location.href).pathname)return;
 if(url.searchParams.get('page')==='failure'&&page!=='failure')rememberFailureOrigin(url,link);
 // Experimental is a dedicated view: use a full page navigation so the persistent header cannot retain a stale inventory route.
 if(link.dataset.gfExperiments==='true'||(link.closest('#gf-header .strain-nav')&&(/Experimental/i.test(link.textContent||'')||url.searchParams.get('page')==='experiments'))){event.preventDefault();const direct=new URL('index.html',location.href);direct.searchParams.set('page','experiments');direct.searchParams.set('v','20261204-experimental-direct');location.assign(direct.href);return;}
 // The header persists across client-side routes: always derive ribbon destination from the CURRENT section.
 if(link.closest('#gf-header .strain-nav')&&url.searchParams.get('page')!=='experiments'){const requested=url.searchParams.get('filter')||'';const destination=['jars','bags','fruiting','batches','yield'].includes(page)?page:'home';url.search=new URLSearchParams({page:destination}).toString();if(requested)url.searchParams.set('filter',requested);}
 event.preventDefault();navigate(url.href).catch(e=>{console.error('Dashboard navigation failed',e);location.assign(url.href)});
});
window.addEventListener('popstate',()=>navigate(location.href,{pop:true}).catch(e=>console.error(e)));
document.addEventListener('DOMContentLoaded',boot);
})();