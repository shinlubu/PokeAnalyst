const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1320,height:930}});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    page.setDefaultTimeout(14000);
    const click=s=>page.click(s);
    const wait=()=>page.waitForSelector('#farmRows[aria-busy=false]');
    const preview=async name=>{
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      if(process.env.PREVIEW) {
        await page.locator('.app-tabs').evaluate(el=>el.scrollIntoView());
        await page.screenshot({path:'outputs/farm-'+name+'.png'});
      }
    };
    await page.goto(url);
    await click('#farmTab');
    await wait();
    assert.match(await page.innerText('#farmRows'),/Marque/);
    await click('#farmManage');
    assert.ok(await page.isVisible('#newProfile'));
    const saved=await page.evaluate(()=>{
      const base={power:2,quality:1.6,ivs:{hp:27,atk:27,def:27,spatk:27,spdef:27,spd:27}};
      const items=[
        {id:'a',name:'Sceptile',level:1551,power:4,quality:1.427,ivs:{hp:30,atk:31,def:15,spatk:19,spdef:27,spd:7}},
        {...base,id:'b',name:'Charizard',level:1455},
        {...base,id:'c',name:'Dragonite',level:1280,power:3,quality:1.514},
        {...base,id:'d',name:'Sceptile',level:800},
        {...base,id:'e',name:'Blastoise',level:1025}
      ];
      localStorage.setItem(accountStorage(rosterKey),JSON.stringify({items,activeIds:['a','b','c','d']}));
      localStorage.setItem(accountStorage(trainerKey),JSON.stringify({level:1605,shield:true,xpPercent:415.5}));
      localStorage.setItem(accountStorage(bikeKey),'2');
      localStorage.setItem(accountStorage('pokeidle.bestiario.nome'),'Equipe Verde');
      localStorage.setItem(accountStorage(rosterKey,2),JSON.stringify({items:[items[1]],activeIds:['b']}));
      localStorage.setItem(accountStorage(trainerKey,2),JSON.stringify({level:80}));
      marketBook.save({...base,name:'Sceptile',level:1700});
      return localStorage.getItem(accountStorage(rosterKey));
    });
    await page.reload();
    await page.selectOption('#dayType','POISON');
    await click('#farmTab');
    await wait();
    const top=page.locator('#farmRows summary');
    const first=page.locator('[data-id="owned:a"]');
    assert.equal(await top.count(),5);
    assert.equal(await page.locator('#farmRows .farm-own').count(),4);
    assert.doesNotMatch(await page.innerText('#farmRows'),/Blastoise/);
    assert.match(await page.locator('.farm-offer').innerText(),/Mercado #1 · Anúncio Nv 1.700/);
    assert.match(await page.locator('summary:has(.farm-offer)').innerText(),/Nv 1.610/);
    await click('#farmMarket');
    await click('.offer-row input');
    await wait();
    assert.equal(await top.count(),4);
    assert.equal(await page.locator('#farmRows .farm-offer').count(),0);
    await click('.offer-row input');
    await wait();
    await click('#farmManage');
    await click('#clearRosterSelection');
    await wait();
    assert.equal(await top.count(),1);
    assert.equal(await page.locator('#farmRows .farm-offer').count(),1);
    await click('#selectRoster');
    await wait();
    assert.equal(await top.count(),6);
    await click('#rosterList [data-index="4"] [data-action="use"]');
    await wait();
    await click('#advancedPanel > summary');
    assert.equal(await top.count(),5);
    assert.equal(await page.locator('#farmRows li:visible').count(),0);
    assert.equal(await first.locator('summary .farm-target b').innerText(),'Buizel');
    assert.equal(await first.locator('summary .farm-xp').innerText(),'534.104.355');
    assert.equal(await first.locator('summary .farm-kills').innerText(),'716');
    await preview('lista');
    await first.locator('summary').click();
    assert.equal(await first.locator('li:visible').count(),20);
    const hunts=()=>first.locator('.farm-target b').allTextContents();
    const byXp=await hunts();
    assert.equal(new Set(byXp).size,21);
    assert.deepEqual(byXp.slice(0,3),['Buizel','Marshtomp','Cranidos']);
    await preview('aberto');
    await click('[data-goal="kills"]');
    const byKills=await hunts();
    assert.notEqual(byXp[0],byKills[0]);
    assert.equal(await first.locator('li:visible').count(),20);
    const verifyOrder=async selector=>{
      const values=await page.locator(selector).evaluateAll(rows=>rows.map(row=>
        ['.farm-kills','.farm-xp'].map(c=>Number(row.querySelector(c).textContent.replaceAll('.','')))));
      for(let i=1;i<values.length;i++){
        const [a,x]=values[i-1],[b,y]=values[i];
        assert.ok(a>b || (a===b && x>=y));
      }
    };
    await verifyOrder('#farmRows summary');
    await verifyOrder('[data-id="owned:a"] .farm-line');
    await page.setViewportSize({width:375,height:850});
    await preview('celular');
    await page.setViewportSize({width:1320,height:930});
    await click('[data-goal="xp"]');
    await page.fill('#xpBonus','0');
    const xp=await first.locator('summary .farm-xp').innerText();
    assert.ok(Number(xp.replaceAll('.',''))<105000000);
    await page.fill('#xpBonus','415,5');
    await page.selectOption('#dayType','GRASS');
    await wait();
    await click('#preyBox summary');
    await page.fill('#preySpecies','Cranidos');
    await page.selectOption('#preyBonus','damage');
    await click('.prey-stars button:nth-child(3)');
    await wait();
    assert.equal(await first.locator('summary .farm-target b').innerText(),'Cranidos');
    assert.equal(await first.locator('summary .farm-kills').innerText(),'1.054');
    assert.match(await first.locator('summary').innerText(),/Dano \+30%/);
    await page.selectOption('#bike','1');
    await wait();
    assert.notEqual(await first.locator('summary .farm-xp').innerText(),'785.819.875');
    await page.selectOption('#accountPicker','2');
    await wait();
    assert.equal(await top.count(),2);
    assert.equal(await top.locator('.farm-profile:has(.farm-own) b').innerText(),'Charizard');
    assert.match(await page.locator('summary:has(.farm-offer)').innerText(),/Nv 85/);
    assert.ok((await page.locator('.farm-target>span').allTextContents()).every(s=>Number(s.slice(3).replaceAll('.',''))<=80));
    await page.selectOption('#accountPicker','1');
    await click('#levelTab');
    await click('#farmTab');
    await wait();
    assert.equal(await top.count(),5);
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem(accountStorage(rosterKey)))),JSON.parse(saved));
    // Empate no inteiro exibido, com taxa fracionária maior na hunt de menos XP.
    await page.evaluate(()=>{
      const rates={Buizel:[100.49,500],Cranidos:[100.05,700],Snover:[99,900]};
      calculateHunts=async jobs=>{
        for(const job of jobs){
          const [k,xpBase]=rates[job.target.name]||[0,0];
          job.result={pace:k/3600,xpBase};
        }
      };
      return bestFarms.refresh();
    });
    assert.equal(await first.locator('summary .farm-target b').innerText(),'Snover');
    await click('[data-goal="kills"]');
    assert.deepEqual(await hunts(),['Cranidos','Buizel','Snover']);
    assert.deepEqual(errors,[]);
    console.log('Farms OK · 5 exemplares, 2 contas, XP, abates, desempate, 20 alternativas, Prey, bike e celular');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
