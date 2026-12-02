(()=>{'use strict';
const root=document.getElementById('sensor-content'),status=document.getElementById('sensor-status');let period='hour';
const api='https://odtalucpwmxcydxbypke.supabase.co/functions/v1/vivosun-sensor-read',key='sb_publishable_FjnWmIJaLHxxf0nIOB1SSQ_gOMJxbrm';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const val=(v,type)=>{if(v===null||v===undefined||!Number.isFinite(Number(v)))return '—';let x=Number(v)/100;return type==='temp'?(x*9/5+32).toFixed(1)+'°F':type==='vpd'?x.toFixed(2)+' kPa':x.toFixed(1)+'%'};
async function request(){const {data:{session}}=await GF.client.auth.getSession();if(!session){location.href='index.html';return}const res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json','apikey':key,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action:'history',period})});const j=await res.json();if(!res.ok)throw Error(j.error||'Sensor history unavailable');return j}
const fields=[['Temperature','temp'],['Humidity','humidity'],['VPD','vpd']];
function chart(points,key,type){const valid=points.map((p,i)=>({i,v:Number(p.readings?.[key]),time:p.time})).filter(p=>p.v!==null&&Number.isFinite(p.v)&&points[p.i].readings?.[key]!==null);
 if(valid.length<2)return '<p class="muted">No historical samples available for this period.</p>';
 const w=660,h=112,pad=15,lo=Math.min(...valid.map(x=>x.v)),hi=Math.max(...valid.map(x=>x.v)),span=Math.max(hi-lo,1);
 const avg=valid.reduce((s,x)=>s+x.v,0)/valid.length;const line=valid.map(x=>((pad+x.i/Math.max(points.length-1,1)*(w-2*pad)).toFixed(1))+','+(h-pad-(x.v-lo)/span*(h-2*pad)).toFixed(1)).join(' ');
 const first=valid[0].time,last=valid[valid.length-1].time;const fmt=t=>{if(t===null||t===undefined)return '';const d=new Date(typeof t==='number'&&t<1e11?t*1000:t);return Number.isNaN(d.getTime())?'':d.toLocaleString(undefined,{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'})};return '<svg viewBox="0 0 660 112" role="img" aria-label="Historical '+esc(type)+' line graph" style="width:100%;height:auto"><line x1="22" y1="158" x2="638" y2="158" stroke="#aaa"/><polyline fill="none" stroke="#36884b" stroke-width="2.5" stroke-linejoin="round" points="'+line+'"/></svg><small>Min '+val(lo,type)+' · Max '+val(hi,type)+' · Avg '+val(avg,type)+' · '+valid.length+' samples</small>';
}
function panel(title,r,key){const points=r?.points||[];return '<section style="margin:8px 0 12px"><h3>'+title+'</h3><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">'+fields.map(([label,type])=>{const k=key+({temp:'Temp',humidity:'Humi',vpd:'Vpd'}[type]);return '<div style="background:#f3f5f2;border-radius:12px;padding:8px 4px;text-align:center"><small>'+label+'</small><div style="font-weight:700;font-size:clamp(15px,4vw,22px)">'+val(r?.readings?.[k],type)+'</div></div>'}).join('')+'</div>'+fields.map(([label,type])=>{const k=key+({temp:'Temp',humidity:'Humi',vpd:'Vpd'}[type]);return '<h4>'+label+'</h4>'+chart(points,k,type)}).join('')+'</section>'}
function render(data){const ds=data.devices||[],hub=ds.find(d=>/growhub|e42|controller/i.test(d.name)),aero=ds.find(d=>/aerostream|h09|humidif/i.test(d.name));
 const diagnostics='<details style="background:#f5f7f4;padding:12px;border-radius:12px"><summary>Sensor diagnostics</summary>'+ds.map(d=>'<p><b>'+esc(d.name)+'</b>: '+(d.error?esc(d.error):d.hasData?'History received':'No history returned')+'<br><small>Fields: '+esc((d.availableFields||[]).join(', ')||'none')+'</small></p>').join('')+'</details>';
 const groups=[['Inside tent · GrowHub probe',hub,'p'],['Outside tent · GrowHub built-in',hub,'b'],['AeroStream H09 · Microclimate',aero,'p']];
 root.innerHTML=diagnostics+groups.map(([label,d,prefix])=>'<article style="background:white;border-radius:18px;padding:12px;margin:10px 0;box-shadow:0 1px 5px #0001"><h2 style="font-size:17px">'+label+'</h2><small>'+esc(d?.name||'Device not found')+'</small>'+panel('',d,prefix)+'</article>').join('');
 status.textContent='VIVOSUN connected · Checked '+new Date(data.checkedAt).toLocaleTimeString();
}
async function load(){status.textContent='Loading '+period+' history…';try{render(await request())}catch(e){status.textContent='History sync error: '+e.message}}
document.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>{period=b.dataset.period;document.querySelectorAll('[data-period]').forEach(x=>x.className='btn'+(x===b?'':' outline'));load()});
document.getElementById('sensor-refresh').onclick=load;load();
})();