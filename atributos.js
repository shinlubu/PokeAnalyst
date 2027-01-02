// Só prepara o catálogo ao abrir a aba. Os valores são os da espécie na Pokédex.
function initBaseStats() {
  const $=ownedField, form=$('statsFilters'), table=$('statsTable'), sort=$('statsSort');
  if (table.tHead.rows[0].cells.length) return;
  const stats={hp:'HP',atk:'ATK',def:'DEF',spatk:'SP.ATK',spdef:'SP.DEF',spd:'SPD'};
  const keys=Object.keys(stats);
  const categories={normal:'Normal',legend:'Lendário',myth:'Mítico',mega:'Mega',preMega:'Final pré-Mega'};
  const tiers=Array.from($('statsTiers').querySelectorAll('input'));
  const stage=$('statsStage'), type=$('statsType'), range=$('statsRange'), search=$('statsSearch');
  // O CSV não tem coluna de estágio. A Wiki do PokeIdle dá a mesma chance
  // de Beast Ball (1,88%) às formas finais de hunt.
  // Arena e variantes especiais não seguem a tabela das hunts.
  const specialEvolvers=new Set(['Cosmog','Cosmoem','Type: Null','Kubfu','Poipole','Phione','Meltan']);
  // Cada linha evolutiva nacional com Mega é um grupo, inclusive ramificações.
  // Conferência por evolution_chain_id em https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_species.csv
  // Em PokeIdle as regionais são independentes. As formas de Zygarde têm números próprios.
  const families=[
    [1,2,3], [4,5,6], [7,8,9], [13,14,15], [16,17,18], [25,26,172],
    [35,36,173], [63,64,65], [69,70,71], [79,80,199], [92,93,94], [95,208],
    [120,121], [123,212,900], [129,130], [147,148,149], [152,153,154], [158,159,160],
    [179,180,181], [228,229], [246,247,248], [252,253,254], [255,256,257], [258,259,260],
    [280,281,282,475], [304,305,306], [307,308], [309,310], [318,319], [322,323],
    [333,334], [353,354], [358,433], [361,362,478], [371,372,373], [374,375,376],
    [396,397,398], [427,428], [443,444,445], [447,448], [459,460], [498,499,500],
    [529,530], [543,544,545], [559,560], [602,603,604], [607,608,609], [622,623],
    [650,651,652], [653,654,655], [656,657,658], [667,668], [669,670,671], [677,678],
    [686,687], [688,689], [690,691], [739,740], [767,768], [951,952],
    [969,970], [996,997,998], [718,8718,9718]
  ];
  const origins=new Set(allSpecies.filter(m=>m.capture==='mega').map(m=>{
    const name=m.name.replace(/^(Mega|Primal) /,'').replace(/ [XYZ]$/,'');
    return window.POKEIDLE_DEX_ORDER[name];
  }));
  const lineage=new Set(origins);
  for (const family of families) {
    if (family.some(id=>origins.has(id))) for (const id of family) lineage.add(id);
  }
  const catalog=speciesIndex.filter(({mon})=>!isOutlandPokemon(mon)).map(({mon,dex,name})=>{
    const special=specialSpeciesName(mon.name);
    const isMega=mon.capture==='mega';
    const final=isMega || (special ? !specialEvolvers.has(mon.name) : mon.balls.beast?.percent===1.88);
    const inMegaLine=isMega || lineage.has(Number(dex));
    // Exclui ramos sem Mega própria (Slowking) e estágios intermediários (Floette).
    const preMegaFinal=final && origins.has(Number(dex));
    // As espécies especiais exigem a raridade e a forma selecionadas.
    const tier=special ? (mythicals.has(special) ? 'myth' : 'legend') :
      (isMega ? 'mega' : preMegaFinal ? 'preMega' : 'normal');
    const total=keys.reduce((sum,key)=>sum+mon[key],0);
    return {mon,dex:Number(dex),name,tier,final,inMegaLine,preMegaFinal,total};
  });

  const fields=keys.map(key=>{
    const id='statsMin-'+key;
    $('statsMinima').insertAdjacentHTML('beforeend','<div class="field" data-stat="'+key+'">'+
      '<label for="'+id+'">'+stats[key]+'</label><span class="stats-input">'+
      '<input type="number" inputmode="numeric" id="'+id+'" min="0" step="1" placeholder="0" aria-label="'+stats[key]+' mínimo"></span></div>');
    return $(id);
  });
  for (const [code,label] of Object.entries(typeNames)) type.add(new Option(label,code));
  const columns={dex:'Nº',name:'Pokémon',types:'Tipos',pvpRange:'Alcance',...stats,total:'Total'};
  const head=table.tHead.rows[0];
  for (const [key,label] of Object.entries(columns)) {
    const th=document.createElement('th');
    th.scope='col';
    th.dataset.stat=key;
    if (key==='types') th.textContent=label;
    else {
      const caption=key==='dex'?'Nº da Pokédex':key==='pvpRange'?'Alcance PvP':label;
      sort.add(new Option(caption,key));
      th.innerHTML='<button type="button" aria-label="Ordenar por '+caption+'">'+label+'</button>';
      th.firstChild.onclick=()=>setOrder(key);
    }
    head.append(th);
  }
  const pageSize=40;
  let rows=[], page=0, direction=1;
  function filter() {
    const selected=new Set(tiers.filter(t=>t.checked).map(t=>t.value));
    $('statsToggle').textContent=selected.size===tiers.length?'Desmarcar todos':'Marcar todos';
    const withMega=selected.has('mega'), withPreMega=selected.has('preMega');
    const hint=$('statsStageHint');
    if (!selected.size) hint.textContent='';
    else if (stage.value==='early') hint.textContent='O filtro “Ainda evoluem” exclui as formas pré-Mega e Mega.';
    else if (!withMega && withPreMega) hint.textContent='Mantém as finais pré-Mega, como Venusaur, sem as Megas.';
    else if (!withMega) hint.textContent='Todas as linhagens com Mega estão ocultas.';
    else if (!selected.has('legend') || !selected.has('myth')) hint.textContent='Para ver Megas lendários ou míticos, marque também a categoria da espécie.';
    else hint.textContent='Desmarque Megas e Pré-Mega para ocultar a linhagem inteira.';
    const term=normalizeSpecies(search.value).replace(/^#/,'').replace(/^(mega)?ven[ou]ss?auro?$/,'$1venusaur');
    const minimum=fields.map(field=>field.valueAsNumber || 0);
    const invalid=fields.some(field=>!field.validity.valid);
    for (const [i,key] of keys.entries()) {
      head.querySelector('[data-stat="'+key+'"]').classList.toggle('minimum-active',minimum[i]>0);
    }
    rows=invalid ? [] : catalog.filter(row=>
      selected.has(row.tier) && (row.preMegaFinal ? withPreMega : withMega || !row.inMegaLine) &&
      (!stage.value || row.final===(stage.value==='final')) &&
      (!type.value || row.mon.types.includes(type.value)) &&
      (!range.value || row.mon.pvpRange===Number(range.value)) &&
      (!term || row.name.includes(term) || row.dex===Number(term)) &&
      keys.every((key,i)=>row.mon[key]>=minimum[i]));
    const empty=$('statsEmpty');
    empty.textContent=invalid ? 'Use números inteiros a partir de zero nos mínimos.' :
      !selected.size ? 'Marque pelo menos uma categoria.' :
      'Nenhum Pokémon atende a todos os filtros. Reduza um mínimo ou limpe os filtros.';
    if (!invalid && selected.size && term && !rows.length) {
      const target=catalog.find(r=>r.name===term || r.dex===Number(term));
      if (target) {
        const below=keys.flatMap((key,i)=>target.mon[key]<minimum[i] ?
          [stats[key]+' '+target.mon[key]+' (mínimo '+minimum[i]+')'] : []);
        if (target.preMegaFinal && !withPreMega) empty.textContent='Marque Pré-Mega para incluir '+target.mon.name+'.';
        else if (target.final && stage.value==='early') empty.textContent=target.mon.name+' é uma forma final. Altere o filtro Evolução.';
        else if (below.length) empty.textContent=target.mon.name+' está abaixo dos mínimos em '+below.join(' e ')+'.';
      }
    }
    orderRows();
  }
  function setOrder(key) {
    direction=key===sort.value ? -direction : (key==='dex' || key==='name' ? 1 : -1);
    sort.value=key;
    orderRows();
  }
  function orderRows() {
    const key=sort.value;
    const value=r=>r[key] ?? r.mon[key];
    rows.sort((a,b)=>{
      const diff=key==='name' ? a.mon.name.localeCompare(b.mon.name,'pt-BR') : value(a)-value(b);
      return direction*diff || a.dex-b.dex;
    });
    for (const th of head.cells) {
      if (th.dataset.stat===key) th.setAttribute('aria-sort',direction===1?'ascending':'descending');
      else th.removeAttribute('aria-sort');
    }
    const flip=$('statsDirection');
    flip.textContent=direction===1?'↑':'↓';
    flip.title=direction===1?'Ordenar do maior para o menor':'Ordenar do menor para o maior';
    flip.setAttribute('aria-label',flip.title);
    draw(0);
  }
  function rowMarkup({mon,dex,tier,final,inMegaLine,preMegaFinal,total}) {
    let stageLabel='';
    if (preMegaFinal) stageLabel=tier==='preMega'?'':' · Final pré-Mega';
    else if (mon.capture!=='mega') stageLabel=(final?' · Final':' · Evolui')+(inMegaLine?' · Linha Mega':'');
    else if (tier!=='mega') stageLabel=mon.name.startsWith('Primal ')?' · Primal':' · Mega';
    const badges=mon.types.map(t=>{
      const label=typeNames[t];
      return '<span style="--type:'+colors[label]+'">'+label+'</span>';
    }).join('');
    const values=keys.map(key=>'<td data-stat="'+key+'" data-label="'+stats[key]+'">'+mon[key]+
      '<span class="stat-track" style="--fill:'+(100*mon[key]/255)+'%"></span></td>').join('');
    return '<tr data-dex="'+dex+'" data-tier="'+tier+'"><td class="stats-dex">#'+dex+'</td>'+
      '<th scope="row">'+esc(mon.name)+'<small>'+categories[tier]+stageLabel+'</small></th>'+
      '<td class="stats-types">'+badges+'</td><td class="stats-range" data-label="Alcance">'+mon.pvpRange+
      (mon.pvpRange===1?' casa':' casas')+'</td>'+values+'<td class="stats-total" data-label="Total">'+total+'</td></tr>';
  }
  function draw(n) {
    page=n;
    const size=rows.length, pages=Math.ceil(size/pageSize);
    const start=page*pageSize;
    $('statsCount').textContent=fmtInteger(size)+' de '+fmtInteger(catalog.length)+' Pokémon';
    table.hidden=!size;
    $('statsEmpty').hidden=!!size;
    table.tBodies[0].innerHTML=rows.slice(start,start+pageSize).map(rowMarkup).join('');
    $('statsPages').hidden=pages<=1;
    $('statsPage').textContent='Página '+(page+1)+' de '+pages;
    $('statsPrev').disabled=page===0;
    $('statsNext').disabled=page+1>=pages;
  }
  function turn(delta) {
    draw(page+delta);
    $('statsSummary').scrollIntoView({block:'start'});
  }
  $('statsPrev').onclick=()=>turn(-1);
  $('statsNext').onclick=()=>turn(1);
  $('statsDirection').onclick=()=>setOrder(sort.value);
  sort.onchange=()=>{direction=sort.value==='dex' || sort.value==='name'?1:-1;orderRows();};
  $('statsToggle').onclick=()=>{
    const check=!tiers.every(t=>t.checked);
    for (const t of tiers) t.checked=check;
    filter();
  };
  form.onsubmit=event=>event.preventDefault();
  $('statsReset').onclick=()=>{
    form.reset();
    sort.value='dex';
    direction=1;
    filter();
  };
  form.oninput=filter;
  filter();
}
