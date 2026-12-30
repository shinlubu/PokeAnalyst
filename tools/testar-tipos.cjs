const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1380,height:960}});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
    const shot=async tag=>{if(process.env.TYPES_PREVIEW) await page.screenshot({path:'outputs/types-'+tag+'.png'})};
    const click=s=>page.click(s);
    const count=()=>page.locator('[data-opponent]').count();
    const select=(s,v)=>page.selectOption('#mt'+s,v);
    const values=s=>page.locator('[data-opponent="'+s+'"] .mt-hit b').allTextContents();
    await page.goto(url);
    await click('#matchTab');
    assert.equal(await count(),0);
    const valid=await page.evaluate(()=>{
      const buttons=[...document.querySelectorAll('#mtPicker button')];
      const listed=()=>[...document.querySelectorAll('#mtDexList button')].map(b=>b.dataset.mon);
      const check=(mon,ts)=>{
        const expect=mon.map(m=>m.name);
        if (!expect.length || JSON.stringify(listed())!==JSON.stringify(expect)) throw Error('Lista '+ts);
      };
      let pairs=0;
      for(const first of buttons){
        const t=first.dataset.code;
        first.click();
        const all=allSpecies.filter(m=>m.types.includes(t));
        check(all,t);
        for(const other of buttons){
          if(first===other) continue;
          const u=other.dataset.code;
          const both=all.filter(m=>m.types.includes(u));
          if(other.disabled!==!both.length) throw Error('Filtro '+t+'/'+u);
          if (both.length && t<u){
            other.click();
            check(both,t+'/'+u);
            other.click();
            pairs++;
          }
        }
        first.click();
      }
      return pairs;
    });
    assert.equal(valid,144);
    await click('[data-code="ROCK"]');
    assert.equal(await page.locator('#mtDexList button').count(),96);
    assert.ok(await page.isDisabled('[data-code="NORMAL"]'));
    await shot('single');
    await click('[data-mon="Tyranitar"]');
    assert.equal(await page.locator('#mtDexList button').count(),3);
    assert.equal(await page.inputValue('#mtSpecies'),'Tyranitar');
    await click('[data-code="ROCK"]');
    assert.equal(await page.innerText('#mtTitle'),'Sombrio');
    assert.ok(await page.isEnabled('[data-code="NORMAL"]'));
    await click('[data-mon="Tyranitar"]');
    assert.equal(await page.innerText('#mtTitle'),'Sombrio / Pedra');
    await click('#mtClear');
    assert.equal(await page.locator('#mtPicker button:disabled').count(),0);
    await click('[data-code="ROCK"]');
    await click('[data-code="DARK"]');
    assert.equal(await count(),171);
    await shot('desktop');
    assert.deepEqual(await values('FIRE/FLYING'),['5,5×','1×','0,333×','0,333×']);
    assert.deepEqual(await values('FIGHTING'),['0,333×','0,333×','5,5×']);
    assert.deepEqual(await values('PSYCHIC'),['1×','2,5×','0×']);
    assert.deepEqual(await values('BUG'),['2,5×','1×','2,5×']);
    await select('Size','1');assert.equal(await count(),18);
    await select('Size','2');assert.equal(await count(),153);
    await select('Attack','5.5');
    await select('Defense','resist');
    assert.deepEqual(await values('FIRE/FLYING'),['5,5×','1×','0,333×','0,333×']);
    await select('Defense','allSafe');
    assert.deepEqual(await values('FIRE/BUG'),[]);
    assert.deepEqual(await values('FIRE/FLYING'),['5,5×','1×','0,333×','0,333×']);
    await click('#mtReset');
    await page.fill('#mtSearch','flying/fire');
    assert.equal(await count(),1);
    await click('#mtRows summary');
    assert.match(await page.innerText('#mtRows .mt-more'),/Charizard/);
    await shot('duo');
    await page.fill('#mtSearch','Charizard');
    assert.equal(await count(),1);
    await click('#mtReset');
    await page.check('#mtReal');
    assert.equal(await count(),await page.evaluate(()=>new Set(allSpecies.filter(x=>x.capture==='pokebola'&&x.huntLevel>0).map(x=>[...x.types].sort().join('/'))).size));
    await click('#mtClear');
    await click('[data-code="ELECTRIC"]');
    await select('Attack','0');
    assert.equal(await count(),18);
    assert.deepEqual(await values('GROUND'),['0×','2,5×']);
    await click('#mtReset');
    await page.fill('#mtSpecies','Tyranitar');
    assert.equal(await page.innerText('#mtTitle'),'Pedra / Sombrio');
    await page.selectOption('#dayType','ROCK');
    assert.match(await page.innerText('#mtDay'),/Seus atributos/);
    await select('Defense','0');
    assert.equal(await count(),18);
    await click('#farmTab');await click('#matchTab');
    assert.equal(await count(),18);
    await click('#levelTab');await page.fill('#huntLevel','700');
    await click('[data-hunt="Camerupt"]');
    await click('#matchTab');await click('#farmTab');await click('#levelTab');
    assert.equal(await page.inputValue('#levelTarget'),'Camerupt');
    await click('#matchTab');await click('#mtReset');
    await page.setViewportSize({width:375,height:880});
    await page.evaluate(()=>window.scrollTo(0,0));
    await shot('phone');
    await page.locator('#mtTable').evaluate(el=>el.scrollIntoView({block:'start'}));
    await shot('table');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    console.log('Confrontos OK');
  } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
