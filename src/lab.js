function previewPlan(){
 const key=$('strategy').value;
 const p=Forecast.preview(s,key);
 text('planDetail',p.description+' '+(p.error||(!p.cost?'No cost.':p.cost>0?p.cost+' credits.':'Gain '+(-p.cost)+' credits.')));
 if(!controller)$('forecast').disabled=!!p.error;
}
function checkTrial(){
 const changed=version!==trialVersion,empty=forecastResult.setup.intervention==='none';
 $('applyForecast').disabled=changed||empty||!!controller;
 text('applyNote',empty?'Control run. Both copies use the same inputs.':changed?'The live world has changed. Run a new comparison before applying.':'Applies only the starting intervention. Your world stays at its current tick.');
}
function showTrial(){
 const r=forecastResult,config=r.setup;
 $('forecastResult').hidden=false;
 text('resultTitle',config.years+'-year outcome');
 text('resultNote',Forecast.options[config.intervention]+' · Seed '+config.seed+' · From tick '+config.initial_tick+(config.shock_tick!==''?' · Shock at tick '+config.shock_tick:'')+'. '+r.description);
 const a=r.base.at(-1),b=r.trial.at(-1);
 const num=(x,k)=>x.toFixed(['fish'].includes(k)?0:k==='temperature'?2:1);
 $('outcomes').innerHTML='<table><thead><tr><th>Indicator</th><th>Base</th><th>Trial</th><th>Change</th></tr></thead><tbody>'+Object.entries(names).map(([k,label])=>{
  const unit=({temperature:' °C',carbon:' t',budget:'',fish:''})[k]??' %';
  const d=Number(num(b[k]-a[k],k)), high=['pollution','risk','temperature'].includes(k)?-d:d;
  return `<tr><td>${label}${unit}</td><td>${num(a[k],k)}</td><td>${num(b[k],k)}</td><td class="${high>0?'good':high<0?'bad':''}">${d>0?'+':''}${num(d,k)}</td></tr>`
 }).join('')+'</tbody></table><p>Changes use unrounded scores. Percentage differences are in points. This is one simulated run.</p>';
 checkTrial();drawCharts();
}
async function runTrial(){
 if(controller){controller.abort();return}
 pause(true);const key=$('strategy').value,years=+$('horizon').value,stress=$('shock').checked,at=version;
 controller=new AbortController();$('rank').disabled=true;
 for(const id of ['strategy','shock','horizon'])$(id).disabled=true;
 $('forecastResult').hidden=true;forecastResult=null;
 try{
  const result=await Forecast.run(s,{key,years,stress,signal:controller.signal,onProgress:v=>text('forecast','Cancel · '+pct(v*100))});
  forecastResult=result;trialVersion=at;showTrial();
 }catch(err){toast(err.name==='AbortError'?'Comparison cancelled.':err.message,err.name!=='AbortError')}
 finally{
  controller=null;$('rank').disabled=false;for(const id of ['strategy','shock','horizon'])$(id).disabled=false;
  $('forecast').innerHTML=icon('flask')+'Run comparison';previewPlan();if(forecastResult)checkTrial()
 }
}
async function rankOptions(){
 if(controller){controller.abort();return}
 pause(true);
 const at=version,source=Eco.parse(Eco.snapshot(s)),years=+$('horizon').value,stress=$('shock').checked,goal=$('objective').value;
 const keys=Object.keys(Forecast.options).filter(k=>!Forecast.preview(source,k).error);
 const higher=!['risk','pollution'].includes(goal),runs=[];
 controller=new AbortController();
 $('forecast').disabled=true;
 $('rankList').replaceChildren();
 for(const k of ['strategy','horizon','shock','objective','applyForecast'])$(k).disabled=true;
 try{
   for(const key of keys){
    const r=await Forecast.run(source,{key,years,stress,signal:controller.signal,onProgress:f=>text('rank','Cancel · '+pct((runs.length+f)*100/keys.length))});
    const delta=r.trial.at(-1)[goal]-r.base.at(-1)[goal];
    runs.push({key,r,delta});
   }
   runs.sort((a,b)=>(higher?b.delta-a.delta:a.delta-b.delta)||a.r.cost-b.r.cost);
   const list=$('rankList');
   list.innerHTML='<p>'+runs.length+' options · '+years+' years · Tick '+source.tick+'<br>'+names[goal]+' change in points. '+(higher?'Higher':'Lower')+' is better. Select a row for details.</p>';
   const more=document.createElement('details');more.innerHTML='<summary>Show all outcomes</summary>';
   runs.forEach(({key,r,delta},index)=>{
    const el=document.createElement('button');
    const label=Object.hasOwn(source.policies,key)?(source.policies[key]?'Disable ':'Enable ')+Forecast.options[key].toLowerCase():Forecast.options[key];
    const amount=Number(delta.toFixed(2));
    el.innerHTML=label+'<span>'+(amount>0?'+':'')+amount.toFixed(2)+'</span>';
    el.onclick=()=>{
     if(controller)return;
     forecastResult=r;trialVersion=at;$('strategy').value=key;$('duelMetric').value=goal;
     previewPlan();showTrial();$('forecastResult').scrollIntoView({block:'nearest'});
     if(innerWidth>860)$('panel').scrollTop=$('forecastResult').getBoundingClientRect().top-$('panel').getBoundingClientRect().top+$('panel').scrollTop-12;
    };
    (index<3?list:more).append(el);
   });
   if(runs.length>3)list.append(more);
 }catch(err){toast(err.name==='AbortError'?'Ranking cancelled.':err.message,err.name!=='AbortError')}
 finally{
   controller=null;text('rank','Rank interventions');
   for(const k of ['strategy','horizon','shock','objective','forecast'])$(k).disabled=false;
   previewPlan();if(forecastResult)checkTrial();
 }
}
function bindLab(){
 $('objective').innerHTML=options(Object.fromEntries(['resilience','bio','air','water','services','pollution','risk','connectivity'].map(k=>[k,names[k]])));
 $('objective').onchange=()=>$('rankList').replaceChildren();
 on('rank',rankOptions);
 for(const id of ['strategy','shock','horizon'])$(id).onchange=()=>{if(id!=='strategy')$('rankList').replaceChildren();forecastResult=null;$('forecastResult').hidden=true;previewPlan()};
 $('duelMetric').onchange=drawCharts;on('forecast',runTrial);
 on('csvDuel',()=>file(Forecast.csv(forecastResult),'comparison.csv','text/csv'));
 on('applyForecast',()=>{
  if(trialVersion!==version||!forecastResult)return;
  const old=Eco.snapshot(s),err=Forecast.apply(s,forecastResult.setup.intervention);
  if(err)return toast(err,true);
  checkpoint(old);lightUp(old);changed();toast('Intervention applied. Resume when ready.');
 });
}
const saveKey='eco-world.local.v3';
function dialog(title,html){
 text('modalTitle',title);$('body').innerHTML=html;$('modal').showModal();$('modal').scrollTop=0;clock=0;
}
function guide(policyOnly){
 const policyInfo=Object.values(policies).map(([label,,desc])=>`<p><b>${label}</b> · ${desc}</p>`).join('');
 if(policyOnly)return dialog('Policies',policyInfo);
 dialog('Field guide',`
 <p>Paint on the map to shape the river valley. Watch the five indicators and keep an eye on your budget. Each model year lasts 24 ticks.</p>
 <h3>Try an experiment</h3>
 <p>Open Lab and compare the energy transition with the current world. The simulation pauses while two copies run. Rank options by goal to compare eligible actions and the unchanged control. Add a shared shock to test recovery. You can apply the starting action once, or resume without changing anything.</p>
 <h3>Manage the landscape</h3>
 <p>Each forest tile represents 12 equivalent trees and each restored tile represents 6. Use the plus and minus controls to select a suitable site automatically. Even columns in the model use wind and odd columns use solar.</p>
 <p>Inspect a tile to see local conditions. Trees cost 2 credits, wetlands 5, renewables 6, cleanup 4 and native restoration or water 3. Factories and erasing are free. A corridor costs 18 and rewilding costs 22. A stroke only charges for tiles that change or receive cleanup.</p>
 <p>Houses, footpaths and the bridge are scenery. Fish and flying wildlife represent the population at a limited visual density. The map layer menu includes a grid, heat maps, motion settings, a minimap and PNG export.</p>
 <details><summary>Policies and budget</summary>${policyInfo}<p>Income rises with services. Factories lower income. Switching scenarios keeps your current world. Coastal floodplain can convert shoreline tiles. Use World setup in Lab for a fresh start. Classic coastline restores the original terrain pattern and starts without industry or renewables.</p></details>
 <details><summary>Model and units</summary>
 <p>This is a teaching simulation. Coefficients and units are illustrative. Scores are not calibrated measurements or ecological forecasts. Guild values are abundance indices. The web shows conceptual links. Apex bars use a sevenfold display scale.</p>
 <p>Connectivity weights the share of habitat with an adjacent habitat tile at 70% and the largest patch share at 30%. Patches use eight neighbouring cells. Services average carbon, flood protection, food, cooling and pollination.</p>
 <p>Tipping risk combines resilience deficit, pollution, warming, recovery lag, recent variance and fire risk. The eco-planner uses a priority score to select an affordable action. Natural disturbances and development depend on the scenario, tick, seed and current state.</p>
 <p>Comparison runs share time-indexed random draws. Event outcomes can diverge as conditions change. History retains 720 samples and the event log keeps 100 entries. An original snapshot imports with a new history, updated derived scores and seed 4281.</p></details>
 <h3>Navigation</h3>
 <p>Wheel or pinch to zoom. Use the hand tool or right-drag to pan. Click the zoom value to recenter. Undo rewinds to the last intervention and pauses. Save a JSON file to move worlds between browsers.</p>
 <table><tbody>
 <tr><td>Pause or resume</td><td>Space</td></tr><tr><td>Single tick</td><td>.</td></tr><tr><td>Choose a brush</td><td>1–9</td></tr><tr><td>Inspect or pan</td><td>I / H</td></tr><tr><td>Move cursor and apply</td><td>Arrows / Enter</td></tr><tr><td>Zoom or recenter</td><td>+ / − / 0</td></tr><tr><td>Focus the map</td><td>F</td></tr><tr><td>Undo or redo</td><td>Ctrl Z / Ctrl Y</td></tr><tr><td>Open this guide</td><td>?</td></tr>
 </tbody></table>`)
}
function filesDialog(){
 let local=null,allowed=true;
 try{local=localStorage.getItem(saveKey)}catch{allowed=false}
 dialog('Save & load',`
 <p>Year ${yr(s.tick)} · Seed ${s.seed} · ${Eco.scenarios[s.scenario]}</p>
 <div class="two"><button class="primary" id="jsonSave">Download JSON</button><button class="sub" id="jsonOpen">Open JSON</button></div>
 <input type="file" hidden accept=".json,application/json" id="jsonFile">
 <h3>Browser checkpoint</h3>
 <p id="slot">${allowed?'One save slot on this device. Saving replaces the previous checkpoint.':'Local storage is unavailable here. Use JSON instead.'}</p>
 <div class="two"><button class="mint" id="localSave">Save locally</button><button class="sub" id="localOpen">Load checkpoint</button></div>
 <h3>Snapshot text</h3><p>Export the current snapshot or paste an original or new save.</p>
 <textarea id="snapshotBox" spellcheck="false" aria-label="Snapshot JSON" placeholder="Paste snapshot JSON"></textarea>
 <div class="two"><button class="sub" id="export">Export</button><button class="sub" id="import">Import</button></div>
 <div id="dialogMsg" role="status"></div>
 <button id="resetWorld" class="sub wide">${icon('reset')}Reset to balanced world</button>`);
 function message(v,bad=false){$('dialogMsg').classList.toggle('bad',bad);text('dialogMsg',v)}
 function load(raw){try{const next=Eco.parse(raw);$('modal').close();loadState(next,'World loaded. Undo restores the previous world.')}catch(err){message(err.message,true)}}
 function refreshSlot(){
  $('localSave').disabled=!allowed;$('localOpen').disabled=!local;
  if(local){try{let world=Eco.parse(local);text('slot','Year '+yr(world.tick)+' · Seed '+world.seed+' · '+Eco.scenarios[world.scenario]+'. Saving again replaces this checkpoint.')}catch{message('Checkpoint unreadable. You can save a replacement.',true)}}
 }
 refreshSlot();
 on('jsonSave',()=>file(Eco.snapshot(s),'world.json','application/json'));
 on('jsonOpen',()=>$('jsonFile').click());
 $('jsonFile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  if(f.size>3000000)return message('Snapshot exceeds 3 MB.',true);
  try{const raw=await f.text();if($('modal').open&&$('jsonFile')===e.target)load(raw)}catch{message('Unable to read this file.',true)}
 };
 on('localSave',()=>{try{const value=Eco.snapshot(s);localStorage.setItem(saveKey,value);local=value;refreshSlot();message('Checkpoint saved.')}catch{message('Storage unavailable. Download JSON instead.',true)}});
 on('localOpen',()=>load(local));on('export',()=>{$('snapshotBox').value=Eco.snapshot(s);$('snapshotBox').select();message('Snapshot selected. Copy it to keep a text version.')});
 on('import',()=>load($('snapshotBox').value));on('resetWorld',()=>{$('modal').close();loadState(Eco.create(),'Balanced world restored.')})
}
function bindFiles(){
 on('help',()=>guide(false));on('policyGuide',()=>guide(true));on('saves',filesDialog);on('close',()=>$('modal').close());
 $('modal').onclick=e=>{if(e.target===$('modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}};
}

