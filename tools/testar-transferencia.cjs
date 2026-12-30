// Executar com Node, Playwright e Chrome instalados.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const errors=[];
    const open=async()=>{
      const page=await browser.newPage();
      page.setDefaultTimeout(6000);
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url);
      return page;
    };
    const source=await open(),dest=await open();
    const key='pokeidle.bestiario.meusPokemon.v1';
    const profile={id:'a1',name:'Dragonite',power:3,quality:1.583,level:1151,refino:{atk:2,hp:1},
      ivs:{hp:32,atk:27,def:4,spatk:23,spdef:29,spd:18}};
    await source.evaluate(({key,profile})=>{
      for(const n of accounts){
        localStorage.setItem(bestiaryBonus.key(n),JSON.stringify({mode:n===3?'species':'types',types:{FIRE:5*n},species:{Charizard:50000}}));
        localStorage.setItem(accountStorage(key,n),JSON.stringify({items:[{...profile,id:'a'+n}],activeIds:n===1?[]:['a'+n]}));
        localStorage.setItem(accountStorage('pokeidle.bestiario.nome',n),'Teste '+n);
        localStorage.setItem(accountStorage(bikeKey,n),'2');
        localStorage.setItem(prey.storageKey(n),JSON.stringify({date:n===4?'2020-01-01':prey.day(),enabled:true,
          cards:[{name:'Cranidos',kind:'damage',stars:n,chance:''}]}));
        localStorage.setItem(accountStorage(trainerKey,n),JSON.stringify({level:1200+n,starter:'',shield:n===3}));
      }
      localStorage.setItem(accountKey,'3');
    },{key,profile});
    await source.reload();
    await source.evaluate(p=>{
      marketBook.save(p);
      marketBook.save({...p,level:1190});
    },profile);
    await source.click('#transferToggle');
    const downloading=source.waitForEvent('download');
    await source.click('#exportTeams');
    const download=await downloading;
    await dest.click('#transferToggle');
    await dest.setInputFiles('#teamsFile',{name:'backup.json',mimeType:'application/json',
      buffer:require('node:fs').readFileSync(await download.path())});
    await dest.waitForFunction(()=>document.querySelector('#transferText').value.length>0);
    const text=await dest.inputValue('#transferText');
    await dest.click('#importTeams');
    assert.match(await dest.innerText('#transferMessage'),/Novos 4/);
    assert.equal(await dest.inputValue('#accountPicker'),'3');
    assert.match(await dest.innerText('#rosterList'),/Dragonite/);
    assert.equal(await dest.inputValue('#bike'),'2');
    assert.equal(await dest.evaluate(()=>prey.get({name:'Cranidos'}).damage),1.3);
    assert.deepEqual(await dest.evaluate(()=>accounts.map(n=>prey.forAccount(n).get({name:'Cranidos'}).damage)),[1.1,1.2,1.3,1]);
    assert.equal(await dest.evaluate(()=>bestiaryBonus.active.label(speciesByName.get('Charizard'))),'Bestiário +0,30%');
    await dest.reload();
    assert.deepEqual(await dest.evaluate(()=>accounts.map(n=>bestiaryBonus.forAccount(n).totals.FIRE)),[5,10,15,20]);
    assert.deepEqual(await dest.evaluate(()=>readRoster(3).items[0].refino),profile.refino);
    assert.deepEqual(await dest.evaluate(()=>marketBook.items().map(p=>[p.optionNo,p.level])),[[1,1151],[2,1190]]);
    assert.deepEqual(await dest.evaluate(()=>JSON.parse(localStorage.getItem(accountStorage(trainerKey,3)))),{level:1203,starter:'',shield:true});
    assert.deepEqual(await dest.evaluate(()=>accounts.map(n=>[accountLabel(n),readRoster(n).items.length,readRoster(n).ids.size])),
      [1,2,3,4].map(n=>['Teste '+n,1,n===1?0:1]));
    await dest.click('#transferToggle');
    const paste=async value=>{
      await dest.fill('#transferText',value);
      await dest.click('#importTeams');
      return dest.innerText('#transferMessage');
    };
    assert.match(await paste(text),/Novos 0 · Já cadastrados 4/);
    assert.equal(await dest.evaluate(()=>marketBook.items().length),2);
    let data=JSON.parse(text);
    data.teams[2].prey.cards[0].stars=5;
    assert.match(await paste(JSON.stringify(data)),/Novos 0/);
    assert.equal(await dest.evaluate(()=>prey.get({name:'Cranidos'}).damage),1.3);
    for(const team of data.teams) delete team.prey;
    data.teams[0].bestiary.species.Charizard=40000;
    assert.match(await paste(JSON.stringify(data)),/inválida/);
    for(const team of data.teams) delete team.bestiary;
    delete data.offers;
    data.teams[0].items[0].level=1200;
    data.teams[0].items.push({...profile,id:'b1',name:'Charizard'});
    data.teams[3].items[0].ivs.hp=42;
    assert.match(await paste(JSON.stringify(data)),/inválida/);
    assert.equal(await dest.evaluate(()=>readRoster(1).items.length),1);
    data.teams[3].items[0].ivs.hp=25;
    assert.match(await paste(JSON.stringify(data)),/Novos 1 · Já cadastrados 4/);
    assert.deepEqual(await dest.evaluate(()=>readRoster(1).items.map(p=>[p.name,p.level])),[['Dragonite',1151],['Charizard',1151]]);
    await dest.setViewportSize({width:375,height:820});
    assert.ok(await dest.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await source.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
    await source.click('#copyTeams');
    assert.equal(await source.inputValue('#transferText'),text);
    assert.deepEqual(errors,[]);
    console.log('Transferência OK');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
