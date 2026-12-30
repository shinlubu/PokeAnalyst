const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'../index.html')).href;
const sheet=(level,power)=>[
  '# Gardevoir — ficha do PokeIdle','- Espécie: Gardevoir (#282) — PSYCHIC / FAIRY',
  '- Shiny: sim','- Nível: '+level,'- Potência: P'+power,'- Qualidade: 1.387',
  '| Stat | Base da espécie | Refino | IV (1–32) | Stat atual |',
  '| HP | 68 | +1 | 25 | 0 |','| ATK | 65 | 0 | 21 | 0 |','| DEF | 65 | 0 | 32 | 0 |',
  '| SP.ATK | 125 | +2 | 30 | 0 |','| SP.DEF | 115 | 0 | 10 | 0 |','| SPD | 80 | 0 | 11 | 0 |',
  '- Z-Move: nenhum','- TM AoE: não'
].join('\n');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1320,height:930}});
    const errors=[];
    page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
    page.setDefaultTimeout(10000);
    const click=s=>page.click(s);
    const count=s=>page.locator(s).count();
    const listing=async n=>assert.equal(await count('[data-edit-offer]'),n);
    const pick=async n=>page.selectOption('#accountPicker',String(n));
    const selectLevel=async()=>{
      await click('#levelTab');
      await page.fill('#huntLevel','1000');
      await page.fill('#levelSearch','Riolu');
      await click('[data-hunt=Riolu]');
    };
    await page.goto(url);
    await pick(2);
    await page.fill('#trainerLevel','1000');
    await pick(1);
    await page.fill('#trainerLevel','1095');
    await click('#advancedPanel > summary');
    await click('#marketTab');
    for(const [lv,p] of [[1108,4],[615,1]]){
      await click('#newOffer');
      await page.fill('#profilePanel textarea',sheet(lv,p));
      await click('#saveOffer');
    }
    await selectLevel();
    await listing(2);
    await click('[data-compare=Gardevoir]');
    await page.fill('.compare-editor textarea',sheet(1099,3));
    await click('#keepOffer');
    await listing(3);
    const lines=await page.evaluate(()=>rank([speciesByName.get('Riolu')]).filter(r=>r.mon.name==='Gardevoir')
      .map(r=>[r.market?.optionNo||0,r.result.level]).sort());
    assert.deepEqual(lines,[[0,1100],[1,1100],[2,615],[3,1099]]);
    await page.reload();
    await selectLevel();
    await listing(3);
    await click('#advancedPanel > summary');
    await click('#marketTab');
    assert.equal(await count('.offer-row'),3);
    await page.locator('.offer-row input').first().uncheck();
    await listing(2);
    await page.locator('.offer-row input').first().check();
    await listing(3);
    await page.locator('.offer-row [data-offer-action=edit]').last().click();
    await page.fill('#profilePanel textarea',sheet(1097,2));
    await click('#saveOffer');
    await listing(3);
    await click('#bestiaryTab');
    await click('[data-type=Lutador]');
    await page.selectOption('#targetCombo','Lutador');
    await page.selectOption('#targetPokemon','Riolu');
    await listing(3);
    await click('#pveTab');
    await click('[data-type=Fada]');
    await page.fill('#pveSearch','Gardevoir');
    await page.waitForSelector('.pve-table tr[data-species=Gardevoir]');
    assert.equal(await count('.pve-table tr[data-species=Gardevoir]'),4);
    await listing(3);
    await click('#farmTab');
    // Os três anúncios da mesma espécie têm linhas independentes, sem a média.
    await page.waitForFunction(()=>document.querySelector('#farmRows').getAttribute('aria-busy')==='false');
    assert.equal(await count('#farmRows .farm-profile'),3);
    assert.equal(await count('#farmRows .farm-offer'),3);
    assert.equal(await count('#farmRows .farm-own'),0);
    await click('#levelTab');
    await click('#marketTab');
    await page.locator('#marketPanel').scrollIntoViewIfNeeded();
    if(process.env.PREVIEW) await page.screenshot({path:'outputs/mercado.png'});
    await page.setViewportSize({width:375,height:810});
    await page.locator('#marketPanel').evaluate(e=>e.scrollIntoView());
    if(process.env.PREVIEW) await page.screenshot({path:'outputs/mercado-mobile.png'});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.setViewportSize({width:1320,height:930});
    await page.locator('.offer-row select').first().selectOption('2');
    await page.locator('[data-offer-action=send]').first().click();
    assert.equal(await count('.offer-row'),2);
    assert.equal(await page.evaluate(()=>roster.length),0);
    await pick(2);
    await click('#rosterTab');
    const moved=await page.evaluate(()=>roster.map(p=>[p.level,p.name,p.shiny,p.refino.spatk,p.ivs.def,activeIds.has(p.id)]));
    assert.deepEqual(moved,[[1005,'Gardevoir',true,2,32,true]]);
    await listing(2);
    await click('#marketTab');
    await page.locator('[data-offer-action=send]').first().click();
    assert.equal(await page.evaluate(()=>roster.length),2);
    await page.reload();
    assert.equal(await page.evaluate(()=>marketBook.items().length),1);
    assert.equal(await page.evaluate(()=>roster.length),2);
    assert.deepEqual(errors,[]);
    console.log('OK · mercado · três Gardevoir, média, contas, edição, abas, envio e persistência');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
