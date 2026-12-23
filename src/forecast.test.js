'use strict';
// Run against the bundled engine with node forecast.test.js.
// Pass --mock to isolate branching, cancellation and transaction logic.
const assert = require('node:assert/strict');
const mock = process.argv.includes('--mock');
if (mock) {
  global.Eco = {
    create:seed=>({seed,scenario:'balanced',tick:0,budget:120,airQuality:95,waterQuality:89,biodiversity:72,
      resilience:76,serviceIndex:65,pollutionLoad:9,tippingRisk:10,temperatureAnomaly:.2,carbonStorage:1200,
      fishCount:10,connectivity:68,policies:{filters:false,carbonTax:false,protectedHabitat:false,citizenScience:false}}),
    step(s) { s.tick++; s.waterQuality -= (s.seed % (s.tick+1))/100; },
    act(s,name,arg) {
      const cost = {rewild:22,plantGreenCorridor:18,addWetland:5,addCleanupDrone:4}[name] || 0;
      if (s.budget<cost) return 'Insufficient credits';
      s.budget-=cost;
      if (name==='togglePolicy') s.policies[arg]=!s.policies[arg];
      if (name==='stressTest') s.waterQuality-=12;
      return '';
    }
  };
} else {
  const fs = require('node:fs');
  const read = name => fs.readFileSync(require('node:path').join(__dirname,name+'.js'),'utf8');
  // Use the same lexical scope and load order as the standalone HTML.
  global.Eco = Function('module',read('terrain')+'\n'+read('engine')+'\nreturn Eco;')(undefined);
}
const Forecast = require('./forecast.js');
(async()=>{
  const s = Eco.create(4281);
  const copy = structuredClone(s);
  const cfg = {key:'none',years:1,stress:true};
  const progress = [];
  const r = await Forecast.run(s,{...cfg,onProgress:p=>progress.push(p)});
  assert.deepEqual(r.base,r.trial);
  assert.equal(r.base.length,25);
  assert.equal(r.setup.shock_tick,12);
  assert.equal(progress[0],0);
  assert.equal(progress.at(-1),1);
  const control = await Forecast.run(s,{...cfg,stress:false});
  assert.deepEqual(r.base.slice(0,12),control.base.slice(0,12));
  assert.notDeepEqual(r.base[12],control.base[12]);
  const config = {...cfg,key:'sanctuary'};
  const a = await Forecast.run(s,config);
  assert.equal(a.cost,40);
  assert.deepEqual(r.base,a.base);
  assert.deepEqual(a,await Forecast.run(s,config));
  assert.equal(Forecast.csv(a).trim().split('\r\n').length,51);
  assert.ok(!Forecast.csv(a).match(/NaN|undefined/));
  assert.deepEqual(s,copy);
  const broke = structuredClone(s);
  broke.budget=24;
  const before = structuredClone(broke);
  assert.ok(Forecast.apply(broke,'sanctuary'));
  assert.deepEqual(broke,before);
  await assert.rejects(Forecast.run(broke,config));
  assert.deepEqual(broke,before);
  assert.ok(Forecast.apply(s,'__proto__'));
  const abort = new AbortController();
  await assert.rejects(Forecast.run(s,{...config,signal:abort.signal,onProgress:()=>abort.abort()}),{name:'AbortError'});
  assert.deepEqual(s,copy);
  assert.equal(Forecast.preview(s,'cleanup').cost,14);
  assert.equal(Forecast.apply(s,'filters'),'');
  assert.equal(Forecast.apply(s,'transition'),'');
  assert.ok(s.policies.filters && s.policies.carbonTax);
  assert.equal(Forecast.apply(s,'filters'),'');
  assert.equal(s.policies.filters,false);
  console.log('Forecast checks passed using '+(mock?'mock model':'bundled model'));
})().catch(error=>{ console.error(error); process.exitCode=1; });
