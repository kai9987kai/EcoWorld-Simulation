const canvas=$('ecoWorld'),ctx=canvas.getContext('2d');
const layers={world:'Landscape',health:'Health',heat:'Heat',pollution:'Pollution',moisture:'Moisture',habitat:'Habitats'};
const habitatNames={land:'Grassland',industry:'Factory',water:'Open water',forest:'Forest',wetland:'Wetland',renewable:'Renewable',restored:'Native meadow'};
const palettes={health:['#be472d','#ffc85c','#068451'],heat:['#198fb8','#ffe280','#d53323'],pollution:['#178963','#ffc850','#be3126'],moisture:['#bd733a','#9be2e0','#146ab0']};
let layer='world',hover=-1,selected=-1,keyboard=11*34+16,drag=null,pinch=null;
let view={zoom:1,x:272,y:176,w:1,h:1,dx:0,dy:0,sx:1,sy:1};
let fingers=new Map();
const limit=(x,min,max)=>Math.max(min,Math.min(max,x));
function position(){
 const v=view;
 const ax=v.w/544,ay=v.h/352;
 v.sx=Math.max(ax,ay/1.22)*v.zoom;v.sy=Math.max(ay,ax/1.17)*v.zoom;
 let w=v.w/v.sx/2,h=v.h/v.sy/2;
 v.x=limit(v.x,w,544-w);v.y=limit(v.y,h,352-h);
 v.dx=v.w*.5-v.x*v.sx;v.dy=v.h*.5-v.y*v.sy;
 text('zoomValue',pct(100*v.zoom));$('zoomOut').disabled=v.zoom<=1;$('zoomIn').disabled=v.zoom>=4;
 dirty=true;
}
function size(){
 const rect=canvas.getBoundingClientRect(),d=limit(devicePixelRatio||1,1,2);
 if(!rect.width||!rect.height)return;
 view.w=rect.width;view.h=rect.height;
 canvas.width=Math.round(rect.width*d);canvas.height=Math.round(rect.height*d);
 position();drawCharts();
}
function fit(){view.x=272;view.y=176;view.zoom=1;position()}
function zoom(k,x=view.w/2,y=view.h/2){
 let v=view,old=v.zoom;v.zoom=limit(v.zoom*k,1,4);
 v.x+=(x-v.w/2)*(1-old/v.zoom)/v.sx;v.y+=(y-v.h/2)*(1-old/v.zoom)/v.sy;
 position()
}
function focus(){
 let yes=document.body.classList.toggle('focus');$('focusWorld').innerHTML=icon(yes?'collapse':'expand');$('focusWorld').title=yes?'Show interface (F)':'Focus map (F)';$('focusWorld').setAttribute('aria-label',$('focusWorld').title);
 $('layers').hidden=true;$('layerButton').setAttribute('aria-expanded','false');size();
}
function hex(c){return [1,3,5].map(j=>parseInt(c.slice(j,j+2),16))}
function interpolate(colors,v){
 const i=v>50?1:0,t=v/50-i,a=hex(colors[i]),b=hex(colors[i+1]);
 return 'rgb('+a.map((x,j)=>Math.round(x+(b[j]-x)*t)).join(',')+')';
}
const lookup=Object.fromEntries(Object.entries(palettes).map(([k,p])=>[k,Array.from({length:101},(_,i)=>interpolate(p,i))]));
function overlay(c){
 if(layer==='world')return;
 c.save();
 if(layer==='habitat'){c.globalAlpha=.65;c.drawImage(Landscape.mini(s),0,0)}
 else {
  c.globalAlpha=.68;const colors=lookup[layer];
  for(let cell of s.grid){c.fillStyle=colors[Math.round(cell[layer])];c.fillRect(cell.x*16,cell.y*16,16.08,16.08)}
 }
 c.restore();
}
function paintGrid(c){
 if(!$('grid').checked)return;
 c.beginPath();c.lineWidth=.46;c.strokeStyle='#0c332d57';
 for(let x=0;x<=544;x+=16){c.moveTo(x,0);c.lineTo(x,352)}
 for(let y=0;y<=352;y+=16){c.moveTo(0,y);c.lineTo(544,y)}
 c.stroke()
}
let glow=[],glowUntil=0,lightTimeout;
function lightUp(old){
 const before=JSON.parse(old).state;
 glow=s.grid.reduce((a,c,i)=>{if(c.type!==before.grid[i].type)a.push(i);return a},[]);
 glowUntil=performance.now()+2400;
 clearTimeout(lightTimeout);lightTimeout=setTimeout(()=>{glow=[];dirty=true},2420);
}
function highlight(i,pin=false){
 if(i<0)return;
 let [x,y]=Landscape.pos(i);
 ctx.fillStyle=pin?'#fff36b42':'#fcfff241';ctx.fillRect(x-8,y-8,16,16);
 ctx.lineWidth=Math.max(.65,4/view.sx);ctx.strokeStyle='#193b327f';ctx.strokeRect(x-8,y-8,16,16);
 ctx.lineWidth=Math.max(.4,2/view.sx);ctx.strokeStyle=pin?'#fff874':'#fff';ctx.strokeRect(x-8,y-8,16,16)
}
function render(){
 const v=view;
 ctx.setTransform(canvas.width/v.w,0,0,canvas.height/v.h,0,0);ctx.translate(v.dx,v.dy);ctx.scale(v.sx,v.sy);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(Landscape.draw(s,animate,{clouds:$('clouds').checked,night:$('dusk').checked}),0,0);
 overlay(ctx);paintGrid(ctx);
 if(glow.length&&performance.now()<glowUntil){
  ctx.save();ctx.globalAlpha=Math.min(.88,(glowUntil-performance.now())/750);
  for(const i of glow)highlight(i,true);
  ctx.restore()
 }
 if(!drag?.pan&&s.selectedTool!=='pan'&&hover!==selected)highlight(hover);
 highlight(selected,true);
 if($('overview').checked&&dirty){
   const m=$('miniMap').getContext('2d');
   m.drawImage(Landscape.mini(s),0,0,272,176);
   m.strokeStyle='#fff';m.lineWidth=3;m.strokeRect(-v.dx/v.sx*.5,-v.dy/v.sy*.5,v.w/v.sx*.5,v.h/v.sy*.5);
   text('miniStats','Green '+pct(s.grid.filter(c=>['forest','wetland','restored'].includes(c.type)).length/7.48)+' · Water '+pct(s.waterQuality)+' · Risk '+pct(s.tippingRisk));
 }
 dirty=false
}
function capture(){
 const c=document.createElement('canvas');c.width=2176;c.height=1408;
 const a=c.getContext('2d');a.imageSmoothingEnabled=false;a.scale(4,4);
 a.drawImage(Landscape.draw(s,animate,{clouds:$('clouds').checked,night:$('dusk').checked}),0,0);overlay(a);paintGrid(a);
 c.toBlob(blob=>blob?download(blob,layer+'.png'):toast('Could not save image.',true),'image/png')
}
function setLayer(k){
 layer=k;buttons(all('[data-layer]'),e=>e.dataset.layer===k);text('layerLabel',k==='world'?'Layers':layers[k]);
 $('legend').hidden=!(k in palettes);
 if(k in palettes)$('legend').innerHTML='0<span style="background:linear-gradient(90deg,'+palettes[k].join(',')+')"></span>100';
 popLayers(false);dirty=true
}
function popLayers(on){
 $('layers').hidden=!on;$('layerButton').setAttribute('aria-expanded',String(on));
}
function inspect(){
 const el=$('inspector');
 el.hidden=selected<0;$('mini').hidden=!$('overview').checked||selected>=0;
 if(selected<0)return;
 const c=s.grid[selected];
 if(!el.firstChild){
  el.innerHTML='<div class="row"><b id="cellName"></b><small id="coords"></small><button class="square" id="unpin" aria-label="Close inspector">'+icon('x',16)+'</button></div><div id="cellInfo"></div>';
  on('unpin',()=>{selected=-1;dirty=true;inspect()})
 }
 text('cellName',c.type==='renewable'?(c.x%2?'Solar panel':'Wind turbine'):habitatNames[c.type]);text('coords',(c.x+1)+' / '+(c.y+1));
 $('cellInfo').innerHTML=meters(Object.entries(palettes).map(([k,p])=>[layers[k],c[k],lookup[k][Math.round(c[k])]]))
}
function local(ev){
 const r=canvas.getBoundingClientRect();return [ev.clientX-r.left,ev.clientY-r.top]
}
function under(x,y){
 const v=view;if(x<0||y<0||x>=v.w||y>=v.h)return -1;
 return Landscape.idx(limit((x-v.dx)/v.sx,0,543.99),limit((y-v.dy)/v.sy,0,351.99))
}
function dab(i){
 if(i<0||!drag||drag.pan||drag.seen.has(i))return;
 drag.seen.add(i);
 if(drag.tool==='inspect'){selected=i;inspect();dirty=true;return}
 const err=Eco.act(s,'paint',{tool:drag.tool,index:i});
 if(err){drag.err=err;return}
 drag.count++;version++;dirty=true;pendingUI=true
}
function lineTo(i){
 if(i<0||!drag)return;
 const a=drag.last;
 if(a>=0&&a!==i){
  const x=a%34,y=Math.floor(a/34),dx=i%34-x,dy=Math.floor(i/34)-y,n=Math.max(Math.abs(dx),Math.abs(dy));
  for(let k=1;k<n;k++)dab(Math.round(y+k*dy/n)*34+Math.round(x+k*dx/n))
 }
 dab(i);drag.last=i
}
function finish(){
 if(!drag)return;
 if(drag.count){
  checkpoint(drag.before);
  const v=drag.count,cost=Eco.costs[drag.tool]*v;
  const message=toolsList[drag.tool]+' · '+v+(v===1?' tile':' tiles')+' · '+cost+' credits';
  s.log.unshift({tick:s.tick,message,tone:'info'});s.log.length=Math.min(s.log.length,100);s.lastEvent=message;
  if(v>1)toast(message)
 }else if(drag.err)toast(drag.err,true);
 drag=null;update();dirty=true;
}
function fingerSpan(){
 const [[x1,y1],[x2,y2]]=[...fingers.values()];return {x:(x1+x2)/2,y:(y1+y2)/2,d:Math.max(2,Math.hypot(x2-x1,y2-y1))};
}
function startStroke(pan,x,y){
 const tool=s.selectedTool;
 drag={x,y,tool,pan,seen:new Set(),count:0,before:pan||tool==='inspect'?null:Eco.snapshot(s),last:-1};
}
function bindMap(){
 $('motion').checked=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 $('layerChoices').innerHTML=Object.keys(layers).map(k=>`<button data-layer="${k}">${layers[k]}${k==='world'?icon('leaf',15):k==='habitat'?icon('grid',15):'<span style="height:7px;width:46px;border-radius:5px;background:linear-gradient(90deg,'+palettes[k].join(',')+')"></span>'}</button>`).join('');
 all('[data-layer]').forEach(e=>e.onclick=()=>setLayer(e.dataset.layer));
 for(const k of ['clouds','overview','grid','motion','dusk'])$(k).onchange=()=>{dirty=true;inspect()};
 on('layerButton',()=>popLayers($('layers').hidden));on('closeLayer',()=>popLayers(false));
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#layers,#layerButton'))popLayers(false)});
 on('capture',()=>{capture();popLayers(false)});
 on('focusWorld',focus);on('pan',()=>setTool(s.selectedTool==='pan'?'inspect':'pan'));
 on('zoomIn',()=>zoom(1.25));on('zoomOut',()=>zoom(.8));on('zoomValue',fit);
 on('miniMap',e=>{const r=e.target.getBoundingClientRect();view.zoom=Math.max(1.6,view.zoom);view.x=544*(e.clientX-r.left)/r.width;view.y=352*(e.clientY-r.top)/r.height;position()});
 canvas.oncontextmenu=e=>e.preventDefault();
 // Suppress the synthetic click some touchscreens send to the newly opened inspector.
 canvas.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
 canvas.onwheel=e=>{if(e.ctrlKey||e.metaKey)return;e.preventDefault();zoom(Math.exp(limit(-e.deltaY*.0016,-.42,.42)),...local(e))};
 canvas.onpointerdown=e=>{
  if(e.button>2)return;glow=[];
  canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);const [x,y]=local(e);fingers.set(e.pointerId,[x,y]);
  if(fingers.size>1){
   if(drag?.count){s=Eco.parse(drag.before);version++;drag.count=0;drag.err=''}
   finish();pinch=fingerSpan();hover=-1;dirty=true;return
  }
  hover=under(x,y);keyboard=hover>=0?hover:keyboard;
  startStroke(e.button!==0||s.selectedTool==='pan'||e.shiftKey,x,y);
  if(!drag.pan)lineTo(hover);dirty=true
 };
 canvas.onpointermove=e=>{
  const [x,y]=local(e);
  if(fingers.has(e.pointerId))fingers.set(e.pointerId,[x,y]);
  if(pinch&&fingers.size>=2){
   const p=fingerSpan();view.x-=(p.x-pinch.x)/view.sx;view.y-=(p.y-pinch.y)/view.sy;zoom(p.d/pinch.d,p.x,p.y);pinch=p;return
  }
  const i=under(x,y);
  if(hover!==i){hover=i;dirty=true}
  if(!drag||!fingers.has(e.pointerId))return;
  if(drag.pan){view.x-=(x-drag.x)/view.sx;view.y-=(y-drag.y)/view.sy;drag.x=x;drag.y=y;position()}
  else lineTo(i)
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(!fingers.delete(e.pointerId))return;
  if(fingers.size<2)pinch=null;
  if(!fingers.size){if(e.pointerType!=='mouse')hover=-1;finish()}
 };
 canvas.onpointerleave=()=>{hover=-1;dirty=true};
 document.addEventListener('keydown',e=>{
  if($('modal').open||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||drag)return;
  const key=e.key.toLowerCase();
  if(e.ctrlKey||e.metaKey){if(['z','y'].includes(key)){e.preventDefault();travel(key==='z'&&!e.shiftKey)}return}
  if(key==='escape'){popLayers(false);if(document.body.classList.contains('focus'))focus();selected=-1;hover=-1;inspect();dirty=true;return}
  if((key===' '||key==='enter')&&e.target.closest('button'))return;
  if(key===' '){e.preventDefault();pause()}
  else if(key==='.')one();
  else if(key==='?')guide(false);
  else if(key==='f')focus();else if(key==='i')setTool('inspect');else if(key==='h')setTool('pan');
  else if(key==='+'||key==='=')zoom(1.25);else if(key==='-')zoom(.8);else if(key==='0')fit();
  else if(/^[1-9]$/.test(key))setTool(Object.keys(toolsList)[+key-1]);
  else if(key.startsWith('arrow')){
   e.preventDefault();canvas.focus({preventScroll:true});
   const dx=(key==='arrowright')-(key==='arrowleft'),dy=(key==='arrowdown')-(key==='arrowup');
   keyboard=limit(keyboard%34+dx,0,33)+34*limit(Math.floor(keyboard/34)+dy,0,21);hover=keyboard;
   if(s.selectedTool==='inspect'){selected=keyboard;inspect()}
   const [x,y]=Landscape.pos(keyboard);view.x=x;view.y=y;position();
   const c=s.grid[keyboard];canvas.setAttribute('aria-label',habitatNames[c.type]+', column '+(c.x+1)+', row '+(c.y+1)+'. Health '+pct(c.health)+'. '+toolNames[s.selectedTool]+' with Enter.')
  }else if(key==='enter'&&e.target===canvas){startStroke(s.selectedTool==='pan',0,0);dab(keyboard);finish()}
 });
 setLayer('world');new ResizeObserver(size).observe($('worldShell'));size();
}
function frame(now){
 const delta=Math.max(0,Math.min(250,now-lastFrame));lastFrame=now;
 if(!document.hidden&&!$('modal').open){
   if(!s.paused&&!drag&&!pinch){
    clock+=delta*s.speedMultiplier;
    while(clock>=1000){
     clock-=1000;const last=s.lastEvent;Eco.step(s);version++;dirty=true;pendingUI=true;
     if(s.lastEvent!==last&&s.log[0]?.tone==='bad')toast(s.lastEvent,true)
    }
   }
   if(!s.paused&&$('motion').checked)animate+=delta/1000;
   if(pendingUI&&now-lastUI>96)update();
   if(dirty||(!s.paused&&$('motion').checked&&now-lastDraw>=42)){render();lastDraw=now}
 }
 requestAnimationFrame(frame)
}
let lastFrame=performance.now();
setup();render();document.fonts?.ready.then(drawCharts);requestAnimationFrame(frame);


// Retain the original public control entry points for integrations using them.
for(const key of ['addTrees','removeTrees','addFactory','removeFactory','addFish','removeFish',
 'addWetland','removeWetland','addRenewable','removeRenewable','addCleanupDrone','removeCleanupDrone',
 'plantGreenCorridor','rewild','togglePolicy','setScenario','triggerRandomEvent','triggerEvent','autoPlan','stressTest']){
 window[key]=arg=>action(key,arg);
}
Object.assign(window,{
 setTool,togglePause:()=>pause(),toggleSpeed:()=>speed(({1:5,5:10,10:25,25:1})[s.speedMultiplier]),
 resetWorld:()=>loadState(Eco.create(),'Baseline restored.'),
 exportSnapshot(){
  const raw=Eco.snapshot(s);
  if(!$('modal').open)filesDialog();
  if($('snapshotBox'))$('snapshotBox').value=raw;
  return raw
 },
 importSnapshot(raw=$('snapshotBox')?.value){
  try{
   const state=Eco.parse(raw);
   if($('modal').open)$('modal').close();
   loadState(state,'World loaded.');return true
  }catch(err){
   if($('modal').open&&$('dialogMsg'))text('dialogMsg',err.message);
   else toast(err.message,true);
   return false
  }
 }
});
