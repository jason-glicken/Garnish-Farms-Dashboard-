/* Consistent per-container indicators from the shared Supabase snapshot. */
(()=>{'use strict';
 const statusFor=id=>(window.GF?.store?.current?.containers||[]).find(x=>String(x.itemId)===String(id))?.inventory_verification||'unverified';
 function indicator(status){
   const el=document.createElement('span');
   el.className=status==='verified'?'inventory-verified-dot':'gf-inventory-flag';
   el.setAttribute('role','img');
   el.setAttribute('aria-label',status==='verified'?'Inventory verified':'Inventory flagged for review');
   el.title=status==='verified'?'Inventory verified':'Inventory flagged for review';
   return el;
 }
 function refresh(){
   document.querySelectorAll('a[href]').forEach(a=>{
     let url;try{url=new URL(a.getAttribute('href'),location.href)}catch{return}
     if(url.searchParams.get('page')!=='container')return;
     const id=url.searchParams.get('id');
     if(!id||id.startsWith('legacy-'))return;
     const status=statusFor(id);
     const existing=a.previousElementSibling;
     if(existing?.classList.contains('gf-inventory-indicator'))existing.remove();
     if(status!=='verified'&&status!=='flagged')return;
     const dot=indicator(status);dot.classList.add('gf-inventory-indicator');
     a.before(dot);
   });
   // The record card originally displayed its dot beside the strain name.
   // The linked container ID is the canonical position for the indicator.
   document.querySelectorAll('.record-top h3 > .inventory-verified-dot').forEach(el=>el.remove());
 }
 let queued=false;
 function schedule(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;observer.disconnect();refresh();observer.observe(document.body,{childList:true,subtree:true})})}
 const observer=new MutationObserver(schedule);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{refresh();observer.observe(document.body,{childList:true,subtree:true})});
 else{refresh();observer.observe(document.body,{childList:true,subtree:true})}

})();