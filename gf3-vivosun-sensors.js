/* Read-only VIVOSUN telemetry. No controls or credentials in browser storage. */
(()=>{'use strict';
const api='https://odtalucpwmxcydxbypke.supabase.co/functions/v1/vivosun-sensor-read';
const key='sb_publishable_FjnWmIJaLHxxf0nIOB1SSQ_gOMJxbrm';
const n=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const metric=(v,type)=>{v=n(v);if(v===null)return '—';const scaled=v/100;return type==='temp'?(scaled*9/5+32).toFixed(1):type==='vpd'?scaled.toFixed(2):scaled.toFixed(1)};
async function read(action){const session=(await GF.client.auth.getSession()).data.session;if(!session)throw Error('Sign in to Garnish Farms');const res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json','apikey':key,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action})});const j=await res.json();if(!res.ok)throw Error(j.error||'Sensor read failed');return j}
function display(root,result){
 const devices=result.devices||[];
 const humid=devices.find(d=>/aerostream|humidif|h09/i.test(d.name)&&d.hasData);
 const controller=devices.find(d=>/growhub|e42|controller/i.test(d.name)&&d.hasData);
 const chosen=humid||controller||devices.find(d=>d.hasData);
 const r=chosen?.readings||{};
 const pick=(...keys)=>keys.map(k=>r[k]).find(v=>v!==null&&v!==undefined)??null;
 const type=chosen===humid?'humid':'controller';
 const t=type==='humid'?pick('pTemp','inTemp'):pick('pTemp','inTemp');
 const h=type==='humid'?pick('pHumi','inHumi'):pick('pHumi','inHumi');
 const v=type==='humid'?pick('pVpd','inVpd'):pick('pVpd','inVpd');
 const header=document.querySelector('.gf-header-climate');
 if(header){const line=header.querySelector('.gf-header-climate-readings'),updated=header.querySelector('.gf-header-climate-updated');if(line)line.textContent=chosen?.hasData?'🌡 '+metric(t,'temp')+'°F · 💧 '+metric(h,'humidity')+'% · VPD '+metric(v,'vpd')+' kPa':'AeroStream · No readings';if(updated)updated.textContent='Updated '+new Date(result.checkedAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});}
 if(!root)return;
 root.querySelector('.gf-climate-status').textContent=chosen?.hasData?'Readings received':'Connected · Awaiting readings';
 const vals=root.querySelectorAll('.gf-climate-metrics b');
 if(vals.length>=3){vals[0].textContent=metric(t,'temp')+' °F';vals[1].textContent=metric(h,'humidity')+' %';vals[2].textContent=metric(v,'vpd')+' kPa'}
 const footer=root.querySelector('.gf-climate-footer small');
 if(footer)footer.textContent=chosen?(chosen.name+' · Checked '+new Date(result.checkedAt).toLocaleTimeString()):'No sensor data returned';
}
async function start(){
 const root=document.querySelector('.gf-climate-strip');const header=document.querySelector('.gf-header-climate');if((!root&&!header)||!window.GF?.client)return;
 if(root)root.querySelector('.gf-climate-status').textContent='Checking sensors…';
 try{display(root,await read('read'))}catch(e){if(root){root.querySelector('.gf-climate-status').textContent='Sync pending';const foot=root.querySelector('.gf-climate-footer small');if(foot)foot.textContent=e.message}if(header){header.querySelector('.gf-header-climate-readings').textContent='Sensors unavailable';header.querySelector('.gf-header-climate-updated').textContent='Sync pending'}}
}
let busy=false;const refresh=async()=>{if(busy)return;busy=true;try{await start()}finally{busy=false}};
document.addEventListener('gf:dashboard-ready',refresh);
setInterval(()=>{if(!document.hidden)refresh()},120000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
window.addEventListener('pageshow',refresh);
const watch=new MutationObserver(()=>{if(document.querySelector('.gf-header-climate')){watch.disconnect();refresh()}});
watch.observe(document.documentElement,{childList:true,subtree:true});
if(document.querySelector('.gf-header-climate')){watch.disconnect();refresh()}
})();