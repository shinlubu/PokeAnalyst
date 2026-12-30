const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'../index.html')).href;
const sheet=[
  '## O pokemon','- Espécie: Charizard (#6) — FIRE / FLYING','- Shiny: não',
  '- Nível: 1,460','- Potência: P2','- Qualidade: 1.600','- IV somado: 162 de 192',
  '| Stat | Base | IV | Stat atual |',...['HP','ATK','DEF','SP.ATK','SP.DEF','SPD'].map(s=>'| '+s+' | 100 | 27 | 3,000 |'),
  '## Como o jogo calcula','- Desmoralizado: sim'
].join('\n');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const errors=[];
    async function open(){
      const page=await browser.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(8000);
      await page.goto(url);
      return page;
    }
    const p=await open();
    const click=s=>p.click(s);
    const rank=(code,n)=>p.selectOption('[data-gym='+code+']',String(n));
    const measure=()=>p.evaluate(()=>{
      const mon=speciesByName.get('Charizard'), target=speciesByName.get('Snover'), profile=roster[0];
      const match=prepareMatch(mon,target,profile,1);
      return {
        damage:match.args[1].map(hit=>hit.damage),attack:match.attack,interval:match.gap,
        factor:gymBonus.factor(mon,profile),other:gymBonus.factor(speciesByName.get('Blastoise')),
        rate:estimate(mon,[target],profile).pace,avg:estimate(mon,[target]).pace
      };
    });
    await click('[data-open=rosterTab]');
    await click('#newProfile');
    const input=p.locator('#profilePanel textarea');
    await input.fill(sheet);
    assert.equal(await p.isChecked('#ownedDesmoralizado'),false);
    await input.fill(sheet.replace('Charizard','Charizard ▼'));
    assert.ok(await p.isChecked('#ownedDesmoralizado'));
    await input.fill(sheet.replace('- Shiny','- Desmoralizado: não\n- Shiny'));
    assert.ok(!await p.isChecked('#ownedDesmoralizado'));
    await click('#saveProfile');
    const original=await measure();
    await click('[data-open=gymBox]');
    assert.equal(await p.locator('[data-gym]').count(),18);
    await rank('FLYING',3);
    assert.equal((await measure()).factor,1.05);
    await rank('FIRE',2);
    assert.equal((await measure()).factor,1.1);
    await rank('FLYING',1);
    const boosted=await measure();
    assert.equal(boosted.factor,1.25);
    assert.equal(boosted.other,1);
    await click('[data-action=edit]');
    await p.check('#ownedDesmoralizado');
    await click('#saveProfile');
    const both=await measure();
    assert.equal(both.factor,1.125);
    assert.deepEqual(both.attack,original.attack);
    assert.equal(both.interval,original.interval);
    assert.equal(both.avg,boosted.avg);
    assert.equal(both.damage.length,original.damage.length);
    assert.ok(both.damage.length>1);
    both.damage.forEach((d,i)=>assert.ok(Math.abs(d/original.damage[i]-1.125)<1e-8));
    assert.ok(boosted.rate>original.rate);
    await p.selectOption('#accountPicker','2');
    assert.equal(await p.inputValue('[data-gym=FIRE]'),'0');
    await rank('FIRE',3);
    await p.selectOption('#accountPicker','1');
    await p.reload();
    assert.deepEqual(await measure(),both);
    await click('#pveTab');
    await click('[data-type="Fogo"]');
    await click('[data-compare="Charizard"]');
    await p.fill('.compare-editor textarea',sheet.replace('- Shiny','- Desmoralizado: sim\n- Shiny'));
    assert.ok(await p.isChecked('#market-desmoralizado'));
    await click('#keepOffer');
    await click('#farmTab');
    await p.waitForSelector('#farmRows .damage-note');
    assert.equal(await p.locator('#farmRows .damage-note').count(),2);
    await click('#transferToggle');
    const downloaded=p.waitForEvent('download');
    await click('#exportTeams');
    const backup=JSON.parse(require('fs').readFileSync(await (await downloaded).path(),'utf8'));
    const dest=await open();
    await dest.click('#transferToggle');
    await dest.fill('#transferText',JSON.stringify(backup));
    await dest.click('#importTeams');
    assert.deepEqual(await dest.evaluate(()=>[gymBonus.read(1),gymBonus.read(2),roster[0].desmoralizado,marketBook.items()[0].desmoralizado]),[{FIRE:2,FLYING:1},{FIRE:3},true,true]);
    await dest.click('[data-open=gymBox]');
    await dest.click('#clearGyms');
    assert.equal(await dest.evaluate(()=>gymBonus.factor(speciesByName.get('Charizard'),roster[0])),.9);
    assert.deepEqual(errors,[]);
    console.log('Ginásios e marca OK. Charizard x Snover (abates/h), sem bônus, com pódio, com ambos:',[original,boosted,both].map(x=>Math.round(x.rate*3600)));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
