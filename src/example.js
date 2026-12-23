// Reproduce a five-year comparison at tick zero. No browser or packages needed.
'use strict';
const fs = require('node:fs'), path=require('node:path');
global.Eco = require('./engine');
const Forecast = require('./forecast');
(async()=>{
 const source=Eco.create(4281,'balanced');
 const r=await Forecast.run(source,{key:'transition',years:5,stress:true});
 const a=r.base.at(-1), b=r.trial.at(-1);
 const CSV=Forecast.csv(r);
 fs.writeFileSync(path.join(__dirname,'comparison.csv'),CSV);
 console.log('Tick 0, seed 4281, balanced world. Filters + carbon price and a shared shock at tick 12. Simulated indices at tick 120.');
 for(const k of ['air','water','bio','resilience','services','risk','pollution']){
  console.log(k.padEnd(12),a[k].toFixed(3),b[k].toFixed(3),(b[k]-a[k]).toFixed(3));
 }
})().catch(e=>{ console.error(e);process.exitCode=1 });
