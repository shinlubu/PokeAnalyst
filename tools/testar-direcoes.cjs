const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1460,height:930}});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    page.setDefaultTimeout(18000);
    await page.goto(url);
    await page.evaluate(()=>{
      const p={name:'Charizard',level:1098,power:2,quality:1.6,ivs:{hp:27,atk:27,def:27,spatk:27,spdef:27,spd:27}};
      localStorage.setItem(accountStorage(rosterKey),JSON.stringify({items:[{...p,id:'p1'}],activeIds:['p1']}));
      localStorage.setItem(accountStorage(trainerKey),JSON.stringify({level:1100,starter:'p1',shield:false,xpPercent:200}));
      marketBook.save({...p,level:1400,power:4});
      marketBook.save({...p,level:650,power:1});
    });
    await page.reload();
    assert.ok(!await page.isVisible('#rosterPanel'));
    await page.fill('#dexSearch','Snover');
    await page.click('#results th:nth-child(10) .metric-sort');
    assert.equal(await page.inputValue('#rankingOrder'),'xp');
    const sort=key=>page.selectOption('#rankingOrder',key);
    const table='.recommendation-table tbody tr:not([id])';
    const verify=async (offset,order)=>{
      await page.waitForSelector(table);
      const values=await page.locator(table).evaluateAll((rows,index)=>rows.map(row=>{
        const num=i=>Number(row.cells[i].innerText.replaceAll('.','').replace('<1','0'));
        return [num(index),num(index+1),num(index+2),num(index+3)];
      }),offset);
      assert.ok(values.length);
      assert.ok(values.flat().every(Number.isFinite));
      const key=['base','average','kills','xp'].indexOf(order);
      const sorted=values.map(r=>r[key]);
      assert.deepEqual(sorted,[...sorted].sort((a,b)=>b-a));
      console.log(order,values.length,values[0]);
    };
    for(const order of ['base','average','kills','xp']) {
      await sort(order);
      await verify(6,order);
    }
    const readRows=()=>page.locator(table).evaluateAll(rows=>rows.map(r=>[...r.cells].map(c=>c.innerText)));
    const against=(await readRows()).filter(r=>r[0].startsWith('Charizard')).map(r=>r.slice(6,10)).sort();
    assert.equal(against.length,4);
    await page.fill('#dexSearch','#6');
    await page.press('#dexSearch','Enter');
    assert.equal(await page.inputValue('#targetPokemon'),'Charizard');
    await page.click('#dexWith');
    await page.waitForSelector('.dex-hunts');
    await page.locator('#result-title').evaluate(el=>el.scrollIntoView());
    if(process.env.DEX_PREVIEW) await page.screenshot({path:'outputs/dex-hunts.png'});
    assert.equal(await page.inputValue('#rankingOrder'),'xp');
    await page.click('.dex-hunts th:nth-child(4) button');
    assert.equal(await page.inputValue('#rankingOrder'),'base');
    for(const order of ['xp','base','average','kills']) {
      await sort(order);
      await verify(3,order);
    }
    await page.click('#dexNext');
    assert.match(await page.innerText('.dex-pages'),/Página 2 /);
    await page.check('#dexGroupHunts');
    const groups=()=>page.locator('.dex-hunts.grouped tbody').evaluateAll(bodies=>bodies.map(body=>({
      hunt:body.rows[0].innerText,
      entries:[...body.rows].slice(1).map(r=>[r.cells[0].firstChild.textContent,...[...r.cells].slice(1).map(c=>c.innerText)])
    })));
    for(const [i,key] of ['base','average','kills','xp'].entries()) {
      await sort(key);
      const list=await groups();
      assert.ok(list.length>1);
      const best=list.map(g=>Math.max(...g.entries.map(r=>Number(r[i+1].replaceAll('.','').replace('<1','0')))));
      assert.deepEqual(best,[...best].sort((a,b)=>b-a));
    }
    const first=await groups();
    const snover=first.find(g=>g.hunt.startsWith('Snover'));
    assert.deepEqual(snover.entries.map(r=>r[0]),['Meu Pokémon','Mercado #1','Mercado #2','Média']);
    assert.deepEqual(snover.entries.map(r=>r.slice(1)).sort(),against);
    if(process.env.DEX_PREVIEW) {
      await page.locator('#result-title').evaluate(el=>el.scrollIntoView());
      await page.screenshot({path:'outputs/dex-grouped.png'});
    }
    await page.click('#dexNext');
    const second=await groups();
    assert.ok(second.length && !second.some(g=>first.some(f=>f.hunt===g.hunt)));
    await page.uncheck('#dexGroupHunts');
    await sort('kills');
    await verify(3,'kills');
    await page.selectOption('#dexTargetType','ICE');
    await page.selectOption('#dexTargetLevel','1000');
    await page.check('#dexUnlocked');
    await page.waitForSelector('.dex-hunts');
    const reverse=(await readRows()).filter(r=>r[0].startsWith('Snover')).map(r=>r.slice(3)).sort();
    assert.deepEqual(reverse,against);
    await page.uncheck('#dexMean');
    await page.uncheck('#dexOwn');
    await page.waitForSelector('.dex-hunts');
    assert.ok((await readRows()).every(r=>r[2].startsWith('Mercado')));
    await page.click('#pveTab');
    assert.ok(await page.isHidden('#dexControls'));
    await page.click('#bestiaryTab');
    assert.equal(await page.inputValue('#rankingOrder'),'kills');
    assert.equal(await page.inputValue('#targetPokemon'),'Charizard');
    await page.waitForSelector('.dex-hunts');
    await page.setViewportSize({width:375,height:820});
    await page.check('#dexGroupHunts');
    assert.ok((await groups()).every(g=>g.entries.length===2));
    if(process.env.DEX_PREVIEW) {
      await page.locator('#result-title').evaluate(el=>el.scrollIntoView());
      await page.screenshot({path:'outputs/dex-grouped-mobile.png'});
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.click('#dexAgainst');
    assert.match(await page.innerText('#result-title'),/contra Charizard/);
    await page.click('#reset');
    assert.equal(await page.isChecked('#dexGroupHunts'),false);
    assert.equal(await page.inputValue('#dexSearch'),'');
    assert.deepEqual(errors,[]);
    console.log('Bestiário nas duas direções OK');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
