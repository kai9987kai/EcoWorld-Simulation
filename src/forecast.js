/**
 * Single paired simulation, 24 ticks per model year. The branches inherit
 * identical grid, history, seed, tick and active policies. A one-time action
 * is applied only to trial at the starting tick. Both branches then follow
 * Eco.step without further intervention, apart from the optional shared shock.
 * Eco supplies the time-indexed random draws. Endogenous events, placement
 * and damage may differ as the states diverge. This is one scenario, with
 * no fitted probabilities or confidence bounds.
 */
const Forecast = (() => {
  'use strict';
  const options = Object.freeze({
    rewild: 'Rewild', plantGreenCorridor: 'Green corridor',
    addRenewable: 'Renewable energy', addWetland: 'Wetland',
    addCleanupDrone: 'Cleanup drone', addFactory: 'Factory', addTrees: 'Trees', removeFactory:'Retire a factory', addFish:'Add a fish',
    filters: 'Factory filters', carbonTax: 'Carbon price',
    protectedHabitat: 'Protected habitat', citizenScience: 'Citizen science',
    transition: 'Energy transition', sanctuary: 'Wildlife sanctuary',
    cleanup: 'Water cleanup', none: 'No intervention'
  });
  const labels = {
    rewild: 'Rewild one area', plantGreenCorridor: 'Plant one green corridor',
    addRenewable: 'Add one renewable unit', addWetland: 'Add one wetland',
    addCleanupDrone: 'Deploy one cleanup drone', addFactory: 'Add one factory',
    addTrees: 'Plant one forest tile', removeFactory:'Retire one factory', addFish:'Add one fish', none: 'Leave both worlds unchanged',
    cleanup: 'Add two wetlands and deploy one cleanup drone'
  };
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const clone = s => typeof structuredClone === 'function' ? structuredClone(s) : JSON.parse(JSON.stringify(s));

  function describe(s,key) {
    if (!own(options,key)) return 'Unknown intervention.';
    if (own(labels,key)) return labels[key] + '.';
    if (key === 'transition') return 'Enable factory filters and carbon pricing. Keep either policy already in force.';
    if (key === 'sanctuary') return (s.policies.protectedHabitat ? 'Keep' : 'Enable') +
      ' habitat protection, rewild and plant one green corridor.';
    return (s.policies[key] ? 'Disable ' : 'Enable ') + options[key].toLowerCase() + '.';
  }

  // Work on an unpublished copy. Partial bundles and rejected placements
  // cannot spend budget, move the random stream or change the live log.
  function stage(s,key) {
    const description = describe(s,key);
    const reject = error => ({description,cost:0,error});
    if (!own(options,key)) return reject(description);
    const trial = clone(s);
    let actions;
    switch (key) {
      case 'none': actions = []; break;
      case 'cleanup': actions = ['addWetland','addWetland','addCleanupDrone']; break;
      case 'transition':
        actions = ['filters','carbonTax'].filter(policy => !s.policies[policy]);
        if (!actions.length) return reject('Factory filters and carbon pricing are already on.');
        break;
      case 'sanctuary':
        actions = ['rewild','plantGreenCorridor'];
        if (!s.policies.protectedHabitat) actions.unshift('protectedHabitat');
        break;
      default: actions = [key];
    }
    for (const action of actions) {
      const error = own(trial.policies,action) ? Eco.act(trial,'togglePolicy',action) : Eco.act(trial,action);
      if (error) return reject(error);
    }
    return {trial,description,cost:Math.round((s.budget-trial.budget)*1e8)/1e8,error:''};
  }
  function preview(s,key) {
    const {description,cost,error} = stage(s,key);
    return {description,cost,error};
  }
  function apply(s,key) {
    const {trial,error} = stage(s,key);
    if (!error && key !== 'none') Object.assign(s,trial);
    return error;
  }
  const point = s => ({
    tick:s.tick, air:s.airQuality, water:s.waterQuality, bio:s.biodiversity,
    resilience:s.resilience, services:s.serviceIndex, pollution:s.pollutionLoad,
    risk:s.tippingRisk, temperature:s.temperatureAnomaly, carbon:s.carbonStorage,
    budget:s.budget, fish:s.fishCount, connectivity:s.connectivity
  });
  async function run(s,{key,years,stress=false,onProgress,signal}) {
    const check = () => {
      if (signal?.aborted) throw new DOMException('Forecast cancelled.','AbortError');
    };
    check();
    const steps = Number(years)*24;
    if (!Number.isInteger(steps) || steps < 1 || steps > 2400)
      throw new Error('Choose a forecast of 1 to 2,400 whole ticks.');
    if (stress && steps < 12) throw new Error('The shared shock needs at least half a year.');
    const {trial:b,cost,description,error} = stage(s,key);
    if (error) throw new Error(error);
    const a = clone(s);
    const base = [point(a)], trial = [point(b)];
    const setup = {
      seed:a.seed, scenario:a.scenario, layout:a.layout||'valley', initial_tick:a.tick, years:steps/24,
      intervention:key, net_cost:cost, shock_tick:stress ? a.tick+12 : '',
      ...a.policies, description
    };
    onProgress?.(0);
    let last = performance.now();
    for (let i=1;i<=steps;i++) {
      check();
      Eco.step(a);
      Eco.step(b);
      if (stress && i === 12) {
        for (const branch of [a,b]) {
          const failure = Eco.act(branch,'stressTest');
          if (failure) throw new Error(failure);
        }
      }
      base.push(point(a));
      trial.push(point(b));
      if (i<steps && (i%48 === 0 || performance.now()-last >= 14)) {
        onProgress?.(i/steps);
        await new Promise(resolve => setTimeout(resolve,0));
        last = performance.now();
      }
    }
    check();
    onProgress?.(1);
    return {base,trial,cost,description,setup};
  }
  // Long-form CSV. Policy flags in setup refer to the pre-intervention world.
  function csv({base,trial,setup}) {
    const encode = v => typeof v === 'string' ? '"' + v.replaceAll('"','""') + '"' : String(v);
    const fields = Object.keys(base[0]);
    const rows = [[...Object.keys(setup),'branch',...fields].join(',')];
    const prefix = Object.values(setup).map(encode).join(',') + ',';
    for (let i=0;i<base.length;i++) {
      for (const [name,p] of [['base',base[i]],['trial',trial[i]]])
        rows.push(prefix + name + ',' + fields.map(k => encode(p[k])).join(','));
    }
    return rows.join('\r\n') + '\r\n';
  }
  return Object.freeze({options,describe,preview,apply,run,csv});
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Forecast;
