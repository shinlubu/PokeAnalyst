// Verifica a navegação do PokeAnalyst com um perfil temporário do Chrome.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    page.setDefaultTimeout(7000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('requestfailed',r=>errors.push(r.url()));
    const click=selector=>page.click(selector);
    await page.goto(url);
    assert.match(await page.title(),/^PokeAnalyst/);
    assert.equal(await page.locator('#typePicker svg').count(),18);
    assert.ok(await page.evaluate(async()=>{
      await document.fonts.ready;
      return document.fonts.check('700 16px "Space Grotesk"') && document.fonts.check('500 14px Inter') &&
        [...document.querySelectorAll('.brand img,.scanner img')].every(i=>i.naturalWidth>0);
    }));
    await click('#railToggle');
    await page.reload();
    assert.equal(await page.getAttribute('#railToggle','aria-expanded'),'false');
    await click('#railToggle');
    await click('[data-example="Venusaur"]');
    assert.equal(await page.inputValue('#targetPokemon'),'Venusaur');
    for(const width of [1440,375]){
      await page.setViewportSize({width,height:780});
      await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
      await page.waitForFunction(()=>scrollY>100 && document.querySelector('.toolbar').getBoundingClientRect().top===0);
      for(const selector of ['#dayType','#accountPicker']){
        assert.ok(await page.locator(selector).evaluate(el=>{
          const {x,y,width,height}=el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(x+width/2,y+height/2));
        }));
      }
      await click('#transferToggle');
      assert.ok(await page.locator('#transferPanel').evaluate(el=>!analyst.behindToolbar(el)));
      await click('#transferToggle');
      await page.locator('#result-title').evaluate(el=>el.scrollIntoView({block:'start'}));
      assert.ok(await page.locator('#result-title').evaluate(el=>!analyst.behindToolbar(el)));
    }
    await page.setViewportSize({width:1440,height:900});
    await click('#reset');
    await click('#dexWith');
    await click('[data-example="Blastoise"]');
    assert.equal(await page.inputValue('#dexSearch'),'Blastoise');
    await page.waitForSelector('.dex-hunts');
    await click('#reset');
    for(const width of [1366,1190,1024,905,768,375,320]){
      await page.setViewportSize({width,height:780});
      const bounds=await page.locator('.app-tabs').boundingBox();
      if(width<=900) assert.ok(bounds.height<78 && bounds.y>=700);
      else assert.ok(bounds.width<230);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    for(const [name,visible] of [['rosterTab','newProfile'],['marketTab','newOffer'],['preyBox','preySpecies'],['dexBonus','bonusGuide']]){
      await click('#openMenu');
      await click('[data-open="'+name+'"]');
      assert.ok(await page.isVisible('#'+visible));
      assert.equal(await page.getAttribute('#openMenu','aria-expanded'),'false');
    }
    await click('#openMenu');
    await click('#help');
    assert.ok(await page.isVisible('#guide'));
    await page.keyboard.press('Escape');
    await click('#farmTab');
    assert.ok(await page.isVisible('#farmPanel'));
    assert.deepEqual(errors,[]);
    console.log('Marca, atalhos e navegação do PokeAnalyst OK');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
