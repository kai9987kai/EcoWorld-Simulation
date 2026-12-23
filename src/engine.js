// The ecology kernel is independent of canvas size, render calls and frame rate.
// All values and coefficients are illustrative simulation parameters.
const Eco = (() => {
  'use strict';
  const W=34, H=22, N=W*H;
  const terrain=typeof initialTerrain==='function'?initialTerrain:require('./terrain').initialTerrain;
  const scenarios = {balanced:'Balanced world',industrial:'Industrial pressure',restoration:'Restoration sprint',climate:'Climate stress test',biodiversity:'Biodiversity sanctuary',coastal:'Coastal floodplain'};
  // Development, natural succession, fish recruitment, drought, surge, warming, development limit.
  const rates = {
    balanced:[.07,.019,.032,.062,.06,0,12], industrial:[.18,.006,.012,.09,.07,.45,26],
    restoration:[.025,.047,.052,.04,.04,-.14,6], climate:[.105,.01,.016,.24,.17,1.6,15],
    biodiversity:[.033,.035,.04,.05,.05,-.05,7], coastal:[.075,.018,.03,.045,.25,.09,14]
  };
  const costs={tree:2,wetland:5,factory:0,renewable:6,cleanup:4,restore:3,erase:0,water:3,
    addTrees:2,removeTrees:0,addFactory:0,removeFactory:0,addWetland:5,removeWetland:0,addRenewable:6,removeRenewable:0,
    addCleanupDrone:4,removeCleanupDrone:0,addFish:0,removeFish:0,plantGreenCorridor:18,rewild:22};
  const policyLabels={filters:'Factory filters',carbonTax:'Carbon price',protectedHabitat:'Protected habitat',citizenScience:'Citizen science'};
  const eventNames=['rain','drought','storm','heatwave','invasive','algae','community','disease','funding'];
  const brushes={tree:'forest',wetland:'wetland',factory:'industry',renewable:'renewable',restore:'restored',erase:'land',water:'water',cleanup:null};
  const kinds=['land','water','forest','industry','renewable','wetland','restored'];
  const own=(obj,key)=>typeof key==='string'&&Object.prototype.hasOwnProperty.call(obj,key);
  const clamp=(v,a=0,b=100)=>Math.min(b,Math.max(a,v));
  const green=t=>t==='forest'||t==='wetland'||t==='restored';
  const wet=t=>t==='wetland'||t==='water';
  const shift=(s,k,d)=>{s[k]=clamp(s[k]+d)};
  const approach=(v,target,f)=>v+(clamp(target)-v)*f;
  // Random-access draws. Using an intervention never consumes a future weather draw.
  function draw(seed,tick,channel) {
    let a=(seed ^ Math.imul(tick+1,0x9e3779b1) ^ Math.imul(1+channel,0x85ebca6b))>>>0;
    a=Math.imul(a^(a>>>16),0x7feb352d);a=Math.imul(a^(a>>>15),0x846ca68b);
    return ((a^(a>>>16))>>>0)/4294967296;
  }
  const random=(s,c)=>draw(s.seed,s.tick,c);
  const near=Array.from({length:N},(_,i)=>{
    const r=[];
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
      const u=i+j*W+k;
      if((j||k)&&u>=0&&u<N&&i%W+k>=0&&i%W+k<W)r.push(u);
    }
    return r;
  });
  const visited=new Uint8Array(N), queue=new Uint16Array(N), nextPollution=new Float64Array(N);
  function log(s,message,tone='info'){
    s.lastEvent=message;
    s.log.unshift({tick:s.tick,message,tone});
    if(s.log.length>100)s.log.length=100;
  }
  function base(seed,scenario){
    return {
      seed,scenario,layout:'valley',eventSerial:0,tick:0,paused:false,selectedTool:'tree',speedMultiplier:1,
      airQuality:95,waterQuality:89,biodiversity:72,resilience:76,serviceIndex:65,
      forestSize:0,factoryCount:0,wetlandCount:0,renewableCount:0,cleanupDrones:0,fishCount:10,birdCount:11,
      carbonStorage:1200,temperatureAnomaly:.2,soilMoisture:60,pollutionLoad:9,microplastics:3,algaeBloom:2,
      invasivePressure:5,drought:0,fireRisk:0,stormPulse:0,geneticDiversity:62,nativeRichness:63,budget:120,
      tippingRisk:12,recoveryLag:0,lastResilience:76,grantClaimed:false,connectivity:0,habitatPatches:0,largestPatch:0,runoff:0,
      policies:{filters:false,carbonTax:false,protectedHabitat:false,citizenScience:false},
      species:{pollinators:48,amphibians:28,birds:32,apex:6},
      services:{carbon:0,flood:0,food:0,cooling:0,pollination:0},
      grid:[],log:[],history:[],lastEvent:'',season:'Spring',weather:'Mild',status:'Stable'
    };
  }
  // Classic layout follows the supplied coastline, habitat probabilities and
  // starting indicators, with deterministic tile draws and v3 derived scores.
  function classicTerrain(x,y,r){
    const water=y>H*.66+Math.sin(x*.4)*1.4;
    if(water)return 'water';
    if(y>=Math.floor(H*.61)&&y<=Math.floor(H*.71)&&r(7)<.12)return 'wetland';
    if(y>4&&r(8)<.26)return 'forest';
    return r(9)<.05?'restored':'land';
  }
  function create(seed=4281,scenario='balanced',layout='valley'){
    if(!Number.isInteger(seed)||seed<0||seed>4294967295||!own(scenarios,scenario))throw Error('Use a valid seed and scenario.');
    if(!['valley','classic'].includes(layout))throw Error('Unknown terrain layout.');
    const s=base(seed,scenario);s.layout=layout;
    if(layout==='classic')Object.assign(s,{airQuality:100,waterQuality:92,biodiversity:65,resilience:72,
      lastResilience:72,birdCount:0,temperatureAnomaly:0,pollutionLoad:0,microplastics:0,algaeBloom:0,
      invasivePressure:0,geneticDiversity:58,nativeRichness:50,species:{pollinators:42,amphibians:18,birds:22,apex:4}});
    for(let i=0;i<N;i++){
      const x=i%W,y=Math.floor(i/W),r=k=>draw(seed,i,400+k),type=layout==='classic'?classicTerrain(x,y,r):terrain(x,y,seed);
      s.grid.push({x,y,type,health:type==='industry'?36:62+34*r(1),heat:(type==='industry'?32:12)+21*r(2),
        pollution:(type==='industry'?24:0)+12*r(3),moisture:type==='water'?100:type==='wetland'?88:38+34*r(4),age:r(5)});
    }
    if(scenario==='coastal')floodplain(s);
    recount(s);record(s);log(s,scenarios[scenario]+' initialised.','good');return s;
  }
  function topology(g,labels,sizes) {
    let habitat=0,linked=0,maxArea=0,patches=0;
    visited.fill(0);
    for(let i=0;i<N;i++){
      const t=g[i].type;
      if(!green(t)||visited[i])continue;
      let head=0,tail=1;visited[i]=1;queue[0]=i;
      while(head<tail){
        const n=near[queue[head++]];
        for(let j=0;j<n.length;j++){
          const u=n[j];
          if(!visited[u]&&green(g[u].type)){visited[u]=1;queue[tail++]=u}
        }
      }
      habitat+=tail;patches++;if(tail>1)linked+=tail;maxArea=Math.max(maxArea,tail);
      if(labels){
        sizes[patches]=tail;
        for(let j=0;j<tail;j++)labels[queue[j]]=patches;
      }
    }
    return {habitat,linked,maxArea,patches};
  }
  function recount(s) {
    const {habitat,linked,maxArea,patches}=topology(s.grid);
    s.forestSize=s.factoryCount=s.wetlandCount=s.renewableCount=0;
    for(const c of s.grid){
      if(c.type==='forest')s.forestSize+=12;
      if(c.type==='restored')s.forestSize+=6;
      if(c.type==='industry')s.factoryCount++;
      if(c.type==='wetland')s.wetlandCount++;
      if(c.type==='renewable')s.renewableCount++;
    }
    s.habitatPatches=patches;s.largestPatch=maxArea;
    s.connectivity=habitat>1?(70*linked+30*maxArea)/habitat:0;
  }
  function setType(c,t) {
    c.type=t;c.age=0;
    c.health=({forest:88,land:63,water:78,wetland:84,renewable:72,industry:36,restored:82})[t];
    shift(c,'pollution',t==='industry'?22:-8);
    if(t==='water')c.moisture=100;
    if(t==='wetland')c.moisture=92;
    if(t==='forest')shift(c,'moisture',12);
  }
  function chooseCell(s,types,ch){
    // Circular first eligible cell. No fallback to an unrelated tile.
    const start=Math.floor(random(s,ch)*N);
    for(let k=0;k<N;k++){const c=s.grid[(start+k)%N];if(types.includes(c.type))return c}
    return null;
  }
  function floodplain(s){
    for(let i=0;i<N;i++){
      const c=s.grid[i];
      if(c.type==='water'&&near[i].some(j=>s.grid[j].type==='land')&&random(s,1000+i)<.24)setType(c,'wetland');
    }
  }
  function record(s){
    const {services:v,species:p,forestSize:f,wetlandCount:w}=s;
    s.carbonStorage=clamp(1.04*f+12*w+s.soilMoisture*.3-s.fireRisk*1.3,0,9999);
    v.carbon=clamp(s.carbonStorage/25);
    v.flood=clamp(w*1.66+f*.019+s.soilMoisture*.22);
    v.food=clamp(s.fishCount*.38+p.pollinators*.4+s.waterQuality*.22);
    v.cooling=clamp(f*.029+w*1.55+s.renewableCount*.6-s.temperatureAnomaly*6);
    v.pollination=clamp(p.pollinators*.82+s.nativeRichness*.34);
    s.serviceIndex=(v.carbon+v.flood+v.food+v.cooling+v.pollination)/5;
    const hist=s.history;
    if(hist.length&&hist[hist.length-1].tick===s.tick)hist.pop();
    let mean=0,variance=0,n=0;
    for(let i=Math.max(0,hist.length-18);i<hist.length;i++){
      const r=hist[i].resilience,d=r-mean;
      mean+=d/++n;variance+=d*(r-mean);
    }
    s.tippingRisk=clamp((100-s.resilience)*.35+s.pollutionLoad*.22+Math.max(0,s.temperatureAnomaly)*8+s.recoveryLag*.35+(n>12?variance/n*.08:0)+s.fireRisk*.1);
    s.season=['Spring','Summer','Autumn','Winter'][Math.floor(s.tick%24/6)];
    s.weather=s.drought>55?'Drought stress':s.stormPulse>.08?'Storm pulse':s.temperatureAnomaly>1.8?'Heatwave risk':s.soilMoisture>74?'Wet season':'Mild';
    s.status=s.resilience<28||s.airQuality<22||s.waterQuality<24?'Crisis':s.tippingRisk>70?'Tipping risk':s.resilience<45||s.airQuality<45||s.waterQuality<45?'Fragile':s.resilience>76&&s.biodiversity>72?'Regenerating':'Stable';
    hist.push({tick:s.tick,air:s.airQuality,water:s.waterQuality,bio:s.biodiversity,resilience:s.resilience,services:s.serviceIndex,
      pollution:s.pollutionLoad,risk:s.tippingRisk,temperature:s.temperatureAnomaly,carbon:s.carbonStorage,budget:s.budget,fish:s.fishCount,connectivity:s.connectivity});
    if(hist.length>720)hist.shift();
  }
  function boundaries(s){
    return [s.temperatureAnomaly*18+s.pollutionLoad*.35+s.factoryCount*1.2-s.renewableCount*1.3,
      100-s.biodiversity+s.invasivePressure*.35+Math.max(0,120-s.forestSize)*.06,
      100-s.waterQuality+s.algaeBloom*.3+s.drought*.25,s.microplastics*.85+s.pollutionLoad*.22+s.factoryCount*.8,
      s.factoryCount*3+Math.max(0,260-s.forestSize)*.08+(100-s.connectivity)*.26].map(v=>clamp(v));
  }
  function missions(s){
    return [['Keep air at 70% or better',s.airQuality>=70],['Restore water to 75%',s.waterQuality>=75],['Reach 80% biodiversity',s.biodiversity>=80],
      ['Build 5 wetlands',s.wetlandCount>=5],['Limit pollution to 25%',s.pollutionLoad<=25],['Reach 80% resilience',s.resilience>=80]].map(([label,done])=>({label,done}));
  }
  // Search straight paths through open land for a continuous link. Rank by
  // predicted connectivity, number of patches joined and habitat created.
  function corridor(s){
    const labels=new Uint16Array(N),sizes=new Uint16Array(N+1),seen=new Uint16Array(N+1);
    const {habitat,linked,maxArea}=topology(s.grid,labels,sizes);
    let best=[],bestScore=-1,path=0;
    for(let i=0;i<N;i++){
      const c=s.grid[i];
      if(c.type!=='land'&&!green(c.type))continue;
      for(const d of [1,W,W+1,W-1]){
        const cells=[];let area=0,isolated=0,joined=0;path++;
        for(let j=i,k=0;j<N&&k<19&&cells.length<15;j+=d,k++){
          if(k&&Math.abs(j%W-(j-d)%W)>1)break;
          const t=s.grid[j].type;
          if(t!=='land'&&!green(t))break;
          if(t!=='land')continue;
          cells.push(j);
          for(const u of near[j]){
            const id=labels[u];
            if(!id||seen[id]===path)continue;
            seen[id]=path;
            joined++;area+=sizes[id];if(sizes[id]===1)isolated++;
          }
        }
        if(!cells.length)continue;
        const total=area+cells.length;
        const links=linked+(total>1?isolated+cells.length:0);
        const score=(70*links+30*Math.max(maxArea,total))/(habitat+cells.length)+cells.length*.32+joined*.35;
        if(score>bestScore){best=cells;bestScore=score}
      }
    }
    if(!best.length)return false;
    best.forEach((i,k)=>setType(s.grid[i],near[i].some(j=>s.grid[j].type==='water')&&k%2===0?'wetland':'forest'));
    const f=best.length/15;
    shift(s,'biodiversity',5.5*f);shift(s,'resilience',4*f);s.birdCount=clamp(s.birdCount+Math.ceil(3*f),0,220);
    return true;
  }
  function rewild(s) {
    let n=0;
    for(;n<16;n++){
      const c=chooseCell(s,['land','restored'],300+n);
      if(!c)break;
      setType(c,random(s,350+n)<.7?'forest':'wetland');
    }
    if(!n)return false;
    const f=n/16;
    s.fishCount=clamp(s.fishCount+Math.ceil(5*f),0,220);
    s.birdCount=clamp(s.birdCount+Math.ceil(6*f),0,220);
    shift(s.species,'apex',2*f);shift(s,'nativeRichness',9*f);shift(s,'geneticDiversity',7*f);
    shift(s,'biodiversity',8*f);shift(s,'resilience',6*f);shift(s,'invasivePressure',-6*f);return true;
  }
  function event(s,name) {
    switch(name){
      case 'rain':
        shift(s,'soilMoisture',14);shift(s,'waterQuality',4);shift(s,'drought',-18);
        for(const c of s.grid)if(c.type!=='water')shift(c,'moisture',12);
        log(s,'Heavy rain replenished dry soils.','good');break;
      case 'drought':
        shift(s,'drought',24);shift(s,'soilMoisture',-16);shift(s,'waterQuality',-4);
        for(const c of s.grid)if(!wet(c.type))shift(c,'moisture',-12);
        log(s,'Drought depleted soil moisture and stressed freshwater habitats.','bad');break;
      case 'storm':{
        s.stormPulse=1;
        const buffer=s.wetlandCount*.4+s.forestSize*.002;
        shift(s,'waterQuality',-Math.max(2,12-buffer));shift(s,'pollutionLoad',Math.max(1,8-buffer*.5));
        log(s,'Storm surge carried runoff into the water. Wetlands buffer this impact.','bad');break;
      }
      case 'heatwave':
        s.temperatureAnomaly=clamp(s.temperatureAnomaly+.38,-1.5,6);shift(s,'airQuality',-4);shift(s,'soilMoisture',-8);
        log(s,'A heatwave increased evaporation and reduced air quality.','bad');break;
      case 'invasive':
        shift(s,'invasivePressure',14);shift(s,'biodiversity',-4);
        log(s,'Invasive species displaced native wildlife.','bad');break;
      case 'algae':
        shift(s,'algaeBloom',18);shift(s,'waterQuality',-9);s.fishCount=Math.max(0,s.fishCount-3);
        log(s,'An algal bloom reduced oxygen levels and fish numbers.','bad');break;
      case 'community':
        if(corridor(s)){recount(s);log(s,'Local volunteers funded and planted a habitat corridor.','good')}
        else {s.budget=Math.min(999,s.budget+18);log(s,'Volunteers raised 18 credits for restoration.','good')}
        break;
      case 'disease':
        shift(s.species,'amphibians',-9);shift(s,'biodiversity',-2.5);
        log(s,'Disease affected amphibians. Clean water supports recovery.','bad');break;
      case 'funding':{
        const bonus=Math.min(38,999-s.budget);s.budget+=bonus;
        log(s,'Restoration grant received. Budget now '+Math.floor(s.budget)+' credits.','good');break;
      }
    }
  }
  function place(s,c,tool){
    const t=brushes[tool],old=c.type;
    if(t===old)return 'This tile already has that habitat.';
    if(t==='industry'&&s.policies.protectedHabitat&&(green(old)||old==='water'))return 'Protected habitat blocks industrial development here.';
    if(tool==='cleanup'&&s.cleanupDrones>=18)return 'All 18 cleanup drones are deployed.';
    if(t)setType(c,t);
    if(t&&old==='industry'){shift(s,'pollutionLoad',-2.2);shift(s,'airQuality',1.5)}
    if(t&&old==='forest'){s.birdCount=Math.max(0,s.birdCount-1);shift(s,'biodiversity',-.9)}
    if(t&&old==='wetland'){shift(s,'waterQuality',-2.4);shift(s,'soilMoisture',-1.6);shift(s,'biodiversity',-1.2)}
    if(t==='industry'){
      if((s.factoryCount+1)%3===0){s.fishCount=Math.max(0,s.fishCount-2);shift(s,'airQuality',-3)}
      shift(s,'airQuality',-2);shift(s,'pollutionLoad',4);shift(s,'microplastics',1.5);
    }
    if(t==='forest'){s.birdCount=Math.min(220,s.birdCount+1);shift(s,'biodiversity',.8);shift(s,'soilMoisture',.3)}
    if(t==='renewable'){shift(s,'airQuality',1);s.temperatureAnomaly=clamp(s.temperatureAnomaly-.04,-1.5,6)}
    if(t==='wetland'){shift(s,'waterQuality',3);shift(s,'soilMoisture',2.5);shift(s,'biodiversity',1.7)}
    if(t==='restored'){shift(s,'nativeRichness',1.5);shift(s,'geneticDiversity',1)}
    if(tool==='cleanup'){s.cleanupDrones++;shift(c,'pollution',-38);shift(s,'pollutionLoad',-3)}
    return '';
  }
  const adjustments={
    addTrees:[['land','restored'],'tree','Trees planted'],removeTrees:[['forest'],'erase','Trees removed'],
    addWetland:[['land','water','restored'],'wetland','Wetland created'],removeWetland:[['wetland'],'erase','Wetland removed'],
    addFactory:[['land','restored','forest'],'factory','Factory built'],removeFactory:[['industry'],'erase','Factory retired'],
    addRenewable:[['land','industry','restored'],'renewable','Renewable energy added'],removeRenewable:[['renewable'],'erase','Renewable unit removed']
  };
  function act(s,name,arg){
    let cost=0,msg='',tone='info',err='';
    if(name==='paint'){
      if(!arg||!own(brushes,arg.tool)||!Number.isInteger(arg.index)||!s.grid[arg.index])return 'Choose an editable tile and brush.';
      cost=costs[arg.tool];
    }else if(own(costs,name))cost=costs[name];
    if(s.budget<cost)return 'You need '+cost+' credits for this intervention.';
    if(name==='paint'){
      err=place(s,s.grid[arg.index],arg.tool);
    }else if(own(adjustments,name)){
      const [types,tool,label]=adjustments[name];
      const c=chooseCell(s,tool==='factory'&&s.policies.protectedHabitat?['land']:types,100+s.factoryCount+s.wetlandCount+s.forestSize+s.renewableCount);
      if(!c)return 'There are no eligible tiles for this action.';
      err=place(s,c,tool);msg=label+'.';tone=tool==='factory'?'bad':'info';
    }else if(name==='addFish'||name==='removeFish'){
      const d=name==='addFish'?1:-1;
      if(s.fishCount+d<0||s.fishCount+d>220)return d>0?'Fish capacity reached.':'There are no fish left to remove.';
      s.fishCount+=d;shift(s,'biodiversity',d*.3);
    }else if(name==='addCleanupDrone'){
      const c=s.grid.reduce((a,b)=>a.pollution>b.pollution?a:b);
      err=place(s,c,'cleanup');msg='A cleanup drone targeted the most polluted tile.';tone='good';
    }else if(name==='removeCleanupDrone'){
      if(!s.cleanupDrones)return 'No cleanup drones are deployed.';
      s.cleanupDrones--;
    }else if(name==='plantGreenCorridor'){
      if(!corridor(s))return 'There is no open land for a corridor.';
      msg='A green corridor connects suitable habitat.';tone='good';
    }else if(name==='rewild'){
      if(!rewild(s))return 'No eligible land for rewilding.';
      msg='Rewilding increased native richness and habitat diversity.';tone='good';
    }else if(name==='togglePolicy'){
      if(!own(policyLabels,arg))return 'Unknown policy.';
      const on=s.policies[arg]=!s.policies[arg];
      msg=policyLabels[arg]+(on?' enabled.':' disabled.');
      if(arg==='citizenScience'&&on&&!s.grantClaimed){
        s.grantClaimed=true;s.budget=Math.min(999,s.budget+20);msg+=' One-time grant awarded.';
      }
    }else if(name==='triggerEvent'||name==='triggerRandomEvent'){
      if(name==='triggerRandomEvent')arg=eventNames[Math.floor(random(s,10000+s.eventSerial++)*eventNames.length)];
      if(!eventNames.includes(arg))return 'Unknown event.';
      event(s,arg);
    }else if(name==='stressTest'){
      for(const key of ['heatwave','storm','drought'])event(s,key);
      msg='Compound stress test applied. Track resilience as the world recovers.';tone='bad';
    }else if(name==='setScenario'){
      if(!own(scenarios,arg))return 'Unknown scenario.';
      if(s.scenario!==arg&&arg==='coastal')floodplain(s);
      s.scenario=arg;msg=scenarios[arg]+' scenario selected.';
    }else if(name==='autoPlan'){
      const p=plan(s);
      if(!p.action)return p.reason;
      err=act(s,p.action);
      if(!err)log(s,'Eco-planner selected '+p.label.toLowerCase()+'. '+p.reason,'good');
      return err;
    }else return 'Unknown intervention.';
    if(err)return err;
    s.budget-=cost;
    if(msg)log(s,msg,tone);
    recount(s);record(s);return '';
  }
  function plan(s){
    const options=[];
    const offer=(action,label,reason,score,possible=true)=>{
      if(possible&&s.budget>=costs[action])options.push({action,label,reason,cost:costs[action],score});
    };
    const land=s.grid.some(c=>c.type==='land'),room=land||s.grid.some(c=>c.type==='restored');
    offer('addWetland','Add a wetland','Wetlands reduce runoff and store water during dry periods.',100-s.waterQuality+s.drought*.6+s.algaeBloom*.4,room||s.grid.some(c=>c.type==='water'));
    offer('addRenewable','Add renewable energy','Clean generation offsets industrial emissions.',100-s.airQuality+s.temperatureAnomaly*14,room||s.factoryCount>0);
    offer('rewild','Rewild habitats','Native species help rebuild biodiversity and resist invasions.',100-s.biodiversity+s.invasivePressure*.5,room);
    offer('plantGreenCorridor','Plant a green corridor','Longer connected patches allow wildlife to move between habitats.',100-s.connectivity,land);
    offer('addCleanupDrone','Deploy a cleanup drone','Target pollution hotspots and reduce plastic accumulation.',s.pollutionLoad+s.microplastics*.55,s.cleanupDrones<18);
    offer('addTrees','Plant trees','More canopy provides shade and stores carbon.',9,room);
    offer('removeFactory','Retire a factory','Reduce emissions at source without spending credits.',s.pollutionLoad*.82,s.factoryCount>0);
    offer('addFish','Add a fish','Replenish fish stocks with no budget cost.',1,s.fishCount<220&&s.waterQuality>45);
    options.sort((a,b)=>b.score-a.score);
    if(!options.length)return {action:'',label:'Wait for recovery',reason:'No suitable action is affordable right now.',cost:0};
    const {score,...best}=options[0];return best;
  }
  // Synchronous pollution diffusion plus runoff from the surrounding catchment.
  // Only indices are aggregated here. This is not a mass balance in physical units.
  function spatial(s,summer){
    const g=s.grid,heat=s.temperatureAnomaly*6+s.drought*.2+summer*8;
    const scrub=s.policies.filters ? .45:1;
    let waterLoad=0,waters=0,habitatHealth=0,habitat=0,runoff=0,landMoisture=0,land=0;
    for(let i=0;i<N;i++){
      const c=g[i],n=near[i],t=c.type;
      let industry=0,plants=0,ponds=0,load=0;
      for(let j=0;j<n.length;j++){
        const other=g[n[j]],u=other.type;
        if(u==='industry')industry++;
        if(green(u))plants++;
        if(wet(u))ponds++;
        load+=other.pollution;
      }
      const factory=t==='industry',marsh=t==='wetland',aquatic=t==='water',nature=green(t);
      const wash=(aquatic||marsh) ? .018+s.stormPulse*.13:0;
      const exposure=industry*scrub;
      const movement=(load/n.length-c.pollution)*.075+exposure*(.14+wash);
      const decay=.012+plants*.0015+(marsh ? .085:nature ? .013:0)+s.cleanupDrones*.003;
      nextPollution[i]=clamp(c.pollution*(1-decay)+movement+(factory?4.6*scrub:0));
      if(!aquatic&&ponds)runoff+=c.pollution*ponds*(marsh ? .08:.4)*(1+s.stormPulse*2);
      c.heat=approach(c.heat,27+heat+(factory?35:0)+industry*4-plants*1.45-(aquatic?9:nature?5:0),.075);
      c.moisture=aquatic?100:approach(c.moisture,marsh?91-s.drought*.28:s.soilMoisture+ponds*2.4+plants*.8-c.heat*.19,.085);
      c.health=approach(c.health,(factory?46:nature?82:74)+c.moisture*.21-c.pollution*.8-c.heat*.38-(nature?s.invasivePressure*.14:0),.046);
      c.age=Math.min(1,c.age+.002);
      if(nature){habitat++;habitatHealth+=c.health}
      if(aquatic){waters++;waterLoad+=nextPollution[i]}
      if(!wet(t)){land++;landMoisture+=c.moisture}
    }
    for(let i=0;i<N;i++)g[i].pollution=nextPollution[i];
    return {habitat:habitatHealth/(habitat||1),water:waters?waterLoad/waters:100,runoff:runoff/120,
      moisture:land?landMoisture/land:0,waters};
  }
  function step(s){
    s.tick++;
    const [drift,growth,fishGrowth,dry,surge,warming,limit]=rates[s.scenario],p=s.policies;
    const summer=Math.sin((s.tick-3)*Math.PI/12);
    const local=spatial(s,summer),f=s.forestSize,w=s.wetlandCount,d=s.cleanupDrones,r=s.renewableCount;
    const facilities=s.factoryCount*(p.filters ? .48:1)*(p.carbonTax ? .72:1);
    const emissions=Math.max(0,facilities*1.18-r*.58-f*.0008-w*.051);
    s.runoff=clamp(local.runoff+facilities*1.22+s.drought*.07-w*.21-f*.0006+s.stormPulse*13);
    s.pollutionLoad=approach(s.pollutionLoad,6+emissions*3.35+s.runoff*.42+local.water*.28-d*4-w*.13,.068);
    s.microplastics=approach(s.microplastics,s.factoryCount*1.42-d*5-w*.1,.021);
    s.airQuality=approach(s.airQuality,93+f*.002+w*.07-emissions*3.12-s.pollutionLoad*.12+r*.22,.09);
    s.temperatureAnomaly=clamp(s.temperatureAnomaly+(.72+warming+emissions*.136+s.drought*.009-f*.00021-r*.014-w*.009+summer*.42-s.temperatureAnomaly)*.048,-1.5,6);
    const temp=Math.max(0,s.temperatureAnomaly);
    s.drought=approach(s.drought,summer*10+temp*10+warming*8-w*.28-f*.002,.043);
    s.soilMoisture=approach(s.soilMoisture,42+w*.58+f*.004+local.moisture*.12-s.drought*.55-temp*4-summer*9,.094);
    s.fireRisk=clamp(s.drought*.68+temp*9+Math.max(0,summer)*7-s.soilMoisture*.25);
    s.algaeBloom=approach(s.algaeBloom,s.runoff*1.3+temp*5+Math.max(0,summer)*4-w*.16-s.fishCount*.06,.06);
    s.waterQuality=approach(s.waterQuality,88+w*.43+d*.78-s.runoff*.94-s.microplastics*.47-s.algaeBloom*.55-local.water*.46-s.drought*.17,.07);
    s.invasivePressure=approach(s.invasivePressure,Math.max(0,75-s.biodiversity)*.72+temp*2+(100-s.connectivity)*.1-(p.protectedHabitat?10:0),.026);
    const habitat=Math.min(26,f*.012)+Math.min(12,w*.52)+s.waterQuality*.18+s.airQuality*.115+s.connectivity*.11+local.habitat*.18-s.invasivePressure*.25-s.pollutionLoad*.17+(p.protectedHabitat?7:0);
    s.biodiversity=approach(s.biodiversity,habitat,p.protectedHabitat ? .033:.026);
    s.geneticDiversity=approach(s.geneticDiversity,s.connectivity*.6+s.biodiversity*.4+(p.protectedHabitat?6:0),.019);
    s.nativeRichness=approach(s.nativeRichness,s.biodiversity-s.invasivePressure*.7,.018);
    s.resilience=approach(s.resilience,s.biodiversity*.32+s.waterQuality*.22+s.airQuality*.18+s.soilMoisture*.16+s.geneticDiversity*.12,.03);
    const a=s.species;
    a.pollinators=approach(a.pollinators,s.nativeRichness*.45+f*.012+s.biodiversity*.25-s.pollutionLoad*.18,.035);
    a.amphibians=approach(a.amphibians,s.waterQuality*.32+w*1.65-s.microplastics*.22-s.drought*.18,.035);
    a.birds=approach(a.birds,s.birdCount+f*.008+s.biodiversity*.15+a.pollinators*.07+s.fishCount*.03-s.pollutionLoad*.1,.03);
    a.apex=approach(a.apex,s.biodiversity*.07+s.geneticDiversity*.035+s.fishCount*.025+a.birds*.04-s.invasivePressure*.04,.024);
    if(random(s,1)<growth&&s.soilMoisture>42&&s.pollutionLoad<70){
      const c=chooseCell(s,['land','restored'],2);
      if(c){setType(c,random(s,3)<.75||c.type==='restored'?'forest':'restored');recount(s)}
    }
    // Background expansion slows as regional capacity is filled. Manual
    // construction remains available above this scenario-specific ceiling.
    const available=Math.max(0,1-s.factoryCount/(limit*(p.carbonTax ? .66:1)));
    if(random(s,4)<drift*available*(p.carbonTax ? .42:1)){
      const c=chooseCell(s,p.protectedHabitat?['land']:['land','restored','forest'],5);
      if(c){place(s,c,'factory');recount(s);log(s,'A new factory opened at '+(c.x+1)+', '+(c.y+1)+'.','bad')}
    }
    const habitatFish=local.waters?s.waterQuality-s.algaeBloom*.35-s.microplastics*.22+w*.8:0;
    if(habitatFish>62&&random(s,6)<fishGrowth)s.fishCount=Math.min(220,s.fishCount+1);
    if(habitatFish<38&&random(s,7)<.18)s.fishCount=Math.max(0,s.fishCount-1);
    if(s.airQuality<32&&random(s,8)<.14)s.birdCount=Math.max(0,s.birdCount-1);
    if(s.biodiversity>72&&random(s,9)<.04)s.birdCount=Math.min(220,s.birdCount+1);
    s.budget=clamp(s.budget+(p.citizenScience ? .12:.04)+s.serviceIndex*.002-s.factoryCount*.004,0,999);
    s.stormPulse=s.stormPulse<.01?0:s.stormPulse*.72;
    if(s.tick%24===0){
      if(random(s,10)<dry+temp*.015)event(s,'drought');
      if(random(s,11)<surge)event(s,'storm');
      if(s.fireRisk>72&&random(s,12)<.16){
        let lost=0;
        for(let i=0;i<8;i++){
          const c=chooseCell(s,['forest'],50+i);
          if(!c)break;
          setType(c,'land');lost++;
        }
        if(lost){recount(s);shift(s,'airQuality',-8);log(s,'Wildfire burned '+lost+' forest tiles.','bad')}
      }
      if(s.algaeBloom>65&&random(s,13)<.22)event(s,'algae');
      if(s.biodiversity<35&&random(s,14)<.18)event(s,'invasive');
    }
    s.recoveryLag=clamp(s.recoveryLag*.92+Math.max(0,s.lastResilience-s.resilience)*.4);
    s.lastResilience=s.resilience;
    record(s);
    return s;
  }
  // Snapshots contain simulation data only. Parsing rebuilds exactly the allowed
  // schema in a new object, so a broken file cannot partially replace a live world.
  const snapshot=s=>JSON.stringify({version:3,state:s});
  function parse(str){
    if(typeof str!=='string'||!str.trim())throw Error('Choose a JSON file or paste a snapshot.');
    if(str.length>3000000)throw Error('Snapshot exceeds 3 MB.');
    let input;
    try{input=JSON.parse(str)}catch{throw Error('This is not valid JSON.')}
    const check=(ok,key)=>{if(!ok)throw Error('Invalid snapshot field — '+key+'.')};
    const object=(o,k)=>{check(o&&typeof o==='object'&&!Array.isArray(o),k);return o};
    const num=(v,key,a=0,b=100,whole=false)=>{check(Number.isFinite(v)&&v>=a&&v<=b&&(!whole||Number.isInteger(v)),key);return v};
    const bool=(v,k)=>{check(typeof v==='boolean',k);return v};
    const plain=(v,k)=>{check(typeof v==='string'&&v.length<=500&&!/[<>]/.test(v),k);return v};
    object(input,'file');
    const legacy=input.version===undefined||input.version===2;
    check(legacy||input.version===3,'version');
    const src=object(input.state,'world');
    check(typeof src.scenario==='string'&&own(scenarios,src.scenario),'scenario');
    const s=base(legacy?4281:num(src.seed,'seed',0,4294967295,true),src.scenario);
    s.layout=legacy?'classic':(src.layout??'valley');
    check(['valley','classic'].includes(s.layout),'layout');
    const top=legacy?input:src;
    s.tick=num(src.tick,'tick',0,Number.MAX_SAFE_INTEGER-1,true);
    s.paused=bool(src.paused,'paused');
    check([1,5,10,25].includes(top.speedMultiplier),'speed');
    s.speedMultiplier=top.speedMultiplier;
    check(typeof src.selectedTool==='string'&&(own(brushes,src.selectedTool)||['inspect','pan'].includes(src.selectedTool)),'tool');
    s.selectedTool=src.selectedTool;
    s.airQuality=num(top.airQuality,'air');
    s.fishCount=num(top.fishCount,'fish',0,220,true);s.birdCount=num(top.birdCount,'birds',0,220,true);
    s.budget=Math.min(999,num(src.budget,'budget',0,legacy?Number.MAX_SAFE_INTEGER:999));
    s.temperatureAnomaly=num(src.temperatureAnomaly,'temperature',-1.5,6);
    s.cleanupDrones=num(src.cleanupDrones,'drones',0,18,true);
    s.stormPulse=num(src.stormPulse,'storm pulse',0,1);
    for(const k of ['waterQuality','biodiversity','resilience','soilMoisture','pollutionLoad','microplastics','algaeBloom',
      'invasivePressure','drought','fireRisk','geneticDiversity','nativeRichness','recoveryLag','lastResilience'])s[k]=num(src[k],k);
    for(const k of ['policies','species']){
      const nested=object(src[k],k);
      for(const key of Object.keys(s[k]))s[k][key]=k==='policies'?bool(nested[key],key):num(nested[key],key);
    }
    s.grantClaimed=legacy?s.policies.citizenScience:bool(src.grantClaimed,'grant');
    const grid=legacy?(input.grid??src.grid):src.grid;
    check(Array.isArray(grid)&&grid.length===N,'34 × 22 grid');
    for(let i=0;i<N;i++){
      const c=object(grid[i],'tile');
      check(c.x===i%W&&c.y===Math.floor(i/W)&&kinds.includes(c.type),'tile '+i);
      s.grid.push({x:c.x,y:c.y,type:c.type,health:num(c.health,'health'),heat:num(c.heat,'heat'),
        pollution:num(c.pollution,'pollution'),moisture:num(c.moisture,'moisture'),age:num(c.age,'age',0,1)});
    }
    if(!legacy){
      s.eventSerial=num(src.eventSerial,'event counter',0,Number.MAX_SAFE_INTEGER,true);
      s.runoff=num(src.runoff,'runoff');
      check(Array.isArray(src.history)&&src.history.length>0&&src.history.length<=720,'history');
      check(Array.isArray(src.log)&&src.log.length<=100,'event log');
      const ranges={temperature:[-1.5,6],carbon:[0,9999],budget:[0,999],fish:[0,220,true]};
      src.history.forEach((entry,i)=>{
        const row=object(entry,'history row');
        check(row.tick===s.tick-src.history.length+1+i&&row.tick>=0,'history sequence');
        const out={tick:row.tick};
        for(const k of ['air','water','bio','resilience','services','pollution','risk','temperature','carbon','budget','fish','connectivity']){
          out[k]=num(row[k],'history '+k,...(ranges[k]||[]));
        }
        s.history.push(out);
      });
      for(const entry of src.log){
        const row=object(entry,'event');
        check(['good','info','bad'].includes(row.tone),'event type');
        s.log.push({tick:num(row.tick,'event time',0,s.tick,true),message:plain(row.message,'event text'),tone:row.tone});
      }
      s.lastEvent=plain(src.lastEvent,'last event');
    }else log(s,'Legacy world loaded. New history starts here with seed 4281.');
    recount(s);record(s);return s;
  }
  return Object.freeze({create,step,act,plan,missions,boundaries,snapshot,parse,costs:Object.freeze(costs),scenarios:Object.freeze(scenarios)});
})();
if(typeof module!=='undefined')module.exports=Eco;
