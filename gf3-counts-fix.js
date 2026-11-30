/* Garnish Farms: unified, mutually exclusive active production counts.
   No database mutations. Physical container lists remain unchanged. */
(()=>{'use strict';
 const P=window.GFProduction,U=window.GFUI;
 if(!P||!U)return;
 const oldHeader=U.header;
 P.counts=function(rows){
   const active=rows.filter(P.active);
   const ids=new Set(active.map(x=>String(x.parentId??x.batch_id??x.id)));
   const stageCounts={jars:0,bags:0,fruiting:0};
   for(const x of active){
     const stage=P.stage(x);
     if(stage==='Fruiting')stageCounts.fruiting++;
     else if(stage==='Bulk Substrate')stageCounts.bags++;
     else stageCounts.jars++;
   }
   return {batches:ids.size,...stageCounts,active:active.length,total:rows.length};
 };
 U.header=function(data){
   const activeParentIds=new Set(data.containers.filter(P.active).map(x=>String(x.parentId??x.batch_id??x.id)));
   const headerData={...data,parents:data.parents.filter(p=>activeParentIds.has(String(p.id)))};
   return oldHeader(headerData);
 };
})();