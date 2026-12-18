(()=>{'use strict';
const U=GFUI,P=GFProduction,E=U.esc;
const stages=['Alcohol extraction','Water extraction','Blending','Bottling','Completed'];
const table='tincture_batches';
const today=()=>P.today();
const add=(d,n)=>P.add(d,n);
const fmt=d=>d?P.fmt(d):'—';
const days=(d,end=today())=>Math.max(0,Math.round((Date.parse(end)-Date.parse(d))/86400000));
const num=(f,k)=>f.get(k)===''||f.get(k)===null?null:Number(f.get(k));
const field=(label,name,type='text',value='',attrs='')=>'<label class="field">'+E(label)+'<input name="'+name+'" type="'+type+'" value="'+E(value??'')+'" '+attrs+'></label>';
const select=(label,name,opts)=>'<label class="field">'+E(label)+'<select name="'+name+'">'+opts+'</select></label>';
const option=(v,l=v)=>'<option value="'+E(v)+'">'+E(l)+'</option>';
const notes=(name='notes',value='')=>'<label class="field">Notes<textarea name="'+name+'" rows="3">'+E(value)+'</textarea></label>';
const quantity=(label,key,value='',attrs='')=>field(label,key,'number',value,'min="0" step="any" '+attrs);
const btn=(text)=>'<button class="btn primary" type="submit">'+E(text)+'</button>';
const wrap=(fields,button)=>'<div class="form-grid">'+fields+'</div><div class="form-actions">'+btn(button)+' <span role="status" class="muted"></span></div>';
const stageFields=[
 b=>quantity('Recovered alcohol extract (mL)','alcohol_recovered_ml',b.alcohol_recovered_ml,'required'),
 b=>quantity('Water used (mL)','water_input_ml',b.water_input_ml,'required')+quantity('Recovered water extract (mL)','water_recovered_ml',b.water_recovered_ml,'required'),
 b=>quantity('Final blended volume (mL)','blended_ml',b.blended_ml,'required'),
 b=>field('Bottle size (mL)','bottle_ml','number',b.bottle_ml??30,'min="0.01" step="any" required')+field('Bottles produced','bottles_produced','number',b.bottles_produced??'','min="0" step="1" required')
];
const harvestLabel=h=>[h.batch_id,h.strain,fmt(h.harvest_date),'Flush '+(h.flush_number||1),Number(h.weight_lbs||0).toFixed(2)+' lb'].join(' · ');
function createForm(data){
 const strains=[...new Set(["Lion's Mane","Pink Lion's Mane","Reishi","Shiitake","Maitake","Blue Oyster","Pink Oyster","Yellow Oyster","Chestnut","Pioppino",...data.harvests.map(h=>h.strain).filter(x=>x&&!/golden teacher/i.test(x))])];
 return '<form id="tincture-create" class="form-card">'+wrap(
 select('Strain','strain',strains.map(x=>option(x)).join(''))+
 field('Tincture batch ID','batch_code','text','','required maxlength="80"')+
 select('Source harvest','harvest_id',option('','Not linked / other source'))+
 field('Dried mushroom weight (g)','dried_grams','number','','min="0.01" step="any" required')+
 field('Alcohol volume (mL)','alcohol_ml','number','','min="0.01" step="any" required')+
 field('Alcohol strength (% ABV)','alcohol_abv','number','','min="0.01" max="100" step="any" required')+
 field('Alcohol extraction start date','started_on','date',today(),'required max="'+today()+'"')+
 field('Alcohol extraction target (days)','soak_days','number',42,'min="1" max="365" step="1" required')+
 '<p class="muted" data-soak-due></p>'+notes(),'Create tincture batch')+'</form>';
}
function info(b){
 const values=[['Source harvest',b.harvest_label||'Not linked'],['Dried mushrooms',b.dried_grams+' g'],['Alcohol charged',b.alcohol_ml+' mL · '+b.alcohol_abv+'% ABV'],['Alcohol target',b.soak_days+' days'],['Alcohol start',fmt(b.started_on)],['Alcohol recovered',b.alcohol_recovered_ml==null?'—':b.alcohol_recovered_ml+' mL'],['Water used',b.water_input_ml==null?'—':b.water_input_ml+' mL'],['Water recovered',b.water_recovered_ml==null?'—':b.water_recovered_ml+' mL'],['Blended volume',b.blended_ml==null?'—':b.blended_ml+' mL']];
 if(b.bottles_produced!=null)values.push(['Bottle yield',b.bottles_produced+' × '+b.bottle_ml+' mL'],['Bottles on hand',b.bottles_remaining]);
 if(b.completed_on)values.push(['Completed',fmt(b.completed_on)]);
 return '<div class="table-wrap"><table><tbody>'+values.map(([k,v])=>'<tr><th>'+E(k)+'</th><td>'+E(v)+'</td></tr>').join('')+'</tbody></table></div>';
}
function history(b){return '<ol>'+ (b.stage_history||[]).map(h=>'<li><b>'+E(h.stage)+'</b> · '+E(fmt(h.date))+(h.notes?' — '+E(h.notes):'')+'</li>').join('')+'</ol>';}
function card(b){
 const i=stages.indexOf(b.stage),done=i===4,late=b.next_due&&b.next_due<today();
 const track='<div class="form-grid" style="margin:12px 0">'+stages.map((s,j)=>'<span style="padding:7px;border-radius:6px;background:'+(j<i?'#dcfce7':j===i?'#dbeafe':'#f1f5f9')+';color:#1f2937;font-size:.82rem">'+(j<i?'✓ ':j===i?'● ':'')+E(s)+'</span>').join('')+'</div>';
 const finish=done?'':'<form class="form-card" data-tincture-action="advance" data-id="'+E(b.id)+'"><h4>Finish '+E(b.stage)+'</h4>'+wrap(stageFields[i](b)+field('Actual transition date','date','date',today(),'required min="'+b.stage_started_on+'" max="'+today()+'"')+(i<3?field('Next stage target date (optional)','next_due','date',''):'')+notes('event_notes'),'Move to '+stages[i+1])+'</form>';
 const edit=done?'<form class="form-card" data-tincture-action="stock" data-id="'+E(b.id)+'">'+wrap(field('Bottles remaining','bottles_remaining','number',b.bottles_remaining,'required min="0" max="'+b.bottles_produced+'" step="1"')+notes('notes',b.notes),'Update inventory')+'</form>':'<form class="form-card" data-tincture-action="edit" data-id="'+E(b.id)+'">'+wrap((i===0?field('Alcohol target (days)','soak_days','number',b.soak_days,'required min="1" max="365" step="1"'):field('Next target date','next_due','date',b.next_due??'','min="'+b.stage_started_on+'"'))+notes('notes',b.notes),'Save target and notes')+'</form>';
 return '<details class="culture-card" style="'+U.strainStyle(b.strain)+';border-left:5px solid var(--strain-color);background:var(--strain-bg)"><summary><strong>'+E(b.batch_code)+'</strong><span>'+E(b.strain)+'</span><span>'+E(b.stage)+(done?' · '+E(b.bottles_remaining)+' on hand':' · Day '+days(b.stage_started_on))+'</span><small>'+ (done?fmt(b.completed_on):b.next_due?(late?'Overdue · ':'Target · ')+fmt(b.next_due):'No target date')+'</small></summary>'+track+(!done&&i===0?'<progress style="width:100%" max="'+b.soak_days+'" value="'+Math.min(b.soak_days,days(b.started_on))+'"></progress><p class="muted">Day '+days(b.started_on)+' of '+b.soak_days+' · Target '+fmt(b.next_due)+'</p>':'')+info(b)+'<h4>Stage history</h4>'+history(b)+finish+edit+'</details>';
}
async function getRows(){const {data,error}=await GF.client.from(table).select('*').order('started_on',{ascending:false});if(error)throw error;return data||[];}
function render(rows,data){
 const active=rows.filter(b=>b.stage!=='Completed'),complete=rows.filter(b=>b.stage==='Completed');
 const count=complete.reduce((n,b)=>n+Number(b.bottles_remaining||0),0),produced=complete.reduce((n,b)=>n+Number(b.bottles_produced||0),0);
 const due=active.filter(b=>b.next_due&&b.next_due<=add(today(),7)).sort((a,b)=>a.next_due.localeCompare(b.next_due));
 const list=due.map(b=>'<div class="forecast-row"><span><b>'+E(b.batch_code)+'</b><small>'+E(b.stage)+' · '+(b.next_due<today()?'Overdue':b.next_due===today()?'Due today':'Due soon')+'</small></span><strong>'+fmt(b.next_due)+'</strong></div>').join('');
 return '<div class="stats">'+[['Active batches',active.length],['Due within 7 days',due.length],['Completed batches',complete.length],['Bottles on hand',count],['Bottles produced',produced]].map(([k,v])=>'<div class="stat"><b>'+v+'</b><span>'+k+'</span></div>').join('')+'</div>'+U.panel('Upcoming tasks',list||'<p class="muted">No tasks due within seven days.</p>')+U.panel('Active tincture batches',active.length?'<div class="culture-cards">'+active.map(card).join('')+'</div>':'<p class="muted">No active batches.</p>')+U.panel('Create Tincture Batch',createForm(data))+U.panel('Completed history & bottle inventory',complete.length?'<div class="culture-cards">'+complete.map(card).join('')+'</div>':'<p class="muted">No completed batches.</p>');
}
async function mount(data){
 const host=document.querySelector('#tincture-workspace');if(!host)return;
 try{
 const rows=await getRows();if(!host.isConnected)return;
 host.innerHTML=render(rows,data);
 const form=host.querySelector('#tincture-create'),f=form.elements;
 const sync=()=>{
 const strain=f.strain.value,prior=f.harvest_id.value;
 f.harvest_id.innerHTML=option('','Not linked / other source')+data.harvests.filter(h=>h.strain===strain).map(h=>option(h.id,harvestLabel(h))).join('');
 if([...f.harvest_id.options].some(o=>o.value===prior))f.harvest_id.value=prior;
 const d=f.started_on.value,code=({'Lion\'s Mane':'LM','Pink Lion\'s Mane':'PLM','Reishi':'RE','Shiitake':'SH','Maitake':'MA','Blue Oyster':'BO','Pink Oyster':'PO','Yellow Oyster':'YO','Chestnut':'CH','Pioppino':'PI'}[strain]||strain.split(' ').map(s=>s[0]).join('').toUpperCase());
 if(d){const base=code+'-T-'+d.slice(5,7)+d.slice(8,10)+d.slice(2,4);let n=1;while(rows.some(b=>b.batch_code===base+'-'+n))n++;f.batch_code.value=base+'-'+n;}
 syncDue();};
 const syncDue=()=>{const n=Number(f.soak_days.value);form.querySelector('[data-soak-due]').textContent=f.started_on.value&&n>0?'Target date: '+fmt(add(f.started_on.value,n)):'';};
 f.strain.onchange=sync;f.started_on.onchange=sync;f.soak_days.oninput=syncDue;sync();
 function bind(form,action){form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button'),status=form.querySelector('[role=status]');if(button.disabled)return;button.disabled=true;status.textContent='Saving…';try{await action(new FormData(form));status.textContent='Saved';await mount(data);}catch(err){status.textContent='Could not save: '+err.message;button.disabled=false;}};}
 bind(form,async f=>{
 const harvest=data.harvests.find(h=>String(h.id)===f.get('harvest_id')&&h.strain===f.get('strain'));
 if(f.get('harvest_id')&&!harvest)throw Error('Select a matching harvest.');
 const start=f.get('started_on'),soak=num(f,'soak_days');
 const row={batch_code:String(f.get('batch_code')).trim(),strain:f.get('strain'),harvest_id:harvest?.id??null,harvest_label:harvest?harvestLabel(harvest):null,dried_grams:num(f,'dried_grams'),alcohol_ml:num(f,'alcohol_ml'),alcohol_abv:num(f,'alcohol_abv'),started_on:start,soak_days:soak,stage:stages[0],stage_started_on:start,next_due:add(start,soak),stage_history:[{stage:stages[0],date:start}],notes:f.get('notes')||''};
 if(!row.batch_code)throw Error('Enter a batch ID.');
 const {error}=await GF.client.from(table).insert(row).select('id').single();if(error)throw error;
 });
 host.querySelectorAll('[data-tincture-action]').forEach(form=>bind(form,async f=>{
 const b=rows.find(r=>r.id===form.dataset.id);if(!b)throw Error('Batch not found.');
 const action=form.dataset.tinctureAction,i=stages.indexOf(b.stage);let patch;
 if(action==='stock'){patch={bottles_remaining:num(f,'bottles_remaining'),notes:f.get('notes')||''};}
 else if(action==='edit'){patch={notes:f.get('notes')||''};if(i===0){patch.soak_days=num(f,'soak_days');patch.next_due=add(b.started_on,patch.soak_days);}else patch.next_due=f.get('next_due')||null;}
 else {const date=f.get('date'),next=stages[i+1],target=f.get('next_due')||null;if(!next||date<b.stage_started_on||date>today()||target&&target<date)throw Error('Check transition and target dates.');
 patch={stage:next,stage_started_on:date,next_due:target,stage_history:[...(b.stage_history||[]),{stage:next,date,notes:f.get('event_notes')||''}]};
 for(const k of ['alcohol_recovered_ml','water_input_ml','water_recovered_ml','blended_ml','bottle_ml','bottles_produced'])if(f.has(k))patch[k]=num(f,k);
 if(next==='Completed'){patch.completed_on=date;patch.bottles_remaining=patch.bottles_produced;patch.next_due=null;}
 }
 patch.updated_at=new Date().toISOString();
 const {error}=await GF.client.from(table).update(patch).eq('id',b.id).eq('updated_at',b.updated_at).select('id').single();if(error)throw error;
 }));
 }catch(err){if(host.isConnected)host.innerHTML='<div class="empty error-box"><b>Unable to load tinctures</b><p>'+E(err.message)+'</p></div>';}
}
window.GFTinctures={mount,page:()=>U.title('Tinctures','Production · Batch tracking')+'<p><a class="btn outline" href="'+U.href('home')+'">Back to dashboard</a></p><div id="tincture-workspace"><p class="muted">Loading tincture batches…</p></div>'};
})();