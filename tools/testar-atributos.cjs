// node tools/testar-atributos.cjs
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const url=pathToFileURL(resolve(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const p=await browser.newPage({viewport:{width:1370,height:900}});
    p.setDefaultTimeout(8000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('requestfailed',r=>errors.push(r.url()));
    const click=s=>p.click(s);
    const count=async n=>assert.equal(await p.innerText('#statsCount'),n.toLocaleString('pt-BR')+' de 1.227 Pokémon');
    const displayed=()=>p.locator('#statsTable tbody tr').evaluateAll(trs=>trs.map(tr=>({
      name:tr.cells[1].firstChild.textContent,dex:+tr.dataset.dex,tier:tr.dataset.tier,
      stats:Array.from(tr.cells).slice(4).map(cell=>+cell.textContent)
    })));
    const readAll=async()=>{
      const list=[...await displayed()];
      while(await p.isEnabled('#statsNext')){
        await click('#statsNext');
        list.push(...await displayed());
      }
      assert.equal(new Set(list.map(r=>r.dex)).size,list.length);
      return list;
    };
    await p.goto(url);
    await click('#statsTab');
    await count(1227);
    assert.ok(await p.isVisible('#statsPreMega'));
    assert.ok(await p.isChecked('#statsPreMega'));
    const snapshot=await p.evaluate(()=>JSON.stringify(localStorage));
    const all=await readAll();
    // Verifica o intervalo da Wiki independentemente do filtro usado pela aba.
    const outland=await p.evaluate(()=>allSpecies.filter(m=>{
      const n=window.POKEIDLE_DEX_ORDER[m.name];
      return n>=2001 && n<=2058;
    }).map(m=>m.name));
    assert.equal(outland.length,58);
    const original=await p.evaluate(excluded=>allSpecies.filter(m=>!excluded.includes(m.name)).map(m=>({
      name:m.name,dex:window.POKEIDLE_DEX_ORDER[m.name],
      stats:[m.hp,m.atk,m.def,m.spatk,m.spdef,m.spd,m.hp+m.atk+m.def+m.spatk+m.spdef+m.spd]
    })),outland);
    assert.deepEqual(all.map(({tier,...r})=>r),original);
    assert.ok(!all.some(r=>r.dex>=2001 && r.dex<=2058));
    const specialForms={
      legend:['Mega Mewtwo X','Mega Mewtwo Y','Mega Latias','Mega Latios','Primal Kyogre',
        'Primal Groudon','Mega Rayquaza','Mega Heatran','Mega Zygarde'],
      myth:['Mega Darkrai','Mega Diancie','Mega Magearna','Mega Zeraora']
    };
    const isMega=r=>/^(Mega|Primal) /.test(r.name);
    const commonMegas=all.filter(r=>isMega(r) && !specialForms.legend.includes(r.name) && !specialForms.myth.includes(r.name));
    assert.equal(commonMegas.length,82);
    assert.deepEqual(all.filter(r=>r.tier==='mega'),commonMegas);
    assert.equal(all.filter(r=>r.tier==='normal').length,915);
    assert.equal(all.filter(r=>r.tier==='preMega').length,76);
    assert.equal(all.find(r=>r.name==='Hoopa Unbound').tier,'myth');
    assert.equal(all.find(r=>r.name==='Xurkitree').tier,'legend');
    await click('#statsPrev');
    assert.ok((await displayed()).length===40);
    await p.fill('#statsSearch','Brave Alakazam');
    await count(0);
    await click('#statsReset');
    const namesShown=async()=> (await displayed()).map(r=>r.name);
    await p.fill('#statsSearch','Venusaur');
    assert.deepEqual(await namesShown(),['Venusaur','Mega Venusaur']);
    await click('#statsTiers [value=mega]');
    assert.deepEqual(await namesShown(),['Venusaur']);
    await p.fill('#statsSearch','venosaur');
    assert.deepEqual(await namesShown(),['Venusaur']);
    await p.fill('#statsMin-def','130');
    await p.fill('#statsMin-spdef','130');
    await count(0);
    assert.match(await p.innerText('#statsEmpty'),/Venusaur.*DEF 83 .*SP.DEF 100 /);
    await p.fill('#statsMin-def','83');
    await p.fill('#statsMin-spdef','100');
    assert.deepEqual(await namesShown(),['Venusaur']);
    await click('#statsPreMega');
    await count(0);
    assert.match(await p.innerText('#statsEmpty'),/Marque Pré-Mega.*Venusaur/);
    await click('#statsTiers [value=mega]');
    assert.deepEqual(await namesShown(),['Mega Venusaur']);
    await click('#statsReset');
    await click('#statsToggle');
    await count(0);
    assert.ok(await p.isVisible('#statsPreMega'));
    await click('#statsPreMega');
    await count(76);
    assert.deepEqual(await readAll(),all.filter(r=>r.tier==='preMega'));
    await p.selectOption('#statsStage','final');
    await p.fill('#statsSearch','#003');
    assert.deepEqual(await namesShown(),['Venusaur']);
    await click('#statsTiers [value=mega]');
    await p.fill('#statsSearch','Venusaur');
    assert.deepEqual(await namesShown(),['Venusaur','Mega Venusaur']);
    await p.fill('#statsSearch','Mewtwo');
    await count(0);
    await click('#statsReset');
    await click('#statsToggle');
    await click('#statsTiers [value=mega]');
    await count(82);
    assert.deepEqual(await readAll(),commonMegas);
    for(const [tier,special] of Object.entries(specialForms)){
      const selector='#statsTiers [value='+tier+']';
      await click(selector);
      const combined=await readAll();
      assert.deepEqual(combined.filter(r=>isMega(r) && r.tier===tier).map(r=>r.name).sort(),[...special].sort());
      assert.equal(combined.filter(isMega).length,commonMegas.length+special.length);
      await click(selector);
      await count(82);
    }
    await click('#statsReset');
    await p.fill('#statsSearch','#006');
    await count(1);
    assert.equal((await displayed())[0].name,'Charizard');
    await click('#statsReset');
    for (const [key,v] of Object.entries({hp:90,def:100,spdef:110})) await p.fill('#statsMin-'+key,String(v));
    await count(27);
    assert.deepEqual(await displayed(),all.filter(({stats:s})=>s[0]>=90 && s[2]>=100 && s[4]>=110));
    await click('#statsTable [data-stat=spdef] button');
    const defenses=(await displayed()).map(r=>r.stats[4]);
    assert.deepEqual(defenses,defenses.slice().sort((a,b)=>b-a));
    await click('#statsDirection');
    assert.deepEqual((await displayed()).map(r=>r.stats[4]),defenses.reverse());
    await click('#statsToggle');
    await count(0);
    await click('#statsTiers [value=normal]');
    await count(1);
    assert.equal((await displayed())[0].name,'Umbreon');
    await click('#statsReset');
    await count(1227);
    for(const [key,i] of [['atk',1],['spatk',3],['spd',5]]){
      const max=Math.max(...all.map(r=>r.stats[i]));
      await p.fill('#statsMin-'+key,String(max));
      assert.deepEqual(await displayed(),all.filter(r=>r.stats[i]===max));
      await p.fill('#statsMin-'+key,'');
    }
    await p.selectOption('#statsRange','4');
    await count(39);
    await p.selectOption('#statsType','FIRE');
    assert.ok((await displayed()).some(r=>r.name==='Mega Charizard Y'));
    await click('#statsReset');
    await click('#statsTiers [value=mega]');
    await count(1032);
    assert.ok(await p.isVisible('#statsPreMega'));
    assert.ok(await p.isChecked('#statsPreMega'));
    await click('#statsPreMega');
    await count(944);
    const filtered=await readAll();
    const names=new Set(filtered.map(r=>r.name));
    for(const n of ['Charmander','Charmeleon','Charizard','Pichu','Ralts','Gallade','Gardevoir',
        'Slowking','Kleavor','Florges','Flabebe','Zygarde Complete','Kyogre','Mewtwo','Darkrai']) {
      assert.ok(!names.has(n),n);
    }
    for(const r of all.filter(isMega)){
      assert.ok(!names.has(r.name));
      assert.ok(!names.has(r.name.replace(/^(Mega|Primal) /,'').replace(/ [XYZ]$/,'')));
    }
    for(const n of ['Umbreon','Galarian Slowbro','Alolan Raichu','Ogerpon Wellspring','Hoopa Unbound']) {
      assert.ok(names.has(n),n);
    }
    await click('#statsPreMega');
    await count(1032);
    const withFinals=await readAll();
    const expected=new Set(all.filter(isMega).map(r=>r.name.replace(/^(Mega|Primal) /,'').replace(/ [XYZ]$/,'')));
    expected.delete('Floette'); // Ainda evolui para Florges.
    assert.deepEqual(new Set(withFinals.filter(r=>!names.has(r.name)).map(r=>r.name)),expected);
    assert.deepEqual(withFinals.filter(r=>names.has(r.name)),filtered);
    assert.ok(!withFinals.some(isMega));
    await p.selectOption('#statsStage','final');
    await count(644);
    await click('#statsTiers [value=legend]');
    await click('#statsTiers [value=myth]');
    await count(512);
    await p.fill('#statsSearch','Char');
    assert.deepEqual((await displayed()).filter(r=>r.name.startsWith('Char')).map(r=>r.name),['Charizard']);
    await p.fill('#statsSearch','Mewtwo');
    await count(0);
    await p.fill('#statsSearch','Darkrai');
    await count(0);
    await p.fill('#statsSearch','');
    await p.selectOption('#statsStage','early');
    assert.ok(await p.isVisible('#statsPreMega'));
    await count(381);
    await click('#statsTiers [value=mega]');
    assert.ok(await p.isVisible('#statsPreMega'));
    await click('#statsReset');
    await click('#statsTiers [value=mega]');
    assert.ok(await p.isChecked('#statsPreMega'));
    await click('#statsPreMega');
    await p.selectOption('#statsStage','final');
    await count(556);
    await p.fill('#statsSearch','Eevee');
    await count(0);
    await p.fill('#statsSearch','Umbreon');
    await count(1);
    await p.selectOption('#statsStage','early');
    await count(0);
    await p.fill('#statsSearch','Eevee');
    await count(1);
    assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),snapshot);
    await click('#statsReset');
    await p.selectOption('#statsRange','4');
    for(const id of ['farm','match','pve','level','bestiary']){
      await click('#'+id+'Tab');
      assert.ok(await p.isHidden('#statsPanel'));
      await click('#statsTab');
      assert.equal(await p.locator('.app-tabs [aria-pressed=true]').count(),1);
      await count(39);
    }
    await click('[data-open="rosterTab"]');
    assert.ok(await p.isVisible('#rosterPanel'));
    await click('#advancedPanel>summary');
    for(const width of [1366,1210,1000,840,390,320]){
      await p.setViewportSize({width,height:820});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.ok(await p.evaluate(()=>Array.from(document.querySelectorAll('.app-tabs button')).every(el=>
        el.getBoundingClientRect().right<=innerWidth+1 && el.scrollWidth<=el.clientWidth+1)));
    }
    await click('#statsReset');
    await p.selectOption('#statsSort','hp');
    assert.equal((await displayed())[0].stats[0],255);
    await click('#statsTiers [value=mega]');
    await count(1032);
    await p.fill('#statsSearch','venosaur');
    assert.deepEqual(await namesShown(),['Venusaur']);
    await click('#statsPreMega');
    await count(0);
    await click('#statsPreMega');
    assert.deepEqual(await namesShown(),['Venusaur']);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    console.log('Atributos base OK. 1227 formas sem Outland, 82 Megas comuns, 9 formas lendárias e 4 míticas, 944 sem linhagens Mega, 556 finais e 88 finais pré-Mega opcionais.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
