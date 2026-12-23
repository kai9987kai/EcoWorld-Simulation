const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)];
const text=(id,v)=>{const e=$(id);if(e.textContent!==String(v))e.textContent=v};
const on=(id,f)=>$(id).onclick=f;
const fmt=x=>Math.round(x).toLocaleString('en-GB'),pct=x=>Math.round(x)+'%',yr=t=>(t/24).toFixed(1);
const buttons=(elements,test)=>elements.forEach(e=>e.setAttribute('aria-pressed',test(e)?'true':'false'));
const options=o=>Object.entries(o).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
const tiles=pairs=>pairs.map(([k,v])=>`<div class="tile"><small>${k}</small><b>${v}</b></div>`).join('');
const meters=rows=>rows.map(([name,v,color,label])=>`<div class="meter" style="--tint:${color}"><span>${name}</span><div class="rail"><span style="width:${Math.max(0,Math.min(v,100))}%"></span></div><b>${label??pct(v)}</b></div>`).join('');
const metrics=[['airQuality','Air quality','wind','#0e9b8d'],['waterQuality','Water quality','drop','#308ee5'],['biodiversity','Biodiversity','butterfly','#57a934'],['resilience','Resilience','shield','#8a66d4'],['serviceIndex','Services','sprout','#db922a']];
const resources=[
 ['Trees','Trees','tree','forestSize','Forest equivalents • 12 per forest tile, 6 per restored tile'],
 ['Factories','Factory','factory','factoryCount','Industrial sites generate emissions and runoff'],
 ['Fish','Fish','fish','fishCount','Population out of 220'],
 ['Wetlands','Wetland','wetland','wetlandCount','Filter water and buffer storms'],
 ['Renewables','Renewable','renewable','renewableCount','Solar panels and wind turbines'],
 ['Cleanup drones','CleanupDrone','cleanup','cleanupDrones','Up to 18 active drones']
];
const policies={
 filters:['Factory filters','wind','Reduce airborne emissions and local pollution from industry.'],
 carbonTax:['Carbon price','coins','Lower emissions and slow new industrial development.'],
 protectedHabitat:['Protected habitat','shield','Protect green and water tiles from factories and support native species.'],
 citizenScience:['Citizen science','heart','Increase budget income and collect a one-time 20-credit grant.']
};
paths.coins='M5 6a7 3 0 1 0 14 0 7 3 0 1 0-14 0M5 6v12a7 3 0 1 0 14 0V6M5 10a7 3 0 1 0 14 0M5 14a7 3 0 1 0 14 0';
const toolsList={inspect:'Inspect',tree:'Trees',wetland:'Wetland',factory:'Factory',renewable:'Energy',cleanup:'Cleanup',restore:'Restore',water:'Water',erase:'Erase'};
const toolNames={inspect:'Inspect a tile',tree:'Plant a forest',wetland:'Create a wetland',factory:'Build a factory',renewable:'Install solar or wind',cleanup:'Deploy a cleanup drone',restore:'Restore native habitat',water:'Create open water',erase:'Clear to grassland',pan:'Drag to move the map'};
const events={triggerRandomEvent:'Random event',rain:'Heavy rain',drought:'Drought',storm:'Storm surge',heatwave:'Heatwave',invasive:'Invasive species',algae:'Algal bloom',community:'Community restoration',disease:'Wildlife disease',funding:'Restoration grant'};
const names={air:'Air quality',water:'Water quality',bio:'Biodiversity',resilience:'Resilience',services:'Services',pollution:'Pollution',risk:'Tipping risk',temperature:'Heat anomaly',carbon:'Carbon stored',budget:'Budget',fish:'Fish',connectivity:'Connectivity'};
const legend=['air','water','bio','resilience','services','pollution'];
const visibleKeys=new Set(legend);
let s=Eco.create(),tab='manage',version=0,dirty=true,timer=0,tipTimer=0,forecastResult=null,trialVersion=-1,controller=null;
let back=[],forward=[],clock=0,lastDraw=0,animate=0,pendingUI=false,lastUI=0;
function toast(v,bad=false){
 const el=$('toast');el.hidden=false;el.classList.toggle('bad',bad);el.textContent=v;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,2800);
}
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='EcoWorld-'+s.seed+'-'+s.tick+'-'+name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
function file(str,name,type='text/plain'){download(new Blob([str],{type:type+';charset=utf-8'}),name)}
function checkpoint(previous){
 back.push(previous);if(back.length>32)back.shift();forward.length=0;
}
function changed(resetClock=true){
 version++;dirty=true;if(resetClock)clock=0;update();
}
function action(name,arg){
 const previous=Eco.snapshot(s),old=s.lastEvent;
 let err=Eco.act(s,name,arg);
 if(err){toast(err,true);return false}
 checkpoint(previous);lightUp(previous);changed(false);
 if(old!==s.lastEvent)toast(s.lastEvent);
 return true;
}
function travel(undo){
 const src=undo?back:forward,dest=undo?forward:back;
 if(!src.length)return;glow=[];
 const prev=Eco.parse(src.at(-1));dest.push(Eco.snapshot(s));src.pop();
 s=prev;s.paused=true;selected=-1;hover=-1;changed();toast((undo?'Undone':'Redone')+' · Paused at year '+yr(s.tick));
}
function loadState(next,message){
 glow=[];checkpoint(Eco.snapshot(s));s=next;selected=-1;hover=-1;fit();setLayer('world');changed();$('seed').value=s.seed;$('startScenario').value=s.scenario;$('layout').value=s.layout;
 toast(message);
}
function pause(paused=!s.paused){
 s.paused=paused;clock=0;dirty=true;update();
}
function speed(n){s.speedMultiplier=n;clock=0;timeUI()}
function one(){s.paused=true;Eco.step(s);changed()}
function timeUI(){
 text('yearBadge','Year '+yr(s.tick));text('season',s.season);
 const p=$('pauseButton'),label=s.paused?'Resume':'Pause';
 if(p.getAttribute('aria-label')!==label||!p.firstChild){p.innerHTML=icon(s.paused?'play':'pause',17);p.title=label+' (Space)';p.setAttribute('aria-label',label)}
 buttons(all('[data-speed]'),b=>Number(b.dataset.speed)===s.speedMultiplier);
 $('scenarioSelect').value=s.scenario;text('scenarioLabel',Eco.scenarios[s.scenario]);
}
function toolTip(k){
 clearTimeout(tipTimer);const el=$('brushTip');el.hidden=false;
 el.textContent=toolNames[k]+(k in Eco.costs?' · '+(Eco.costs[k]?Eco.costs[k]+' credits':'Free'):'');
 tipTimer=setTimeout(()=>el.hidden=true,2100);
}
function setTool(k){
 if(!(k in toolsList)&&k!=='pan')return;
 s.selectedTool=k;selected=-1;hover=-1;dirty=true;toolUI();toolTip(k);$('layers').hidden=true;$('layerButton').setAttribute('aria-expanded','false');
}
function toolUI(){
 buttons(all('[data-tool]'),b=>b.dataset.tool===s.selectedTool);$('pan').setAttribute('aria-pressed',String(s.selectedTool==='pan'));
 canvas.style.cursor=s.selectedTool==='pan'?'grab':s.selectedTool==='inspect'?'help':'crosshair';
 if(s.selectedTool!=='inspect')selected=-1;inspect();
}
function switchTab(k,scroll=false){
 tab=k;for(const btn of all('[data-tab]')){const active=btn.dataset.tab===k;btn.setAttribute('aria-current',String(active));$(btn.dataset.tab).hidden=!active}
 $('panel').scrollTop=0;update();drawCharts();if(scroll&&innerWidth<=860)$('tabs').scrollIntoView({block:'nearest'});
}
function entries(el,count=100){
 const logs=s.log.slice(0,count),id=JSON.stringify(logs);
 if(el.dataset.log===id)return;el.dataset.log=id;
 el.replaceChildren(...logs.map(item=>{
  let e=document.createElement('div');e.className='entry '+item.tone;
  let b=document.createElement('b');b.textContent='Year '+yr(item.tick)+'  ·  Tick '+item.tick;
  e.append(b,document.createTextNode(item.message));return e
 }));
}
function advice(){
 let list=[];
 if(s.tippingRisk>55)list.push('Tipping risk is high. Retire a factory and monitor the recovery of resilience.');
 if(s.airQuality<55)list.push('Filters and renewable power can offset industrial emissions.');
 if(s.waterQuality<60)list.push('Wetlands and cleanup drones reduce the pressure on fish.');
 if(s.biodiversity<55)list.push('Rewild open land or protect existing habitat.');
 if(s.geneticDiversity<45)list.push('Connect isolated patches to support genetic diversity.');
 if(s.serviceIndex<55)list.push('Check which of the five ecosystem services is lagging in Insights.');
 if(s.factoryCount>s.renewableCount+4)list.push('Industry is growing faster than clean power. Try carbon pricing.');
 if(s.fireRisk>55)list.push('Wildfire is possible. Add wetlands to buffer drought.');
 if(!list.length)list.push('Try a stress test in the Lab to see how quickly this world can recover.');
 return list.map(t=>'<p>'+t+'</p>').join('');
}
function update(){
 pendingUI=false;lastUI=performance.now();
 timeUI();toolUI();
 $('undo').disabled=!back.length;$('redo').disabled=!forward.length;
 for(const [key] of metrics){text(key+'Large',pct(s[key]));$(key+'Bar').style.width=pct(s[key])}
 if(tab==='manage'){
  text('budgetValue',fmt(Math.floor(s.budget)));text('statusBadge',s.status);
  $('statusBadge').classList.toggle('warn',!['Regenerating','Stable'].includes(s.status));
  for(const [,suffix,,key] of resources)text('value'+suffix,fmt(s[key]));
  for(const key in policies)$(key+'Switch').setAttribute('aria-checked',String(s.policies[key]));
  const plan=Eco.plan(s);text('suggestion',plan.label+(plan.cost?' · '+plan.cost+' credits':''));
  text('reason',plan.reason);$('actPlan').disabled=!plan.action;$('testPlan').disabled=!Object.hasOwn(Forecast.options,plan.action);
  const a=advice();if(a!==$('advisor').innerHTML)$('advisor').innerHTML=a;entries($('recent'),3);
 }else if(tab==='insights'){
  text('weatherBadge',s.weather);
  const risk=s.tippingRisk>70?'High':s.tippingRisk>40?'Medium':'Low';
  $('telemetry').innerHTML=tiles([['Carbon stored',fmt(s.carbonStorage)+' t'],['Heat anomaly',(s.temperatureAnomaly>=0?'+':'')+s.temperatureAnomaly.toFixed(2)+' °C'],['Soil moisture',pct(s.soilMoisture)],['Pollution load',pct(s.pollutionLoad)],['Budget',s.budget.toFixed(1)],['Tipping risk',risk+' · '+pct(s.tippingRisk)],['Connectivity',pct(s.connectivity)],['Habitat patches',s.habitatPatches],['Largest patch',s.largestPatch+' tiles'],['Runoff',pct(s.runoff)],['Genetic diversity',pct(s.geneticDiversity)],['Native richness',pct(s.nativeRichness)],['Microplastics',pct(s.microplastics)],['Algal bloom',pct(s.algaeBloom)],['Drought',pct(s.drought)],['Fire risk',pct(s.fireRisk)],['Invasive pressure',pct(s.invasivePressure)],['Recovery lag',s.recoveryLag.toFixed(2)]]);
  text('trendHint','Year '+yr(s.history[0].tick)+'–'+yr(s.tick)+' · '+s.history.length+(s.history.length===1?' sample.':' samples.')+' Select a series to toggle it.');
  const p=s.species;
  $('species').innerHTML=meters([['Pollinators',p.pollinators,'#d89b23',fmt(p.pollinators)],['Amphibians',p.amphibians,'#17865a',fmt(p.amphibians)],['Birds',p.birds,'#2d92c0',fmt(p.birds)],['Apex fauna',p.apex*7,'#8761c4',fmt(p.apex)]]);
  $('boundaries').innerHTML=meters(Eco.boundaries(s).map((v,i)=>[['Climate','Biosphere','Freshwater','Novel entities','Land system'][i],v,v>65?'#d65833':v>38?'#dc9a27':'#249a75']));
  const missions=Eco.missions(s);text('goalCount',missions.filter(m=>m.done).length+' / '+missions.length);
  $('missions').innerHTML=missions.map(m=>`<div class="mission ${m.done?'done':''}">${icon(m.done?'check':'target',15)}${m.label}<small>${m.done?'Done':'Open'}</small></div>`).join('');
  drawCharts();
 }else{
  text('seedLabel','Seed '+s.seed);entries($('eventLog'));previewPlan();
  if(forecastResult)checkTrial();
 }
}
function drawCharts(){
 if(tab==='insights'){
  Charts.trend($('trendChart'),s.history,[...visibleKeys]);Charts.web($('webChart'),s);Charts.services($('servicesChart'),s);
 }else if(tab==='lab'&&forecastResult)Charts.duel($('duelChart'),forecastResult,$('duelMetric').value);
}
function setup(){
 all('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
 $('hud').innerHTML=metrics.map(([k,name,ic,col])=>`<button class="metric" data-insight="${k}" title="Explore ${name.toLowerCase()} in Insights" style="--tint:${col}"><div>${icon(ic,19)}${name}</div><strong id="${k}Large"></strong><div class="rail"><span id="${k}Bar"></span></div></button>`).join('');
 $('resources').innerHTML=resources.map(([name,key,img,prop,tip])=>`<div class="resource" title="${tip}">${art(img,30)}<span class="name">${name}</span><strong id="value${key}"></strong><div class="inline"><button data-act="remove${key}" aria-label="Remove ${name.toLowerCase()}" title="Remove ${name.toLowerCase()}">${icon('minus',16)}</button><button data-act="add${key}" aria-label="Add ${name.toLowerCase()}" title="Add ${name.toLowerCase()} · ${Eco.costs['add'+key]} credits">${icon('plus',16)}</button></div></div>`).join('');
 $('policies').innerHTML=Object.entries(policies).map(([k,[name,ic,desc]])=>`<button class="policy" role="switch" id="${k}Switch" data-policy="${k}" title="${desc}">${icon(ic,17)}${name}<span></span></button>`).join('');
 $('dock').innerHTML=Object.entries(toolsList).map(([k,name],i)=>`<button class="tool" data-tool="${k}" aria-label="${toolNames[k]} (${i+1})">${art(k,35)}${name}</button>`).join('');
 $('speeds').innerHTML=[1,5,10,25].map(v=>`<button data-speed="${v}" title="${v} ticks per second">${v}×</button>`).join('');
 $('scenarioSelect').innerHTML=$('startScenario').innerHTML=options(Eco.scenarios);
 $('strategy').innerHTML=options(Forecast.options);$('strategy').value='transition';
 $('eventChoice').innerHTML=options(events);$('duelMetric').innerHTML=options(names);$('duelMetric').value='resilience';
 $('trendKeys').innerHTML=legend.map(k=>`<button data-key="${k}" style="--tint:${Charts.colors[k]}" aria-pressed="true">${names[k]}</button>`).join('');
 all('[data-art]').forEach(drawArt);
 all('[data-tab]').forEach(e=>e.onclick=()=>switchTab(e.dataset.tab));
 all('[data-insight]').forEach(e=>e.onclick=()=>{
  const key=e.dataset.insight,k=({airQuality:'air',waterQuality:'water',biodiversity:'bio',resilience:'resilience',serviceIndex:'services'})[key];
  visibleKeys.add(k);document.querySelector('[data-key="'+k+'"]').setAttribute('aria-pressed','true');
  switchTab('insights');
  const box=$(key==='biodiversity'?'species':key==='serviceIndex'?'servicesChart':'trendChart').closest('section');
  if(innerWidth<=860){box.style.scrollMarginTop='100px';box.scrollIntoView({block:'start'})}
  else $('panel').scrollTop=box.getBoundingClientRect().top-$('panel').getBoundingClientRect().top;
 });
 all('[data-act]').forEach(e=>e.onclick=()=>action(e.dataset.act));
 all('[data-speed]').forEach(e=>e.onclick=()=>speed(Number(e.dataset.speed)));
 all('[data-policy]').forEach(e=>e.onclick=()=>action('togglePolicy',e.dataset.policy));
 all('[data-tool]').forEach(e=>{e.onclick=()=>setTool(e.dataset.tool);e.onpointerenter=ev=>{if(ev.pointerType==='mouse')toolTip(e.dataset.tool)};e.onpointerleave=()=>{$('brushTip').hidden=true}});
 all('[data-key]').forEach(e=>e.onclick=()=>{
  const k=e.dataset.key;
  if(visibleKeys.has(k)){if(visibleKeys.size===1)return toast('Keep one series visible.');visibleKeys.delete(k)}else visibleKeys.add(k);
  e.setAttribute('aria-pressed',String(visibleKeys.has(k)));drawCharts()
 });
 $('scenarioSelect').onchange=e=>{action('setScenario',e.target.value);$('startScenario').value=s.scenario};
 on('pauseButton',()=>pause());on('step',one);on('undo',()=>travel(true));on('redo',()=>travel(false));
 for(const [id,k] of Object.entries({corridor:'plantGreenCorridor',rewild:'rewild',actPlan:'autoPlan',randomEvent:'triggerRandomEvent',stress:'stressTest',compound:'stressTest'}))on(id,()=>action(k));
 on('testPlan',()=>{if(controller){switchTab('lab',true);return}const k=Eco.plan(s).action;if(k in Forecast.options){$('strategy').value=k;switchTab('lab',true);runTrial()}});
 document.querySelector('[data-goto]').onclick=()=>{switchTab('lab');$('logArea').scrollIntoView({block:'start'})};
 on('inject',()=>{const v=$('eventChoice').value;action(v==='triggerRandomEvent'?v:'triggerEvent',v)});
 on('reset',()=>loadState(Eco.create(),'Baseline restored. Undo to return.'));
 on('newWorld',()=>{try{loadState(Eco.create($('seed').valueAsNumber,$('startScenario').value,$('layout').value),'New world created.')}catch(e){toast(e.message,true)}});
 on('saveLog',()=>file(s.log.map(r=>'Tick '+r.tick+' · '+r.message).join('\n'),'events.txt'));
 on('csvLive',()=>{
   const keys=Object.keys(s.history[0]);
   file('seed,year,'+keys.join(',')+'\r\n'+s.history.map(r=>[s.seed,r.tick/24,...keys.map(k=>r[k])].join(',')).join('\r\n'),'history.csv','text/csv');
 });
 bindLab();bindFiles();bindMap();switchTab('manage');
}

