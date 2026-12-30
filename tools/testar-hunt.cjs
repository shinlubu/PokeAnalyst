// node tools/testar-hunt.cjs com Playwright e Chrome instalados.
const pw=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
const browser=await pw.chromium.launch({channel:'chrome',headless:true});
try{
const page=await browser.newPage({viewport:{width:1390,height:950}});
page.setDefaultTimeout(15000);
const errors=[]; page.on('pageerror',e=>errors.push(e.message));
await page.goto(require('url').pathToFileURL(require('path').join(__dirname,'../index.html')).href);
const click=id=>page.locator(id).first().click(),field=(id,v)=>page.fill(id,String(v)),read=id=>page.inputValue(id);
const sessions=await page.evaluate(()=>{
pveMode=true;
const counts=[[48,60,61,60,60,61,60,61,61,37],[119,166,90],[2,176,177,45],[56,129,130,130,130,130,131,131,132,132,132,132,133,133,134,133,135,134,135,135,136,136,136,136,137,137,138,138,138,139,139,139,139,140,141,140,141,142,141,142,143,142,143,144,144,144,144,145,145,146,145,147,146,147,147,148,148,148,149,149,149,150,150,151,60]];
const results=[];
for (let [i,[mon,target,l,power,quality,iv,day,speed,real]] of [
  ['Charizard','Snover',1160,2,1.6,[27,27,27,27,27,27],'',2,624],
  ['Alolan Raichu','Wingull',1021,1,1.725,[24,31,5,26,20,28],'ELECTRIC',1,1026],
  ['Blastoise','Numel',915,2,1.6,[27,27,27,27,27,27],'',1,1025],
  ['Tyranitar','Torchic',783,4,1.446,[3,22,12,29,23,21],'GROUND',1,738]
].entries()){
  dayType=day;
  let time=0,kills=0,r;
  const ivs=Object.fromEntries(['hp','atk','def','spatk','spdef','spd'].map((k,i)=>[k,iv[i]]));
  for (const n of counts[i]){
    r=estimate(speciesByName.get(mon),[speciesByName.get(target)],{level:l++,ivs,power,quality},speed);
    time+=n/r.pace;kills+=n;
  }
  results.push({mon,kills,rate:kills/time*3600,real,details:r.single});
}
return results;
});
const expected=[643,1039,965,753];
sessions.forEach(({mon,rate,real},i)=>{
  assert.equal(Math.round(rate),expected[i],mon);
  console.log(mon,Math.round(rate),real);
});
const checks=await page.evaluate(()=>{
  const target=speciesByName.get('Snover'),char=speciesByName.get('Charizard');
  const ficha={power:2,quality:1.6,level:1169,ivs:{hp:27,atk:27,def:27,spatk:27,spdef:27,spd:27}};
  const sim=(extra={},speed=2)=>estimate(char,[target],{...ficha,...extra},speed).pace;
  const normal=sim();
  const {samples}=HuntModel.wild(target);
  const createSample=createHuntModel(HUNT_TIMES).wild(target).samples;
  const blocks=Array.from({length:32},(_,i)=>Array.from(samples.slice(i*32,i*32+32)));
  const sorted=blocks.map(block=>block.slice().sort((a,b)=>a-b).join());
  return [
    samples.length===1024,new Set(samples).size===32,new Set(sorted).size===1,
    new Set(blocks.map(b=>b.join())).size===32,
    samples.every((hp,i)=>hp===createSample[i]),
    Object.keys(HUNT_TIMES.targets).length===1049,
    huntSpecies.every(x=>HUNT_TIMES.targets[x.name]),
    HuntModel.wild(target).hp===55800,
    HuntModel.describe(target,2).wave===9,
    sim({},1)<=normal,sim({ao2:true})>normal,sim({aoe:true})>sim({ao2:true}),
    sim({tm:true})>0,sim({zmove:true,ztype:'FIRE',zcategory:'E'})>0,
    HuntModel.simulate(target,[],.6,1,'',0,0)===null
  ];
});
assert.ok(checks.every(Boolean),checks.join(','));
const spawn=await page.evaluate(()=>{
  const mon=speciesByName.get('Venusaur'),target=speciesByName.get('Sharpedo');
  const profile={level:1212,power:2,quality:1.6,ivs:{hp:27,atk:27,def:27,spatk:27,spdef:27,spd:27}};
  function simulate(extras,bike=1,flags={},damage=1) {
    const scenario={day:'POISON',shield:true,prey:{get:()=>({extras,damage,incoming:1})},
      bestiary:{factor:()=>1.0005}};
    return estimate(mon,[target],{...profile,...flags},bike,scenario);
  }
  const speeds=[1,2,2.2,2.6,3,3.5];
  return {
    plain:simulate(0), boosted:simulate(4),
    damage:[1,1.1,1.2,1.3,1.4,1.5,1].map(d=>Math.round(simulate(0,1,{},d).pace*3600)),
    map:HuntModel.describe(target,1,4),
    bikes:speeds.map(b=>simulate(4,b).pace),
    areas:[{aoe:true},{ao2:true},{aoe:true,zmove:true,ztype:'GRASS',zcategory:'E'}]
      .map(flags=>simulate(4,1,flags).single)
  };
});
assert.equal(spawn.map.seconds,(12*3.438+4*.5)/16);
assert.equal(Math.round(spawn.plain.pace*3600),883);
assert.equal(Math.round(spawn.boosted.pace*3600),966);
assert.deepEqual(spawn.damage,[883,902,922,940,958,973,883]);
assert.ok(spawn.boosted.single.idle<spawn.plain.single.idle);
assert.ok(spawn.boosted.single.fight>spawn.plain.single.fight);
assert.ok(spawn.bikes.every((v,i)=>!i || v>=spawn.bikes[i-1]));
// O caminho por bandos já conta os quatro extras, sem aplicar o desconto duas vezes.
assert.deepEqual(spawn.areas.map(a=>Math.round(a.pace*3600)),[1425,1240,1434]);
assert.ok(spawn.areas.every(a=>Math.abs(a.packSize-16/3)<1e-8));
console.log('Spawn +4 · Venusaur x Sharpedo',Math.round(spawn.boosted.pace*3600),'abates/h');
await page.reload();
await click('button[data-type="Planta"]');
await page.selectOption('#targetCombo','Planta / Gelo');
await page.selectOption('#targetPokemon','Snover');
await click('.hunt-settings summary');
await page.selectOption('#bike','2');
assert.match(await page.innerText('#travelTime'),/2,581.*9 por onda/);
await click('.stat-toggle');
assert.match(await page.innerText('#results'),/Caminhada e espera/);
const rates=()=>page.evaluate(()=>{
  const char=speciesByName.get('Charizard'),s=speciesByName.get('Snover'),w=speciesByName.get('Wingull');
  const profile={power:2,quality:1.6,level:1169,ivs:{hp:27,atk:27,def:27,spatk:27,spdef:27,spd:27}};
  return [estimate(char,[s],profile).pace,estimate(char,[w],profile).pace,
    // Testa o retorno de um atacante fraco. A referência média já acompanha o nível do Snover.
    estimate(char,[s,w],profile).pace,estimate(char,[s],{...profile,level:100}).single.returnTime];
});
const baseline=await rates();
await click('#preyBox summary');
await click('#preyTarget');
await page.selectOption('#preyBonus','damage');
assert.deepEqual(await rates(),baseline);
await click('.prey-stars button:nth-child(5)');
const boosted=await rates();
assert.ok(boosted[0]>baseline[0]);
assert.equal(boosted[1],baseline[1]);
assert.equal(boosted[2],(boosted[0]+baseline[1])/2);
await click('#preyEnabled');
assert.deepEqual(await rates(),baseline);
await click('#preyEnabled');
await page.selectOption('#preyBonus','defense');
const protectedRates=await rates();
assert.ok(protectedRates[3]<baseline[3]);
await page.selectOption('#preyBonus','capture');
await field('#preyChance','2,93');
assert.match(await page.innerText('#preyInfo'),/3,37/);
assert.deepEqual(await rates(),baseline);
await field('#preyChance','9,5');
assert.match(await page.innerText('#preyInfo'),/com Prey 10%/);
await page.selectOption('#preyBonus','spawn');
await click('.prey-stars button:nth-child(2)');
assert.match(await page.innerText('#travelTime'),/Spawn \+2 por onda/);
assert.match(await page.innerText('#travelTime'),/Total de 11 por onda/);
assert.ok((await rates())[0]>baseline[0]);
await click('[data-prey-slot="1"]');
await field('#preySpecies','Snover');
assert.match(await page.innerText('#preyInfo'),/outra cartela/);
await field('#preySpecies','Wingull');
await page.selectOption('#preyBonus','damage');
await click('.prey-stars button:nth-child(3)');
assert.equal(await page.evaluate(()=>prey.get(speciesByName.get('Wingull')).damage),1.3);
await click('[data-compare]');
await click('.compare-editor summary');
await field('#compareLevel',1100);
await page.evaluate(()=>applyCandidateComparison(comparisonTargetName));
assert.match(await page.innerText('#results'),/Mercado · Nv 1.100/);
const bestiary = await page.evaluate(()=>{
  const targets=[speciesByName.get('Snover')];
  const market=rank(targets).find(r=>r.market);
  const before=rank(targets).find(r=>!r.market);
  const old=market.market;
  comparisonProfiles[market.mon.name]={...old,level:2000,shiny:true};
  const after=rank(targets).find(r=>r.mon===before.mon && !r.market);
  comparisonProfiles[market.mon.name]=old;
  return [market.result.score,market.result.pace,before.result.score,after.result.score];
});
assert.ok(bestiary[0]>1000);
assert.equal(bestiary[0],bestiary[1]*1e6);
assert.equal(bestiary[2],bestiary[3]);
await click('#pveTab');
await click('button[data-type="Elétrico"]');
await page.selectOption('#pveReference','hunt');
await page.selectOption('#pveHuntLevel','500');
await page.selectOption('#pveTarget','Wingull');
await page.waitForSelector('.pve-table');
assert.match(await page.innerText('#travelTime'),/Dano \+30%/);
assert.match(await page.innerText('#results'),/Wingull/);
const pve = await page.evaluate(()=>{
  const targets=[speciesByName.get('Wingull')];
  const top=rankPve(targets)[0];
  return [top.basePoints,top.result.score,top.result.pace,top.result.level];
});
assert.ok(pve[0]>1000);
assert.equal(pve[3],500);
assert.equal(pve[0],pve[1]);
assert.equal(pve[1],pve[2]*1e6);
await click('#bestiaryTab');
assert.match(await page.innerText('#travelTime'),/Spawn \+2/);
await page.selectOption('#accountPicker','2');
assert.equal(await page.innerText('#preyBadge'),'0 de 2 ativas');
await page.selectOption('#accountPicker','1');
assert.match(await page.innerText('#travelTime'),/Spawn \+2/);
await page.reload();
assert.equal(await page.innerText('#preyBadge'),'2 de 2 ativas');
await page.evaluate(()=>{
  const saved=JSON.parse(localStorage.getItem('pokeidle.bestiario.prey.v1'));
  const now=Date.parse(saved.date+'T21:00:00Z')+86400000;
  Date.now=()=>now-1;
  window.dispatchEvent(new Event('focus'));
});
assert.equal(await page.innerText('#preyBadge'),'2 de 2 ativas');
await page.evaluate(()=>{
  const last=Date.now();
  Date.now=()=>last+1;
  window.dispatchEvent(new Event('focus'));
});
assert.equal(await page.innerText('#preyBadge'),'0 de 2 ativas');
await click('#reset');
await click('button[data-type="Planta"]');
await page.waitForFunction(()=>document.querySelectorAll('[data-summary] ol').length===18);
await page.setViewportSize({width:390,height:900});
await page.locator('[data-combo="Planta / Gelo"]').click();
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
assert.deepEqual(errors,[]);
console.log('OK');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
