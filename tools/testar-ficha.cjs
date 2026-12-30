const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'../index.html')).href;
const sheet=[
  '# Gardevoir — ficha do PokeIdle','','## O pokemon',
  '- Espécie: Gardevoir (#282) — PSYCHIC / FAIRY',
  '- Shiny: não','- Nível: 1,014','- Potência: P4 (+25% em todos os stats)',
  '- Qualidade: 1.387 (melhor que 83% dos nascimentos)','- IV somado: 129 de 192',
  '- Nota da Calculadora: 3.596 de 10 (Razoável)','- Poder (⚔): 3,803',
  '- HP de combate: 24,492 (o HP do stat × 12)','','## Stats',
  '| Stat | Base da espécie | IV (1–32) | Stat atual (nível 1,014) |',
  '|---|---|---|---|','| HP | 68 | 25 | 2,041 |','| ATK | 65 | 21 | 1,762 |',
  '| DEF | 65 | 32 | 2,124 |','| SP.ATK | 125 | 30 | 3,046 |',
  '| SP.DEF | 115 | 10 | 2,223 |','| SPD | 80 | 11 | 1,764 |',
  '| Total | 518 | 129 | 12,960 |','','## TMs e Z-Move',
  '- Z-Move: nenhum (sem TM elemental)','- TM AoE: não','','## Como o jogo calcula',
  '- Potência: P1 ×1 · P2 ×1.05 · P3 ×1.1 · P4 ×1.25 · P5 ×2',
  '- Shiny: ×3 em todos os stats','- IV: de 1 a 32 em cada stat (6 a 192 somados) · Qualidade: de 0.8 a 1.8'
].join('\n');
const escaped=sheet.replace(/^([#|-])/gm,'\\$1').replace(/\n/g,'\\\n');
const shiny=[
  '# Salamence — ficha do PokeIdle','## O pokemon',
  '- Espécie: Salamence (#373) — DRAGON / FLYING','- Shiny: sim',
  '- Nível: 1,108','- Potência: P1 (sem bônus)','- Qualidade: 1.096 (melhor que 43% dos nascimentos)',
  '- IV somado: 128 de 192','- Nota da Calculadora: 6.037 de 10 (Poderoso)',
  '- HP de combate: 67,884 (o HP do stat × 12)','## Stats',
  '| Stat | Base da espécie | Refino | IV (1–32) | Stat atual (nível 1,108) |',
  '|---|---|---|---|---|','| HP | 95 | +1 | 30 | 5,657 |','| ATK | 135 | +1 | 20 | 6,295 |',
  '| DEF | 80 | +1 | 32 | 5,187 |','| SP.ATK | 110 | +1 | 25 | 5,759 |',
  '| SP.DEF | 80 | +1 | 1 | 2,969 |','| SPD | 100 | 0 | 20 | 5,077 |',
  '| Total | 600 | +5 | 128 | 30,944 |','## TMs e Z-Move',
  '- Z-Move: nenhum (sem TM elemental)','- TM AoE: não','## Como o jogo calcula',
  '- Potência: P1 ×1 · P2 ×1.05 · P3 ×1.1 · P4 ×1.25 · P5 ×2','- Shiny: ×3 em todos os stats'
].join('\n').replace(/^([#|-])/gm,'\\$1').replace(/\n/g,'\\\n');
const refino={hp:1,atk:1,def:1,spatk:1,spdef:1};
const expected={name:'Gardevoir',level:1014,power:4,quality:1.387,
  ivs:{hp:25,atk:21,def:32,spatk:30,spdef:10,spd:11},aoe:false,shiny:false,zmove:false};
function check(p){
  for(const [k,v] of Object.entries(expected)) assert.deepEqual(p[k],v,k);
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage();
    page.setDefaultTimeout(8000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message); console.error(e.message);});
    await page.goto(url);
    await page.click('#levelTab');
    await page.fill('#huntLevel','1000');
    await page.click('[data-hunt="Riolu"]');
    await page.click('[data-compare="Gardevoir"]');
    const market=page.locator('.compare-editor');
    const paste=market.locator('textarea');
    await paste.fill(sheet.replaceAll('Gardevoir','Charizard'));
    assert.match(await market.innerText(),/ficha é de Charizard/);
    assert.ok(await page.isDisabled('#applyCandidateComparison'));
    for(const [category,code] of [['Físico','F'],['Especial','E'],['F','F'],['E','E']]){
      const full=sheet.replace('nenhum (sem TM elemental)','Z-Move FAIRY (o TM elemental de FAIRY: golpe permanente)'+
        '\n- Categoria: '+category+' — o dono troca entre Físico e Especial na ficha (5 min de espera entre trocas)'+
        '\n- Power: 2,800 no PvE');
      await paste.fill(full);
      assert.equal(await page.inputValue('#marketType'),'FAIRY');
      assert.equal(await page.inputValue('#marketCategory'),code);
      assert.ok(await page.isEnabled('#applyCandidateComparison'));
      assert.ok(!await page.isVisible('#compareLevel'));
    }
    for(const [value,type,category] of [['FAIRY (F)','FAIRY','F'],['Psíquico · E','PSYCHIC','E']]){
      await paste.fill(escaped.replace('nenhum (sem TM elemental)',value));
      assert.equal(await page.inputValue('#marketType'),type);
      assert.equal(await page.inputValue('#marketCategory'),category);
      assert.ok(await page.isEnabled('#applyCandidateComparison'));
      assert.ok(!await page.isVisible('#compareLevel'));
    }
    await paste.fill(escaped);
    check(await page.evaluate(()=>readMarketFields('Gardevoir')));
    assert.ok(!await page.isVisible('#compareLevel'));
    assert.match(await market.innerText(),/Gardevoir · Nv 1.014 · P4 · Q 1,387/);
    if (process.env.RATE_PREVIEW) await market.screenshot({path:'outputs/ficha-mercado.png'});
    await page.click('#applyCandidateComparison');
    check(await page.evaluate(()=>comparisonProfiles.Gardevoir));
    assert.match(await page.innerText('#results'),/Mercado · Nv 1.014/);
    await page.click('[data-compare="Gardevoir"]');
    await page.click('#saveMarketProfile');
    check(await page.evaluate(()=>roster[0]));
    const id=await page.evaluate(()=>roster[0].id);
    await page.click('[data-action=edit]');
    const input=page.locator('#profilePanel textarea');
    await input.fill(sheet.replace('| SPD |','| XXX |'));
    assert.ok(await page.isDisabled('#saveProfile'));
    check(await page.evaluate(()=>readOwnedFields()));
    await input.fill(sheet.replace('129 de','130 de'));
    assert.match(await page.innerText('#profilePanel'),/soma dos seis/);
    await input.fill(sheet.replace('1,014','1.015').replace('1.387','1,387'));
    await page.click('#saveProfile');
    assert.deepEqual(await page.evaluate(()=>roster.map(p=>[p.level,p.id])),[[1015,id]]);
    await page.click('#newProfile');
    await input.fill(sheet.replace('nenhum (sem TM elemental)','FAIRY'));
    assert.ok(await page.isDisabled('#saveProfile'));
    for(const [value,type,category] of [['Z-Move PSYCHIC (F, poder 2800)','PSYCHIC','F'],['FAIRY (E)','FAIRY','E']]){
      await input.fill(sheet.replace('nenhum (sem TM elemental)',value));
      const parsed=await page.evaluate(()=>readOwnedFields());
      assert.deepEqual([parsed.zmove,parsed.ztype,parsed.zcategory],[true,type,category]);
      assert.ok(await page.isEnabled('#saveProfile'));
      assert.ok(!await page.isVisible('#ownedLevel'));
    }
    await input.fill(sheet.replace('Shiny: não','Shiny: sim').replace('nenhum (sem TM elemental)','FAIRY (Físico)').replace('TM AoE: não','TM AoE: sim'));
    const p=await page.evaluate(()=>readOwnedFields());
    assert.ok(p.shiny && p.aoe && p.zmove && p.ztype==='FAIRY' && p.zcategory==='F');
    await page.click('#applyOwnedPokemon');
    assert.equal(await page.evaluate(()=>roster.length),1);
    await page.click('#rosterTab');
    await page.click('#newProfile');
    // Simula acesso negado e permitido sem usar a área de transferência do usuário.
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
      readText:async()=>{throw Error('indisponível');}
    }}));
    await page.click('#profilePanel .sheet-paste button');
    assert.match(await page.innerText('#advancedStatus'),/Ctrl \+ V/);
    await page.evaluate(text=>{navigator.clipboard.readText=async()=>text;},escaped);
    await page.click('#profilePanel .sheet-paste button');
    check(await page.evaluate(()=>readOwnedFields()));
    if(process.env.RATE_PREVIEW) await page.locator('#profilePanel').screenshot({path:'outputs/ficha-perfil.png'});
    await page.setViewportSize({width:375,height:760});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),375);
    await page.click('#profilePanel summary');
    await page.check('#ownedAo2');
    await page.click('#profilePanel summary');
    assert.match(await page.innerText('#profilePanel'),/Ao2/);
    await page.click('#saveProfile');
    await page.reload();
    assert.equal(await page.evaluate(()=>roster.length),2);
    check(await page.evaluate(()=>roster[1]));
    assert.ok(await page.evaluate(()=>roster[1].ao2));
    await page.setViewportSize({width:1280,height:800});
    await page.click('#pveTab');
    await page.click('[data-type="Dragão"]');
    await page.selectOption('#pveReference','hunt');
    await page.selectOption('#pveTarget','Gible');
    await page.click('[data-compare="Salamence"]');
    await paste.fill(shiny);
    assert.match(await market.innerText(),/Refino \+5/);
    await page.click('#applyCandidateComparison');
    const result=await page.evaluate(()=>{
      const profile=comparisonProfiles.Salamence, mon=speciesByName.get('Salamence');
      const stats=Object.keys(ivInputs).map(k=>profileStat(mon,k,profile,profile.level));
      const target=speciesByName.get('Gible');
      const match=prepareMatch(mon,target,profile,1);
      const plain=prepareMatch(mon,target,{...profile,refino:{}},1);
      return {stats,profile,attack:match.attack,base:mon.atk,plain:plain.attack,gap:match.gap};
    });
    assert.deepEqual(result.profile.refino,refino);
    assert.deepEqual(Object.values(result.profile.ivs),[30,20,32,25,1,20]);
    assert.deepEqual(result.stats,[5657,6295,5187,5759,2969,5077]);
    assert.equal(result.stats[0]*12,67884);
    assert.equal(result.base,135);
    assert.equal(result.gap,.7);
    assert.deepEqual(result.attack,{F:6295,E:5759});
    assert.ok(result.attack.F>result.plain.F && result.attack.E>result.plain.E);
    console.log('Salamence',result.stats);
    await page.fill('#trainerLevel','1025');
    const row=page.locator('tr.market-row[data-species="Salamence"]');
    await row.getByText('Mercado · Nv 1.030 · Anúncio Nv 1.108').waitFor();
    const simulation=await page.evaluate(()=>{
      const mon=speciesByName.get('Salamence'),targets=[speciesByName.get('Gible')];
      const original=comparisonProfiles.Salamence;
      const direct=estimate(mon,targets,{...original,level:1030});
      const pve=rankPve(targets).find(r=>r.market).result;
      const bestiary=rank(targets).find(r=>r.market).result;
      return [original.level,...[direct,pve,bestiary].map(r=>[r.level,r.attack.F,r.score,r.pace,r.xpBase])];
    });
    assert.equal(simulation[0],1108);
    assert.deepEqual(simulation[1],simulation[2]);
    assert.deepEqual(simulation[1],simulation[3]);
    console.log('Simulação',simulation[1]);
    await page.fill('#trainerLevel','1120');
    await row.getByText('Mercado · Nv 1.108',{exact:true}).waitFor();
    await page.click('[data-compare="Salamence"]');
    await paste.fill(shiny);
    await page.fill('#trainerLevel','1025');
    await market.getByText(/Nv 1.108 → Nv 1.030 em campo/).waitFor();
    assert.equal(await page.inputValue('#compareLevel'),'1108');
    assert.match(await page.innerText('#saveMarketProfile'),/Nv 1.030/);
    await page.click('#saveMarketProfile');
    await page.reload();
    assert.equal(await page.evaluate(()=>roster[2].level),1030);
    assert.deepEqual(await page.evaluate(()=>roster[2].refino),refino);
    await page.click('#advancedPanel > summary');
    await page.click('[data-index="2"] [data-action="edit"]');
    assert.deepEqual(await page.evaluate(()=>readOwnedFields().refino),refino);
    await page.click('#profilePanel .sheet-manual > summary');
    await page.click('#ownedRefine summary');
    await page.fill('#ownedRefineatk','3');
    await page.click('#saveProfile');
    assert.deepEqual(await page.evaluate(()=>roster[2].refino),{...refino,atk:3});
    await page.click('#newProfile');
    await input.fill(shiny);
    assert.equal(await page.evaluate(()=>readOwnedFields().level),1108);
    assert.deepEqual(await page.evaluate(()=>readOwnedFields().refino),refino);
    await input.fill(escaped);
    assert.deepEqual(await page.evaluate(()=>readOwnedFields().refino),{});
    assert.deepEqual(errors,[]);
    console.log('Cadastro, edição, comparação, IVs e ficha com Markdown OK');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
