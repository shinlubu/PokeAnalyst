// node tools/testar-pontos.cjs
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage();
    page.setDefaultTimeout(20000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    const results=await page.evaluate(()=>{
      const mon=speciesByName.get('Charizard'),target=speciesByName.get('Snover');
      const mixed=[target,speciesByName.get('Treecko')];
      const groupBase=basePoints(mon,mixed);
      const groupRef=mixed.reduce((sum,t)=>sum+estimate(mon,[t],{pure:true,level:t.huntLevel}).score,0)/mixed.length;
      setTrainerLevel(1710);
      showSeason('POISON');
      shield.checked=true;
      bikeInput.value='2';
      const profile={name:mon.name,level:1582,power:2,quality:1.6,ao2:true,
        ivs:{hp:27,atk:27,def:27,spatk:27,spdef:27,spd:27}};
      temporaryProfile=profile;
      filterType='Fogo';
      const against=rank([target]).find(r=>r.personal);
      const pve=rankPve([target]).find(r=>r.mon===mon && r.personal);
      return {groupBase,groupRef,base:against.base,pve:pve.basePoints,
        reference:estimate(mon,[target],{pure:true,level:1715}).score,
        current:against.result.score,pveCurrent:pve.result.score,
        rates:[against.result.pace,against.result.xpBase],pveRates:[pve.result.pace,pve.result.xpBase]};
    });
    assert.ok(Math.abs(results.groupBase-results.groupRef)<1e-7);
    assert.equal(results.base,results.reference);
    assert.equal(results.base,results.pve);
    assert.notEqual(results.base,results.current);
    assert.equal(results.current,results.pveCurrent);
    assert.deepEqual(results.rates,results.pveRates);
    await page.reload();
    await page.fill('#trainerLevel','2700');
    await page.locator('#trainerLevel').blur();
    await page.fill('#dexSearch','Torchic');
    const table='.recommendation-table tbody tr:not([id])';
    const displayed=()=>page.locator(table).evaluateAll(rows=>rows.map(row=>[
      row.cells[0].firstChild.textContent,row.cells[7].textContent,row.cells[6].textContent
    ]));
    const sorted=await displayed();
    assert.equal(sorted.length,20);
    assert.match(await page.innerText('#results'),/Empate em pontos atuais/);
    const exhaustive=await page.evaluate(()=>{
      const targets=[speciesByName.get('Torchic')];
      const all=attackers.filter(eligibleAttacker).map(m=>({
        name:m.name,score:Math.round(estimate(m,targets).score),
        base:estimate(m,targets,{pure:true,level:2705}).score
      }));
      all.sort((a,b)=>b.score-a.score || b.base-a.base || a.name.localeCompare(b.name,'pt-BR'));
      const rows=all.slice(0,20).map(r=>[r.name,fmtInteger(r.score),fmtInteger(r.base)]);
      return {rows,first:rank(targets,true)[0].mon.name,
        overview:rank(targets,false,true).map(r=>r.mon.name)};
    });
    assert.deepEqual(sorted,exhaustive.rows);
    assert.equal(exhaustive.first,sorted[0][0]);
    assert.deepEqual(exhaustive.overview,sorted.slice(0,3).map(r=>r[0]));
    const tied=sorted.filter(r=>r[1]===sorted[0][1]);
    assert.ok(tied.some(r=>r[0]<sorted[0][0] && r[2]!==sorted[0][2]));
    await page.click('#levelTab');
    await page.fill('#huntLevel','500');
    await page.click('[data-hunt="Torchic"] button');
    assert.deepEqual(await displayed(),sorted);
    await page.click('#bestiaryTab');
    await page.fill('#dexSearch','Caterpie');
    assert.match(await page.innerText('#results'),/empate no topo em pontos atuais e base/);
    const names=(await displayed()).map(r=>r[0]);
    assert.deepEqual(names,names.slice().sort((a,b)=>a.localeCompare(b,'pt-BR')));
    assert.deepEqual(errors,[]);
    console.log('Base comum e desempate nas recomendações OK',sorted.slice(0,3));
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
