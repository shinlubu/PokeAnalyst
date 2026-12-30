const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(15000);
    await page.goto(url);
    await page.click('#levelTab');
    for(const [name,n] of [['Riolu',1000],['Camerupt',700],['Treecko',500],['Riolu',1000]]){
      await page.fill('#huntLevel',String(n));
      await page.click('[data-hunt="'+name+'"]');
      const list=await page.locator('.recommendation-table tbody tr:not([hidden]) td:first-child small').allTextContents();
      assert.ok(list.length===20 && list.every(x=>x==='Média · Nv '+n.toLocaleString('pt-BR')),name);
      await page.locator('.stat-toggle').first().click();
      assert.match(await page.innerText('#stats-0'),new RegExp('No Nv '+n.toLocaleString('pt-BR')));
      console.log(name,list[0]);
    }
    const garde=page.locator('tr').filter({has:page.locator('button[data-compare="Gardevoir"]')});
    const draft=page.locator('tr').filter({has:page.locator('[data-remove-comparison="Gardevoir"]')});
    assert.equal(await garde.locator('[data-label="Pontos atuais"]').innerText(),'82.738');
    await garde.locator('[data-compare]').click();
    await page.click('.compare-editor summary');
    assert.equal(await page.inputValue('#compareLevel'),'1000');
    await page.fill('#compareLevel','952');
    await page.click('#applyCandidateComparison');
    await page.fill('#huntLevel','500');
    await page.click('[data-hunt="Treecko"]');
    assert.match(await draft.innerText(),/Mercado · Nv 952/);
    assert.match(await garde.innerText(),/Média · Nv 500/);
    const mixed=await page.evaluate(()=>{
      const m=speciesByName.get('Gardevoir');
      const ts=['Shroomish','Chikorita','Meganium'].map(n=>speciesByName.get(n));
      const r=estimate(m,ts);
      const separate=ts.map(t=>estimate(m,[t]));
      const own={power:2,level:1203,quality:1.6,ivs:{hp:27,atk:27,def:27,spatk:27,spdef:27,spd:27}};
      return [r.levels,ts.map(t=>t.huntLevel),r.score,separate.reduce((s,t)=>s+t.score,0)/ts.length,
        estimate(m,ts,own).level,estimate(m,[ts[0]],own).level,statMarkup(m,r).details];
    });
    assert.deepEqual(mixed[0],mixed[1]);
    assert.ok(Math.abs(mixed[2]-mixed[3])<1e-7);
    assert.deepEqual(mixed.slice(4,6),[1203,1203]);
    assert.doesNotMatch(mixed[6],/NaN|undefined|null/);
    await page.click('#pveTab');
    await page.fill('#pveLevel','875');
    await page.locator('#pveLevel').blur();
    await page.click('[data-type="Fada"]');
    assert.equal(await page.locator('#pveTypes option').count(),18);
    assert.ok(await page.isHidden('#pveTarget'));
    await page.selectOption('#pveReference','GRASS');
    assert.match(await page.innerText('#result-sub'),/Planta/);
    assert.equal(await page.inputValue('#pveLevel'),'875');
    assert.ok(await page.isHidden('#pveTarget'));
    const grassScores=await page.innerText('.pve-table');
    await page.selectOption('#pveReference','DRAGON');
    assert.notEqual(await page.innerText('.pve-table'),grassScores);
    await page.selectOption('#pveReference','hunt');
    assert.equal(await page.inputValue('#pveHuntLevel'),'1000');
    assert.ok(await page.evaluate(()=>[...pveTarget.options].every(o=>speciesByName.get(o.value).huntLevel===1000)));
    await page.selectOption('#pveTarget','Riolu');
    assert.ok(await page.isDisabled('#pveLevel'));
    assert.equal(await page.inputValue('#pveLevel'),'1000');
    assert.match(await page.innerText('.pve-table'),/Base · Nv 1.000/);
    await page.selectOption('#pveReference','');
    assert.ok(await page.isHidden('#pveTarget'));
    assert.match(await page.innerText('#result-sub'),/18 tipos/);
    assert.equal(await page.inputValue('#pveLevel'),'875');
    await page.fill('#trainerLevel','1025');
    await page.waitForFunction(()=>document.querySelector('#pveLevel').value==='1030');
    assert.ok(await page.isDisabled('#pveLevel'));
    await page.selectOption('#pveReference','hunt');
    await page.selectOption('#pveHuntLevel','700');
    assert.equal(await page.locator('#pveTarget option[value="Riolu"]').count(),0);
    await page.selectOption('#pveTarget','Camerupt');
    assert.match(await page.innerText('.pve-table'),/Base · Nv 1.030/);
    await page.click('#levelTab');
    assert.match(await draft.innerText(),/Mercado · Nv 952/);
    await draft.locator('[data-remove-comparison]').click();
    assert.equal(await draft.count(),0);
    assert.ok(await page.evaluate(()=>!comparisonProfiles.Gardevoir));
    await page.fill('#huntLevel','1000');
    await page.click('[data-hunt="Riolu"]');
    assert.match(await garde.innerText(),/Média · Nv 1.030/);
    const kills=()=>garde.locator('[data-label="Abates/h"]').innerText();
    const xp=()=>garde.locator('[data-label="XP/h"]').innerText();
    const base=Number(await garde.locator('[data-xp-base]').getAttribute('data-xp-base'));
    assert.equal(await kills(),Math.round(base/144617).toLocaleString('pt-BR'));
    assert.equal(await xp(),Math.round(base).toLocaleString('pt-BR'));
    await page.fill('#xpBonus','289,8');
    assert.equal(await xp(),Math.round(base*3.898).toLocaleString('pt-BR'));
    console.log('Gardevoir',await kills(),await xp());
    const rates=await page.evaluate(()=>{
      const mon=speciesByName.get('Gardevoir'), targets=['Treecko','Riolu'].map(n=>speciesByName.get(n));
      const together=estimate(mon,targets);
      return [together.level,together.xpBase,targets.reduce((s,t)=>s+estimate(mon,[t]).xpBase,0)/2];
    });
    assert.equal(rates[0],1030);
    assert.equal(rates[1],rates[2]);
    if(process.env.RATE_PREVIEW){
      await page.screenshot({path:'outputs/taxa.png'});
      await page.locator('.recommendation-table').evaluate(t=>t.scrollIntoView());
      await page.screenshot({path:'outputs/taxa-linhas.png'});
    }
    for(const width of [1366,1280,1024,768,375]){
      await page.setViewportSize({width,height:800});
      const widths=await page.locator('.recommendation-table-wrap').evaluate(t=>[
        document.documentElement.scrollWidth,t.scrollWidth,t.clientWidth]);
      assert.ok(widths[0]<=width && widths[1]<=widths[2]+1, width+'px '+widths.join(' / '));
    }
    await page.setViewportSize({width:1280,height:720});
    await page.selectOption('#accountPicker','2');
    assert.equal(await page.inputValue('#xpBonus'),'');
    assert.equal(await page.inputValue('#trainerLevel'),'');
    assert.match(await garde.innerText(),/Média · Nv 1.000/);
    await page.selectOption('#accountPicker','1');
    assert.equal(await page.inputValue('#trainerLevel'),'1025');
    assert.equal(await page.inputValue('#xpBonus'),'289,8');
    await page.reload();
    assert.equal(await page.inputValue('#trainerLevel'),'1025');
    assert.equal(await page.inputValue('#xpBonus'),'289,8');
    assert.deepEqual(errors,[]);
    console.log('OK');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
