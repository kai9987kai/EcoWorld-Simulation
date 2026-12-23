// Optional integration suite. Install Playwright and its Chromium build first.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
assert.ok(fs.readFileSync(path.resolve(__dirname,'..','Main.html')).equals(fs.readFileSync(path.resolve(__dirname,'..','index.html'))));
const url=pathToFileURL(path.resolve(__dirname,'..','Main.html')).href;
async function run(){
 const cfg=process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{};
 const browser=await chromium.launch({headless:true,...cfg});
 try{
  console.log('Chromium '+browser.version());
  const errors=[],outbound=[];
  const page=await browser.newPage({viewport:{width:1440,height:900},offline:true,acceptDownloads:true});
  const watch=p=>{p.setDefaultTimeout(12000);p.on('pageerror',e=>{errors.push(e.stack);console.log(e.message)});p.on('request',r=>{if(/^https?:/.test(r.url()))outbound.push(r.url())})};
  watch(page);
  const click=k=>page.locator(k).click();
  const get=x=>page.evaluate(x);
  const save=async k=>{
    const [d]=await Promise.all([page.waitForEvent('download'),click(k)]);
    return fs.readFileSync(await d.path())
  };
  await page.goto(url);
  await click('#pauseButton');assert.ok(await get('s.paused'));const t0=await get('s.tick');
  await click('#step');assert.equal(await get('s.tick'),t0+1);
  await click('[data-speed="25"]');assert.equal(await get('s.speedMultiplier'),25);
  await click('#pauseButton');await page.waitForTimeout(600);await click('#pauseButton');assert.ok(await get('s.tick')>=t0+6);
  console.log('PASS pause, step, speed and resume');
  await click('#saves');await click('#resetWorld');await click('#pauseButton');
  const target=await get("s.grid.findIndex(c=>c.type==='land'&&c.x>10&&c.x<22&&c.y>7)");
  const at=await page.evaluate(i=>{const r=canvas.getBoundingClientRect(),[x,y]=Landscape.pos(i);return [r.left+view.dx+view.sx*x,r.top+view.dy+view.sy*y]},target);
  const tile=()=>get('s.grid['+target+'].type');
  await page.mouse.click(...at);assert.equal(await tile(),'forest');assert.equal(await get('s.budget'),118);
  await click('#undo');assert.equal(await tile(),'land');assert.equal(await get('s.budget'),120);
  await click('#redo');assert.equal(await tile(),'forest');
  for(const [k,want] of Object.entries({wetland:'wetland',factory:'industry',renewable:'renewable',restore:'restored',water:'water',cleanup:'water',erase:'land'})){
    await click('[data-tool='+k+']');await page.mouse.click(...at);assert.equal(await tile(),want);
  }
  assert.equal(await get('s.cleanupDrones'),1);
  await click('[data-tool=inspect]');await page.mouse.click(...at);assert.equal(await get('selected'),target);
  await click('#unpin');await click('[data-tool=restore]');await page.mouse.move(...at);await page.mouse.down();await page.mouse.move(at[0]+150,at[1],{steps:7});await page.mouse.up();
  assert.match(await get('s.lastEvent'),/Restore · [3-9] tiles/);
  await page.keyboard.press('Control+z');assert.equal(await tile(),'land');
  await page.keyboard.press('i');await page.keyboard.press('ArrowRight');assert.equal(await get('selected'),target+1);
  await click('#zoomIn');assert.ok(await get('view.zoom>1'));await click('#zoomValue');assert.equal(await get('view.zoom'),1);
  await click('#focusWorld');await page.keyboard.press('Escape');assert.equal(await get("document.body.classList.contains('focus')"),false);
  console.log('PASS all brushes, drag interpolation, undo, redo, inspection, keyboard and zoom');
  await click('#layerButton');await click('#grid');await click('#overview');await click('#dusk');
  const png=await save('#capture');assert.equal(png.readUInt32BE(16),2176);assert.equal(png.readUInt32BE(20),1408);
  for(const k of ['health','pollution','moisture','heat','habitat','world']){await click('#layerButton');await click('[data-layer='+k+']');assert.equal(await get('layer'),k)}
  await click('#layerButton');await click('#dusk');await click('#grid');await click('#overview');await click('#closeLayer');
  await click('[data-act=addWetland]');await click('[data-act=removeWetland]');await click('#corridor');await click('#rewild');
  await click('#filtersSwitch');assert.ok(await get('s.policies.filters'));
  await page.selectOption('#scenarioSelect','climate');assert.equal(await get('s.scenario'),'climate');
  await click('#actPlan');assert.match(await get('s.lastEvent'),/Eco-planner/);
  await click('[data-insight=biodiversity]');assert.ok(await get("tab==='insights'"));
  assert.equal(await page.locator('.mission').count(),6);assert.equal(await page.locator('#boundaries .meter').count(),5);
  assert.ok(await get("['webChart','trendChart','servicesChart'].every(i=>$(i).getAttribute('aria-label').length>20)"));
  await click('[data-key=water]');assert.ok(await get("!visibleKeys.has('water')"));
  const csv=await save('#csvLive');assert.ok(csv.toString().includes('seed,year,tick,air,water,bio'));
  console.log('PASS layers, night view, PNG, scenario, policy, planner, charts, missions and history CSV');
  await click('#saves');await click('#export');let json=await page.inputValue('#snapshotBox');const state=await get('JSON.stringify(s)');
  assert.deepEqual(JSON.parse(json).state,JSON.parse(state));
  const file=await save('#jsonSave');assert.equal(file.toString(),json);
  await click('#localSave');assert.ok(await get("localStorage.getItem(saveKey)===Eco.snapshot(s)"));
  await page.fill('#snapshotBox','{"version":999}');await click('#import');assert.equal(await get('JSON.stringify(s)'),state);assert.ok(await get("$('dialogMsg').classList.contains('bad')"));
  await page.fill('#snapshotBox',json);await click('#import');assert.deepEqual(await get('s'),JSON.parse(state));
  await click('#step');await click('#saves');await click('#localOpen');assert.deepEqual(await get('s'),JSON.parse(state));
  await click('#step');await click('#saves');await page.setInputFiles('#jsonFile',{name:'world.json',mimeType:'application/json',buffer:file});
  await page.locator('#modal').waitFor({state:'hidden'});assert.deepEqual(await get('s'),JSON.parse(state));
  console.log('PASS local checkpoint, JSON download, file and text import, invalid input rollback');
  await click('[data-tab=lab]');await page.fill('#seed','1117');await page.selectOption('#startScenario','industrial');await click('#newWorld');await click('#pauseButton');
  assert.equal(await get('s.seed'),1117);
  await page.selectOption('#eventChoice','storm');await click('#inject');assert.equal(await get('s.stormPulse'),1);await click('#compound');assert.ok(await get('s.drought')>=24);
  await page.selectOption('#horizon','10');await click('#shock');const before=await get('JSON.stringify(s)');
  await click('#forecast');await click('[data-tab=manage]');await page.waitForFunction(()=>!!forecastResult);await click('[data-tab=lab]');
  assert.ok(await get("$('duelChart').getAttribute('aria-label').includes('comparison')"));
  assert.equal(await get('JSON.stringify(s)'),before);
  const paired=await save('#csvDuel');assert.equal(paired.toString().trim().split('\n').length,483);
  await click('#applyForecast');assert.ok(await get('s.policies.carbonTax&&s.policies.filters'));assert.ok(await page.isDisabled('#applyForecast'));
  await page.selectOption('#horizon','1');await click('#rankArea summary');await click('#rank');
  await page.waitForSelector('#rankList button');assert.ok(await page.locator('#rankList button').count()>=12);
  await page.locator('#rankList button').first().click();assert.equal(await get('forecastResult.trial.length'),25);
  await page.selectOption('#horizon','50');await click('#forecast');await click('#forecast');await page.waitForFunction(()=>!controller);
  assert.equal(await get('forecastResult'),null);
  console.log('PASS lab setup, shocks, paired forecasts, hidden chart redraw, CSV, apply-once, ranking and cancellation');
  await page.selectOption('#layout','classic');await page.selectOption('#startScenario','balanced');await click('#newWorld');await click('#pauseButton');
  assert.ok(await get("s.layout==='classic'&&s.factoryCount===0&&s.renewableCount===0"));
  assert.ok(await get("['addTrees','removeTrees','addFactory','removeFactory','addFish','removeFish','addWetland','removeWetland','addRenewable','removeRenewable','addCleanupDrone','removeCleanupDrone','plantGreenCorridor','rewild','togglePolicy','setScenario','togglePause','toggleSpeed','triggerRandomEvent','resetWorld','autoPlan','stressTest','exportSnapshot','importSnapshot','setTool'].every(k=>typeof window[k]==='function')"));
  assert.ok(await get("(()=>{const j=exportSnapshot();return importSnapshot(j)&&Eco.snapshot(s)===j})()"));
  console.log('PASS classic terrain, original control entry points and wrapper round trip');
  const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,offline:true});
  watch(mobile);await mobile.goto(url);await mobile.tap('#pauseButton');await mobile.tap('[data-tool=inspect]');await mobile.touchscreen.tap(194,300);
  assert.ok(await mobile.isVisible('#inspector'));await mobile.tap('#unpin');await mobile.tap('[data-tool=factory]');await mobile.touchscreen.tap(194,300);assert.equal(await mobile.evaluate('s.factoryCount'),4);
  for(const width of [320,360,390,540,768,860,900,1024,1280,1600]){
    await page.setViewportSize({width,height:800});await page.selectOption('#scenarioSelect','biodiversity');
    const overflow=await get("Array.from(document.querySelectorAll('header,#tabs,#dock,#panel,#hud,.metric')).filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.id||e.className||e.tagName)");
    assert.deepEqual(overflow,[],'Overflow at width '+width+' '+overflow.join(','));
  }
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  console.log('PASS mobile touch, ten viewport widths, no page exceptions or network requests');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});

