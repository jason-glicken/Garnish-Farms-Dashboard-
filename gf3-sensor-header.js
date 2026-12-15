/* Reuse the existing Garnish Farms header without altering sensor history. */
(()=>{'use strict';
async function init(){
 const host=document.querySelector('#gf-header');if(!host||!window.GFUI||!window.GF?.store)return;
 try{const data=await GF.store.refresh();GFUI.header(data);document.dispatchEvent(new Event('gf:dashboard-ready'));}
 catch(error){console.error('Sensor header could not load',error);host.innerHTML='<div class="notice"><a href="index.html">Garnish Farms dashboard</a> · Header unavailable</div>';}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
