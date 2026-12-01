/* Consistent per-container indicators from the shared Supabase snapshot. */
(()=>{'use strict';
 const statusFor=id=>(window.GF?.store?.current?.containers||[]).find(x=>String(x.itemId)===String(id))?.inventory_verification||'unverified';
 function indicator(status){
   const el=document.createElement('span');
   el.className=status==='verified'?'inventory-verified-dot':status==='flagged'?'gf-inventory-flag':'inventory-unverified-dot';
   el.setAttribute('role','img');
   el.setAttribute('aria-label',status==='verified'?'Inventory verified':status==='flagged'?'Inventory flagged for review':'Inventory not verified');
   el.title=status==='verified'?'Inventory verified':status==='flagged'?'Inventory flagged for review':'Inventory not verified';
   return el;
 }
 function refresh(){
   document.querySelectorAll('a[href]').forEach(a=>{
     let url;try{url=new URL(a.getAttribute('href'),location.href)}catch{return}
     if(url.searchParams.get('page')!=='container')return;
     const id=url.searchParams.get('id');
     if(!id||id.startsWith('legacy-'))return;
     const status=statusFor(id);
     if(a.classList.contains('btn'))return;
     const target=a.querySelector('.home-container-heading b,.strain-timeline-name b,b')||a;
     const existing=target.querySelector(':scope > .gf-inventory-indicator');
     if(existing)existing.remove();
     const dot=indicator(status);dot.classList.add('gf-inventory-indicator');
     target.prepend(dot);
   });

 }
 let queued=false;
 function schedule(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;observer.disconnect();refresh();observer.observe(document.body,{childList:true,subtree:true})})}
 const observer=new MutationObserver(schedule);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{refresh();observer.observe(document.body,{childList:true,subtree:true})});
 else{refresh();observer.observe(document.body,{childList:true,subtree:true})}

})();