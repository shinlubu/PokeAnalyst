const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1360,height:900}});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    page.setDefaultTimeout(12000);
    await page.goto(url);
    const type=c=>'#bonusTypes [data-type="'+c+'"]';
    const select=n=>page.selectOption('#accountPicker',String(n));
    const sample=()=>page.evaluate(()=>{
      const mon=speciesByName.get('Blastoise'), target=speciesByName.get('Charizard');
      const match=prepareMatch(mon,target,null,1);
      return {base:basePoints(mon,[target]),hit:match.args[1][0].damage,
        factor:bestiaryBonus.active.factor(target),name:bestiaryBonus.active.label(target)};
    });
    const before=await sample();
    assert.equal(before.factor,1);
    assert.deepEqual(await page.evaluate(()=>[allSpecies.length,allSpecies.reduce((n,p)=>n+p.moves.length,0),
      speciesByName.get('Shedinja').moves.find(m=>m.name==='Night Shade').category,
      speciesByName.get('Gardevoir').pvpRange,speciesByName.get('Rotom').balls.beast.percent]),[1285,13969,'F',3,2.35]);
    await page.click('#dexBonus summary');
    assert.equal(await page.locator('#bonusTypes input').count(),18);
    await page.fill(type('FIRE'),'+0,70%');
    await page.fill(type('FLYING'),'0.05');
    const after=await sample();
    assert.equal(after.factor,1.0075);
    assert.ok(Math.abs(after.hit/before.hit-1.0075)<1e-10);
    assert.ok(after.base>before.base);
    assert.equal(after.base,await page.evaluate(()=>{
      const target=speciesByName.get('Charizard');
      return estimate(speciesByName.get('Blastoise'),[target],{pure:true,level:target.huntLevel}).score;
    }));
    await page.fill(type('FIRE'),'9,999');
    assert.equal((await sample()).factor,1.0075);
    await page.click('[data-bonus-mode="species"]');
    assert.equal((await sample()).factor,1);
    assert.ok(await page.evaluate(()=>!Array.from(document.querySelectorAll('#bonusRows select')).some(s=>isOutlandPokemon(speciesByName.get(s.dataset.mon)))));
    await page.fill('#bonusSearch','char');
    for(const [name,tier] of [['Charmander',25000],['Charmander',50000],['Charmeleon',100000],['Charizard',25000]]) {
      await page.selectOption('#bonusRows [data-mon="'+name+'"]',String(tier));
    }
    assert.deepEqual(await sample(),after);
    assert.equal(await page.inputValue(type('FIRE')),'0,70');
    assert.equal(await page.inputValue(type('FLYING')),'0,05');
    assert.equal(await page.evaluate(()=>bestiaryBonus.active.factor(allSpecies.find(p=>isOutlandPokemon(p)&&p.types.includes('FIRE')&&!p.types.includes('FLYING')))),1.007);
    await page.check('#bonusMarked');
    assert.equal(await page.locator('#bonusRows select').count(),3);
    if(process.env.BONUS_PREVIEW) await page.locator('#dexBonus').screenshot({path:'outputs/bestiario.png'});
    await page.setViewportSize({width:375,height:800});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(process.env.BONUS_PREVIEW) await page.locator('#dexBonus').screenshot({path:'outputs/bestiario-mobile.png'});
    await page.setViewportSize({width:1360,height:900});
    await select(2);
    assert.deepEqual(await sample(),before);
    await page.fill(type('FIRE'),'2,5');
    await select(1);
    assert.deepEqual(await sample(),after);
    await page.reload();
    assert.deepEqual(await sample(),after);
    await page.click('#levelTab');
    await page.fill('#huntLevel','80');
    await page.click('[data-hunt="Charizard"] button');
    assert.match(await page.innerText('#result-sub'),/Bestiário \+0,75%/);
    await select(2);
    assert.match(await page.innerText('#result-sub'),/Bestiário \+2,50%/);
    await select(3);
    assert.doesNotMatch(await page.innerText('#result-sub'),/Bestiário/);
    // O ranking troca de equipe e aplica o Bestiário da conta ativa.
    await page.evaluate(()=>{
      const p={name:'Blastoise',id:'test',level:100,power:2,quality:1.6,ivs:{hp:27,atk:27,def:27,spatk:27,spdef:27,spd:27}};
      for(const n of [1,2,3]) {
        localStorage.setItem(accountStorage(rosterKey,n),JSON.stringify({items:[p],activeIds:[p.id]}));
        localStorage.setItem(accountStorage(trainerKey,n),JSON.stringify({level:80,starter:'',shield:false}));
      }
    });
    await page.reload();
    await page.click('#farmTab');
    for(const n of [3,2,1]){
      await select(n);
      await page.waitForFunction(()=>document.querySelector('#farmRows').getAttribute('aria-busy')==='false');
      const expected=await page.evaluate(()=>{
        const mon=speciesByName.get('Blastoise');
        return huntSpecies.filter(t=>t.huntLevel<=80).map(t=>({
          name:t.name,bonus:bestiaryBonus.active.label(t),xp:estimate(mon,[t],roster[0]).xpBase
        })).sort((a,b)=>b.xp-a.xp)[0];
      });
      const top=page.locator('#farmRows summary');
      assert.equal(await top.count(),1);
      assert.equal(await top.locator('.farm-target b').innerText(),expected.name);
      assert.equal(await top.locator('.farm-xp').innerText(),Math.round(expected.xp).toLocaleString('pt-BR'));
      if(expected.bonus) assert.ok((await top.innerText()).includes(expected.bonus));
      else assert.doesNotMatch(await top.innerText(),/Bestiário/);
    }
    assert.deepEqual(errors,[]);
    console.log('Pokédex, patamares, dois tipos, troca de conta e persistência OK',before.hit,after.hit);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
