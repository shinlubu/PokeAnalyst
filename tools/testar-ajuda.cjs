// Testa a ajuda em um perfil isolado, sem ler as contas salvas pelo usuário.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(7000);
    const click=s=>page.click(s);
    const open=async(key,topic=key)=>{
      await click('[data-guide="'+key+'"]');
      assert.equal(await page.locator('#guideTopics details[open]').count(),1);
      assert.ok(await page.isVisible('#guide-'+topic+':first-child[open]'));
      assert.equal(await page.inputValue('#guideSearch'),'');
      assert.equal(await page.locator('#guideTopics').evaluate(el=>el.scrollTop),0);
    };
    const close=async()=>{
      await page.keyboard.press('Escape');
      await page.waitForSelector('#guide',{state:'hidden'});
    };
    await page.goto(url);
    await click('[data-example="Venusaur"]');
    const snapshot=()=>page.evaluate(()=>[document.querySelector('#targetPokemon').value,
      document.querySelector('#results').textContent,JSON.stringify(localStorage)]);
    await click('#results .score-help summary');
    const before=await snapshot();
    for(const key of ['scores','stats','account']){
      await open(key);
      await close();
    }
    assert.deepEqual(await snapshot(),before);
    for(const tab of ['bestiaryTab','statsTab','levelTab','matchTab','pveTab','farmTab']){
      await click('#'+tab);
      await open('active',tab);
      await close();
      assert.equal(await page.getAttribute('#'+tab,'aria-pressed'),'true');
    }
    for(const [button,topic] of [['[data-open=preyBox]','prey'],['[data-open=dexBonus]','bonus'],
      ['[data-open=rosterTab]','roster'],['[data-open=marketTab]','market'],['#transferToggle','transfer']]){
      await click(button);
      await open(topic);
      await close();
    }
    await page.setViewportSize({width:320,height:740});
    await click('#openMenu');
    await click('#help');
    assert.ok(await page.isVisible('#guide-start[open]'));
    await page.fill('#guideSearch','BONUS bestiario');
    assert.ok(await page.isVisible('#guide-bonus:first-child[open]'));
    await page.fill('#guideSearch','semResultados123');
    assert.ok(await page.isVisible('#guideEmpty'));
    await click('#guideClear');
    assert.ok(await page.isVisible('#guide-start[open]'));
    await page.fill('#guideSearch','refino');
    assert.ok(await page.isVisible('#guide-stats[open]'));
    assert.ok(await page.evaluate(()=>['#guide','#guideTopics','body'].every(s=>{
      const el=document.querySelector(s);
      return el.scrollWidth<=el.clientWidth+1;
    })));
    await click('#guide form button');
    await open('active','farmTab');
    await close();
    assert.deepEqual(errors,[]);
    console.log('Ajuda OK · abas, cadastros, simulação, busca, celular e preservação dos dados');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
