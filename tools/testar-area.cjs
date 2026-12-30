// node tools/testar-area.cjs
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage();
    page.setDefaultTimeout(8000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    const result=await page.evaluate(()=>{
      const mon=speciesByName.get('Mega Tyranitar'),target=speciesByName.get('Larvesta');
      const mega={name:mon.name,level:4860,shiny:true,power:2,quality:1.304,
        ivs:{hp:24,atk:26,def:21,spatk:25,spdef:28,spd:20},
        refino:{hp:2,atk:3,def:2,spatk:1,spdef:2,spd:0},
        ztype:'ROCK',zcategory:'F',zmove:true,aoe:true};
      const starter={name:'Charizard',level:1169,power:2,quality:1.6,
        ivs:{hp:27,atk:27,def:27,spatk:27,spdef:27,spd:27},ztype:'FIRE',zcategory:'E'};
      const char=speciesByName.get(starter.name),snover=speciesByName.get('Snover');
      const run=(changes={},bike=2.6,extras=0)=>estimate(mon,[target],{...mega,...changes},bike,
        {day:'',shield:true,prey:{get:()=>({extras,damage:1,incoming:1})}});
      const current=run(),ordinary=run({zmove:false});
      const speeds=[1,2,2.2,2.6,3,3.5];
      const bikeRows=[];
      for (const level of [4860,4867,4894]) {
        for (const [aoe,zmove] of [[true,true],[false,true],[true,false],[false,false]]) {
          bikeRows.push(speeds.map(b=>run({level,aoe,zmove},b).pace*3600));
        }
      }
      const starterRun=mod=>estimate(char,[snover],{...starter,...mod},2);
      const outland=allSpecies.find(p=>isOutlandPokemon(p)&&p.huntLevel);
      const resistant=speciesByName.get('Gible'),electric=speciesByName.get('Alolan Raichu');
      const blocked=estimate(electric,[resistant],{...starter,ztype:'ELECTRIC',zmove:true},2);
      const soloTarget={...target,name:'Unitário'};
      const solo=createHuntModel({targets:{'Unitário':{...HuntModel.wild(target).map,wave:1}}});
      const moves=[{damage:1e8,cooldown:60,extra:'Z-Move'},{damage:1e7,cooldown:1}];
      const saturated=solo.simulate(soloTarget,moves,.7,2,'aoe',0,0);
      // Charizard, dia de Veneno, bike comum, sem Prey.
      const scenario={day:'POISON',shield:true,prey:{get:()=>({damage:1,incoming:1,extras:0})},
        bestiary:{factor:t=>t===snover?1.001:1.0005}};
      const paired=(target,level,ao2)=>estimate(char,[target],{...starter,level,ao2},2,scenario).single;
      const checks=[snover,speciesByName.get('Chikorita'),speciesByName.get('Burmy')].map(t=>{
        const base=paired(t,1564,false),up=paired(t,1564,true);
        return {name:t.name,kph:up.pace*3600,gain:up.pace/base.pace-1,hits:up.targetsPerHit};
      });
      const isolated=solo.simulate(soloTarget,moves.slice(1),.7,2,'ao2',0,0);
      return {
        current,ordinary,bikeRows,saturated,checks,isolated,
        repeat:run(),withSpawn:run({},2.6,5),both:run({ao2:true,tm:true}),
        details:statMarkup(mon,current,mega).details,
        starter:[{}, {tm:true},{zmove:true},{ao2:true},{ao2:true,tm:true}].map(starterRun),
        immunity:rotationDetails(blocked.single,{zmove:true}),
        outland:prepareMatch(char,outland,{...starter,ao2:true},2).args[4],
        ref:estimate(char,[snover],starter,2).pace
      };
    });
    const {current,ordinary,bikeRows,starter,saturated}=result;
    assert.deepEqual(current,result.repeat);
    assert.deepEqual(current,result.both);
    assert.equal(current.single.packSize,3);
    assert.ok(current.single.targetsPerHit>1 && current.single.targetsPerHit<3);
    assert.ok(result.withSpawn.single.packSize>current.single.packSize);
    assert.ok(result.withSpawn.pace>current.pace);
    assert.ok(current.pace>ordinary.pace && current.xpBase>ordinary.xpBase);
    assert.ok(Math.abs(current.single.extra.gain-(current.pace-ordinary.pace)*3600)<1e-6);
    assert.equal(current.single.extra.cooldown,58.669);
    assert.match(result.details,/Z-Move.*usos\/h.*Ganho estimado/);
    assert.match(result.immunity,/não causa dano/);
    assert.equal(result.outland,'');
    assert.equal(result.isolated.targetsPerHit,1);
    const [snow,fast,bug]=result.checks;
    assert.ok(result.checks.every(t=>t.hits>1 && t.hits<=2));
    // A projeção das duas sessões no Snover indica cerca de +24%.
    assert.ok(Math.abs(snow.gain-.24)<.02);
    assert.ok(fast.gain>0 && fast.gain<.1);
    assert.ok(bug.gain>snow.gain);
    console.log('Ao2',result.checks);
    assert.equal(saturated.targetsPerHit,1);
    assert.equal(saturated.extra.gain,0);
    assert.ok(saturated.extra.uses>0);
    for (const row of bikeRows) {
      assert.ok(row.every((v,i)=>Number.isFinite(v) && (!i || v>=row[i-1])),row.join(','));
    }
    assert.equal(result.ref,starter[0].pace);
    for (const k of [1,2,4]) {
      const base=starter[k===4?3:0],up=starter[k];
      assert.ok(up.pace>base.pace && up.xpBase>base.xpBase);
      assert.ok(up.single.extra.hits>up.single.extra.uses);
      assert.ok(up.single.extra.cooldown*up.single.extra.uses<=3600.000001);
      assert.ok(Math.abs(up.single.seconds-up.single.idle-up.single.fight-up.single.returnTime)<1e-8);
    }
    // Edição real de uma comparação na página.
    await page.click('button[data-type="Planta"]');
    await page.selectOption('#targetCombo','Planta / Gelo');
    await page.selectOption('#targetPokemon','Snover');
    const edit=page.locator('[data-compare]').first();
    const name=await edit.getAttribute('data-compare');
    await edit.click();
    await page.click('.compare-editor .sheet-manual > summary');
    await page.check('#market-zmove');
    await page.selectOption('#marketCategory','F');
    await page.click('#applyCandidateComparison');
    const row=page.locator('tr.market-row').filter({hasText:name});
    await row.locator('.stat-toggle').click();
    const details=await row.locator('.stat-toggle').getAttribute('aria-controls');
    assert.match(await page.innerText('#'+details),/Z-Move.*usos\/h/s);
    assert.deepEqual(errors,[]);
    console.log('OK · Área, recarga, imunidade, comparação e 12 séries de bikes',
      bikeRows[0].map(Math.round),'XP/h',Math.round(current.xpBase*9.368));
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1});
