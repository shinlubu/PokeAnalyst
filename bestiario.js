function createDexView() {
  const $=ownedField, search=$('dexSearch'), hint=$('dexSearchHint');
  const own=$('dexOwn'), market=$('dexMarket'), mean=$('dexMean');
  const type=$('dexTargetType'), level=$('dexTargetLevel'), unlocked=$('dexUnlocked');
  const groupHunts=$('dexGroupHunts');
  const huntable=m=>m.capture==='pokebola' && m.huntLevel>0;
  const hunts=allSpecies.filter(huntable);
  const dex=m=>window.POKEIDLE_DEX_ORDER[m.name];
  const inDex=()=>!pveMode && !levelMode;
  let withPokemon=false, sortedView=null;
  const withMode=()=>inDex() && withPokemon;
  const selectable=m=>withMode() || (huntable(m) && (!isOutlandPokemon(m) || m.name===targetName));
  for(const [code,name] of Object.entries(typeNames)) type.add(new Option(name,code));
  for(const n of availableLevels) level.add(new Option('Nv '+fmtInteger(n),n));
  $('dexOptions').innerHTML=allSpecies.map(m=>'<option value="'+esc(m.name)+'">#'+dex(m)+' · '+
    m.types.map(t=>typeNames[t]).join(' / ')+'</option>').join('');

  function choose(mon) {
    targetName=mon.name;
    filterType=typeNames[mon.types[0]];
    const combo=comboName(mon);
    if (![...comboPicker.options].some(o=>o.value===combo)) comboPicker.add(new Option(combo,combo));
    comboPicker.value=combo;
    comparisonTargetName='';
    if(!huntable(mon)) withPokemon=true;
    render();
  }
  function lookup(commit) {
    const q=normalizeSpecies(search.value).replace(/^#/,'');
    hint.textContent='';
    if(!q) return;
    const exact=speciesIndex.find(x=>x.name===q || (Number(q)>0 && Number(x.dex)===Number(q)));
    if(exact && (commit || !/^\d+$/.test(q))) return choose(exact.mon);
    if(commit) {
      const list=speciesIndex.filter(x=>x.name.includes(q));
      if(list.length===1) choose(list[0].mon);
      else hint.textContent=list.length?'Escolha uma das espécies da lista.':'Espécie não encontrada.';
    }
  }
  search.oninput=()=>lookup(false);
  search.onchange=()=>{if(search.value!==targetName) lookup(true);};
  search.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();lookup(true);}};
  search.onfocus=()=>search.select();
  search.onsearch=()=>{if(!search.value){targetName=filterType=comboPicker.value='';render();}};
  function direction(withMon) {
    if(withMon===withPokemon) return;
    withPokemon=withMon;
    comparisonTargetName='';
    if(targetName) choose(speciesByName.get(targetName));
    else render();
  }
  $('dexAgainst').onclick=()=>direction(false);
  $('dexWith').onclick=()=>direction(true);
  groupHunts.onchange=reorder;
  for(const field of [own,market,mean,type,level,unlocked]) field.onchange=render;
  function sync(){
    sortedView=null;
    $('dexControls').hidden=!inDex();
    $('dexSources').hidden=!inDex() || (!withPokemon && !comboPicker.value);
    $('dexHuntFilters').hidden=!withMode();
    megaFilter.parentElement.hidden=withMode();
    if(!inDex()) return;
    const mon=speciesByName.get(targetName);
    search.value=targetName;
    hint.textContent=mon && !huntable(mon)?'Sem hunt própria. Disponível como atacante.':'';
    $('dexAgainst').disabled=!!mon && !huntable(mon);
    $('dexWith').setAttribute('aria-pressed',String(withPokemon));
    $('dexAgainst').setAttribute('aria-pressed',String(!withPokemon));
    $('choose-title').textContent=withPokemon?'Tipo do atacante':'Tipo do alvo';
    $('result-title').textContent=withPokemon?'Onde farmar'+(mon?' com '+mon.name:''):
      mon?'Recomendados contra '+mon.name:'Melhores respostas';
    targetPicker.labels[0].textContent=withPokemon?'Pokémon atacante':'Pokémon para derrotar';
  }
  function reset(){
    withPokemon=false;
    type.value=level.value='';
    unlocked.checked=groupHunts.checked=false;
    own.checked=market.checked=mean.checked=true;
  }
  function include(row) {
    if(!inDex() || $('dexSources').hidden) return true;
    return row.personal?own.checked:row.market?market.checked:mean.checked;
  }
  function metric(row,order=orderPicker.value) {
    switch(order) {
      case 'base':return row.base;
      case 'kills':return row.result.pace*3600;
      case 'xp':return row.result.xpBase*(1+xpPercent/100);
      default:return row.target ? row.result.score : Math.round(row.result.score);
    }
  }
  const compare=(a,b)=>metric(b)-metric(a) || b.result.score-a.result.score ||
    (a.target?dex(a.target)-dex(b.target):a.mon.name.localeCompare(b.mon.name,'pt-BR'));
  function reorder(){
    if(!withMode() || !sortedView) return false;
    sortedView();
    return true;
  }
  function sortHeaders(out,offset) {
    const headers=out.querySelectorAll('.recommendation-table thead th');
    ['base','average','kills','xp'].forEach((key,i)=>{
      const header=headers[offset+i], button=document.createElement('button');
      button.type='button';
      button.className='metric-sort';
      button.textContent=header.textContent;
      button.title='Ordenar por '+header.textContent+' do maior para o menor';
      if(key===orderPicker.value) header.setAttribute('aria-sort','descending');
      button.onclick=()=>{
        orderPicker.value=key;
        orderPicker.dispatchEvent(new Event('change'));
        out.querySelector('th[aria-sort] button')?.focus({preventScroll:true});
      };
      header.replaceChildren(button);
    });
  }
  function variants(mon) {
    const list=[];
    for(const personal of activeProfiles().filter(p=>p.name===mon.name)) {
      list.push({personal,source:personal.id?'Meu Pokémon':'Teste'});
    }
    if(!manualOnly.has(mon)) {
      const offers=marketBook.grouped().get(mon.name)||[];
      const draft=marketForBattle(mon.name);
      if(draft) offers.push(draft);
      for(const market of offers) list.push({market,source:offerLabel(market)});
      list.push({source:'Média'});
    }
    return list.filter(include);
  }
  async function show(mon,out,sub) {
    const empty=message=>{out.innerHTML='<div class="empty">'+message+'</div>';};
    if(!mon) {
      sub.textContent='Escolha o Pokémon que vai atacar.';
      out.innerHTML=analyst.welcome(true);
      return;
    }
    sub.textContent='#'+dex(mon)+' · '+mon.types.map(t=>typeNames[t]).join(' / ')+
      ' · ATK '+mon.atk+' · SP.ATK '+mon.spatk+' · SPD '+mon.spd;
    if(unlocked.checked && !purchaseLevel) return empty('Informe o nível do treinador para filtrar as hunts liberadas.');
    const profiles=variants(mon);
    if(!profiles.length) return empty(manualOnly.has(mon)?'Selecione um exemplar seu desta espécie nas opções avançadas.':
      'Confira os exemplares selecionados em Meus Pokémon, os anúncios ativos ou marque Média.');
    const targets=hunts.filter(t=>(!type.value || t.types.includes(type.value)) &&
      (!level.value || t.huntLevel===Number(level.value)) && (!unlocked.checked || t.huntLevel<=purchaseLevel-5) &&
      (outlandFilter.checked || !isOutlandPokemon(t)));
    if(!targets.length) return empty('Nenhuma hunt disponível para os filtros escolhidos.');
    const id=renderId, rows=[];
    empty('Calculando '+fmtInteger(targets.length)+' hunts…');
    const jobs=[],reference=baseProfile(targets);
    for(const target of targets) {
      // A espécie tem uma única referência por hunt, mesmo com várias ofertas.
      const base={mon,target,profile:reference};
      jobs.push(base);
      for(const profile of profiles) {
        jobs.push({mon,target,base,variant:profile,profile:profile.personal || profile.market});
      }
    }
    await calculateHunts(jobs,()=>id===renderId,(done,total)=>{
      out.firstElementChild.textContent='Calculando · '+fmtInteger(done)+' de '+fmtInteger(total)+' confrontos';
    });
    if(id!==renderId) return;
    for(const {target,base,variant,result} of jobs) {
      if(variant && result.valid) rows.push({...variant,mon,target,base:base.result.score,result});
    }
    if(!rows.length) return empty('Sem dano ou fora do alcance da simulação para estes filtros.');
    const pageSize=40;
    let pages, huntCount;
    const skipped=targets.length*profiles.length-rows.length;
    function paginate() {
      pages=[];
      const ordered=rows.slice().sort(compare);
      if(!groupHunts.checked) {
        for(let i=0;i<ordered.length;i+=pageSize) pages.push([ordered.slice(i,i+pageSize)]);
        return;
      }
      // A primeira ocorrência de cada alvo é seu melhor resultado no critério atual.
      const groups=new Map();
      for(const row of ordered) {
        if(!groups.has(row.target)) groups.set(row.target,[]);
      }
      // Mantém a sequência de exemplares da simulação (meus, anúncios e média).
      for(const row of rows) groups.get(row.target).push(row);
      huntCount=groups.size;
      let used=0;
      for(const group of groups.values()) {
        if(!pages.length || used+group.length>pageSize) {
          pages.push([]);
          used=0;
        }
        pages[pages.length-1].push(group);
        used+=group.length;
      }
    }
    function targetInfo(target) {
      const bonus=[bestiaryBonus.active.label(target),prey.get(target).label].filter(Boolean).join(' · ');
      return target.types.map(t=>typeNames[t]).join(' / ')+(bonus?' · '+esc(bonus):'');
    }
    function renderRow({target,base,result,source,personal,market}) {
      const details=groupHunts.checked?'':'<td>'+esc(target.name)+'<small>'+targetInfo(target)+
        '</small></td><td data-label="Hunt">'+huntLabel(target)+'</td>';
      return '<tr class="'+(personal?'mine':market?'market-row':'')+'">'+details+
        '<td'+(groupHunts.checked?'':' data-label="Atacante"')+'>'+source+
        '<small>'+referenceLabel(result)+reductionNote(market)+'</small>'+gymBonus.note(mon,personal || market)+'</td><td data-label="Pontos base">'+
        fmtInteger(base)+'</td><td class="points" data-label="Pontos atuais">'+fmtInteger(result.score)+'</td>'+
        hourlyMarkup(result)+'</tr>';
    }
    function draw(page) {
      const grouped=groupHunts.checked;
      const entries=pages[page].map(group=>{
        const {target}=group[0];
        const heading=grouped?'<tr class="hunt-heading"><th colspan="5" scope="rowgroup">'+esc(target.name)+
          ' · '+huntLabel(target)+' <span>· '+targetInfo(target)+'</span></th></tr>':'';
        return '<tbody>'+heading+group.map(renderRow).join('')+'</tbody>';
      }).join('');
      out.innerHTML='<section class="group"><div class="group-title"><span>'+esc(mon.name)+' · '+orderPicker.selectedOptions[0].text+
        '</span><span>'+(grouped?fmtInteger(huntCount)+(huntCount===1?' hunt':' hunts')+' · ':'')+fmtInteger(rows.length)+' resultados</span></div><p class="rates-note">'+
        (grouped?'Hunts ordenadas pelo melhor resultado de cada alvo. ':'')+
        (mean.checked && !manualOnly.has(mon)?'Base e média':'Base')+' · '+(purchaseLevel?'Treinador + 5 · Nv '+fmtInteger(purchaseLevel):'nível de cada hunt')+' · '+
        '<span class="xp-note">'+xpLabel()+'</span> · Abates/h e XP/h estimados.'+
        (skipped?' '+fmtInteger(skipped)+' confrontos sem dano ou fora do alcance da simulação.':'')+'</p>'+
        '<div class="recommendation-table-wrap"><table class="recommendation-table dex-hunts'+(grouped?' grouped':'')+'"><thead><tr>'+
        (grouped?'':'<th>Alvo</th><th>Hunt</th>')+'<th>Atacante</th><th>Pontos base</th><th>Pontos atuais</th><th>Abates/h</th><th>XP/h</th>'+
        '</tr></thead>'+entries+'</table></div>'+
        (pages.length>1?'<div class="dex-pages"><button type="button" class="compare-button" id="dexPrev" '+(!page?'disabled':'')+
        '>← Anterior</button><span>Página '+(page+1)+' de '+pages.length+'</span><button type="button" class="compare-button" id="dexNext" '+
        (page===pages.length-1?'disabled':'')+'>Próxima →</button></div>':'')+'</section>';
      sortHeaders(out,grouped?1:3);
      if(pages.length>1) {
        const go=n=>{draw(n);$('result-title').scrollIntoView({block:'start'});};
        $('dexPrev').onclick=()=>go(page-1);
        $('dexNext').onclick=()=>go(page+1);
      }
    }
    sortedView=()=>{paginate();draw(0);};
    sortedView();
  }
  return {sync,reset,include,selectable,metric,reorder,sortHeaders,show,get withMode(){return withMode();}};
}
