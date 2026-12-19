/* Shared persistence boundary. All views consume this one normalized snapshot. */
(() => {
'use strict';
const SUPABASE_URL='https://odtalucpwmxcydxbypke.supabase.co';
const SUPABASE_KEY='sb_publishable_FjnWmIJaLHxxf0nIOB1SSQ_gOMJxbrm';
const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const q=()=>client;
async function rows(table,order,ascending=false){let r=q().from(table).select('*');if(order)r=r.order(order,{ascending});const {data,error}=await r;if(error)throw error;return data||[]}
function normalizeSnapshot(parents,items,harvests,cultures){
 const parentById=new Map(parents.map(p=>[String(p.id),p])),groups=new Map();
 for(const item of items){const k=String(item.batch_id);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(item)}
 const containers=[];
 for(const item of items){const p=parentById.get(String(item.batch_id))||{},siblings=groups.get(String(item.batch_id))||[item];
  containers.push({...p,...item,recordType:'container',itemId:item.id,parentId:p.id??item.batch_id,parentBatchId:p.batch_id||item.container_id||'',parentLabel:p.batch_id||item.container_id||'',unitIndex:[...siblings].sort((a,b)=>Number(String(a.container_id).match(/-(\d+)$/)?.[1])-Number(String(b.container_id).match(/-(\d+)$/)?.[1])).findIndex(x=>x.id===item.id)+1,unitTotal:Math.max(Number(p.quantity)||0,siblings.length),activeUnitTotal:siblings.filter(v=>window.GFProduction.active(v)).length,isLegacy:false})}
 for(const p of parents){if(!groups.has(String(p.id))){const n=Math.max(1,Number(p.quantity)||1);for(let i=1;i<=n;i++)containers.push({...p,recordType:'legacy',itemId:null,parentId:p.id,parentBatchId:p.batch_id,parentLabel:p.batch_id,container_id:n>1?`${p.batch_id}-${i}`:p.batch_id,unitIndex:i,unitTotal:n,isLegacy:true})}}
 return {parents,items,containers,harvests,cultures,loadedAt:new Date().toISOString()};
}
const auth={
 session:async()=>{const {data,error}=await client.auth.getSession();if(error)throw error;return data.session},
 signIn:(email,password)=>client.auth.signInWithPassword({email,password}),
 signOut:()=>client.auth.signOut(),
 onChange:fn=>client.auth.onAuthStateChange(fn)
};
let snapshot=null,loading=null;
const store={
 get current(){return snapshot},
 async refresh(force=false){if(snapshot&&!force)return snapshot;if(loading)return loading;loading=(async()=>{const [p,i,h,c]=await Promise.all([rows('batches','created_at'),rows('batch_items','created_at'),rows('harvests','harvest_date'),rows('cultures','created_at')]);snapshot=normalizeSnapshot(p,i,h,c);
 // Recover legacy device verification without deleting unconfirmed records.
 try{
   const key='gf-inventory-check';
   const local=JSON.parse(localStorage.getItem(key)||'{}');
   const pending=i.filter(item=>item.inventory_verification==='unverified'&&['verified','flagged'].includes(local[String(item.id)]));
   if(pending.length){
     const results=await Promise.allSettled(pending.map(item=>q().from('batch_items').update({inventory_verification:local[String(item.id)]}).eq('id',item.id).eq('inventory_verification','unverified').select('id,inventory_verification')));
     const fresh=await rows('batch_items','created_at');
     snapshot=normalizeSnapshot(p,fresh,h,c);
     const confirmed=new Map(fresh.map(item=>[String(item.id),item.inventory_verification]));
     const remaining=JSON.parse(localStorage.getItem(key)||'{}');
     for(const item of pending){
       const id=String(item.id);
       if(confirmed.get(id)===local[id]&&remaining[id]===local[id])delete remaining[id];
     }
     localStorage.setItem(key,JSON.stringify(remaining));
     if(results.some(r=>r.status==='rejected'||r.value?.error)||pending.some(item=>confirmed.get(String(item.id))!==local[String(item.id)]))console.warn('Some local inventory verifications remain pending.');
   }
 }catch(e){console.warn('Local verification import was skipped',e)}
 return snapshot})();try{return await loading}finally{loading=null}},
 invalidate(){snapshot=null},
 async createBatch(payload,count,verifyOnCreate=false){
  const existing=await rows('batch_items');
  const prefix=payload.batch_id+'-';
  const offset=existing.reduce((max,item)=>{const id=String(item.container_id||'');const suffix=id.startsWith(prefix)?id.slice(prefix.length):'';return /^\d+$/.test(suffix)?Math.max(max,Number(suffix)):max},0);
  const {data:p,error}=await q().from('batches').insert([payload]).select().single();if(error)throw error;
  const newItems=Array.from({length:count},(_,i)=>({batch_id:p.id,container_id:`${payload.batch_id}-${offset+i+1}`,strain:payload.strain,date:payload.date,stage:'Grain Spawn',status:'Active',container:payload.container||'Jar',substrate:payload.substrate||null,notes:payload.notes||null,source_culture_id:payload.source_culture_id||null,grain_started_on:payload.date,current_stage_started_on:payload.date,target_days:payload.target_days||{...window.GFProduction.defaults},stage_history:[],inventory_verification:verifyOnCreate?'verified':'unverified'}));
  const ins=await q().from('batch_items').insert(newItems);if(ins.error){await q().from('batches').delete().eq('id',p.id);throw ins.error}this.invalidate();return p;
 },
 async deleteContainer(id){const snap=await this.refresh(true),x=snap.containers.find(v=>String(v.itemId)===String(id));if(!x||x.isLegacy)throw Error('Individual record required');if(snap.harvests.some(h=>String(h.batch_pk)===String(x.parentId)||h.batch_id===x.parentBatchId))throw Error('Batch has harvest history; archive instead.');if(snap.items.filter(v=>String(v.batch_id)===String(x.parentId)).length<=1)throw Error('Last container in batch: archive instead to preserve parent history and prevent legacy placeholders.');const {data,error}=await q().from('batch_items').delete().eq('id',id).select('id').single();if(error)throw error;this.invalidate();return data},
 async updateContainer(id,patch){const {data,error}=await q().from('batch_items').update({...patch,updated_at:new Date().toISOString()}).eq('id',id).select().single();if(error)throw error;this.invalidate();return data},
 async recordHarvest(item,{date,weight,flush,notes}){const {error}=await q().from('harvests').insert([{batch_pk:item.parentId,batch_id:item.parentBatchId||item.batch_id,strain:item.strain,harvest_date:date,flush_number:flush,weight_lbs:weight,notes}]);if(error)throw error;this.invalidate();return true},
 async addCulture(row){return (await this.addCultures([row]))[0]},
 async addCultures(records){const {data,error}=await q().from('cultures').insert(records).select();if(error)throw error;this.invalidate();return data}
};
window.GF={client,auth,store};
})();
