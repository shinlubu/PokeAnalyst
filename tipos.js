// O golpe é avaliado contra a defesa completa. Cada sentido tem seus próprios golpes.
window.matchups=(()=>{
  const $=id=>document.getElementById(id);
  const codes=Object.keys(typeNames);
  const names=ts=>ts.map(t=>typeNames[t]);
  const key=ts=>[...ts].sort().join('/');
  const title=ts=>names(ts).join(' / ');
  const amount=n=>fmt(n)+'×';
  const tag=t=>chip(typeNames[t],1);
  const scale=[5.5,2.5,1,1/3,1/6,0];
  const search=$('mtSearch'), species=$('mtSpecies'), size=$('mtSize'), order=$('mtOrder');
  const attack=$('mtAttack'), defense=$('mtDefense'), real=$('mtReal'), rows=$('mtRows');
  const index=new Map(), options=new Map(), combinations=[];
  const byType=new Map(codes.map(t=>[t,[]])), byPair=new Map();
  let mine=[];
  const speciesList=document.createDocumentFragment();
  for (const m of allSpecies) {
    options.set(normalizeSpecies(m.name),m);
    speciesList.append(new Option(m.name,m.name));
    // A seleção própria inclui todas as formas da Pokédex, mesmo fora das hunts.
    for(const t of m.types) byType.get(t).push(m);
    const k=key(m.types);
    if(m.types.length===2) {
      if (!byPair.has(k)) byPair.set(k,[]);
      byPair.get(k).push(m);
    }
    if (m.capture!=='pokebola' || !(m.huntLevel>0)) continue;
    if (!index.has(k)) index.set(k,[]);
    index.get(k).push(m);
  }
  $('mtOptions').append(speciesList);
  function register(ts) {
    const list=index.get(key(ts))||[];
    combinations.push({ts,list,name:title(ts),aliases:ts.map(t=>[normalizeSpecies(t),normalizeSpecies(typeNames[t])]),
      species:list.map(m=>normalizeSpecies(m.name))});
  }
  codes.forEach((a,i)=>{
    register([a]);
    for(const b of codes.slice(i+1)) register([a,b]);
    const btn=document.createElement('button');
    btn.className='type-btn';
    btn.type='button';
    btn.textContent=typeNames[a];
    btn.insertAdjacentHTML('afterbegin',analyst.icon(typeNames[a]));
    btn.style.setProperty('--type',colors[typeNames[a]]);
    btn.dataset.code=a;
    btn.title=typeNames[a]+' · '+a;
    btn.onclick=()=>{
      mine=mine.includes(a) ? mine.filter(t=>t!==a) : [...mine.slice(0,1),a];
      species.value='';
      render();
    };
    $('mtPicker').append(btn);
  });
  function showSpecies() {
    const list=$('mtDexList');
    $('mtDex').hidden=!mine.length;
    if(!mine.length) {
      list.replaceChildren();
      return;
    }
    const matches=mine.length===1 ? byType.get(mine[0]) : byPair.get(key(mine));
    $('mtDexTitle').textContent='Pokémon de '+title(mine);
    $('mtDexCount').textContent=speciesCount(matches.length);
    const chosen=options.get(normalizeSpecies(species.value));
    list.innerHTML=matches.map(m=>{
      const location=m.capture==='pokebola' && !m.huntLevel ? 'Sem hunt' : huntLabel(m);
      return '<button type="button" class="mt-mon" data-mon="'+esc(m.name)+'" aria-pressed="'+(chosen===m)+'">'+
        '<span><small>#'+window.POKEIDLE_DEX_ORDER[m.name]+'</small> <b>'+esc(m.name)+'</b></span>'+
        '<small>'+esc(location)+'</small><span class="mt-mon-types">'+m.types.map(tag).join('')+'</span></button>';
    }).join('');
    const active=list.querySelector('[aria-pressed=true]');
    list.scrollTop=active ? active.offsetTop : 0;
  }
  $('mtDexList').onclick=e=>{
    const btn=e.target.closest('[data-mon]');
    if(!btn) return;
    const m=speciesByName.get(btn.dataset.mon);
    species.value=m.name;
    // Mantém o primeiro tipo escolhido mesmo que a Pokédex use a ordem inversa.
    mine=[mine[0],...m.types.filter(t=>t!==mine[0])];
    render();
    $('mtDexList').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  };
  for(const field of [attack,defense]){
    const out=field===attack;
    field.add(new Option('Qualquer dano',''));
    field.add(new Option(out?'Super efetivo':'Tenho fraqueza','weak'));
    field.add(new Option(out?'Adversário resiste':'Eu resisto','resist'));
    field.add(new Option(out?'Todos super efetivos':'Resisto ou sou imune a todos',out?'allStrong':'allSafe'));
    field.add(new Option(out?'Sem efeito · 0×':'Sou imune · 0×','0'));
    for(const value of scale.slice(0,-1)) field.add(new Option(amount(value)+(value===1?' · Neutro':''),String(value)));
    field.onchange=renderList;
  }
  function matches(hits,filter){
    if (!filter) return true;
    if (filter==='allStrong') return hits.every(h=>h.value>1);
    if (filter==='allSafe') return hits.every(h=>h.value<1);
    return hits.some(h=>filter==='weak'?h.value>1:filter==='resist'?h.value>0&&h.value<1:h.value===Number(filter));
  }
  function hit(t,targets) {
    return {t,value:effectiveness(t,names(targets))};
  }
  const tone=(v,out)=>v===1?'':(v>1)===out?'mt-good':'mt-bad';
  function showHit(h,out) {
    return '<span class="mt-hit '+tone(h.value,out)+'" style="--type:'+colors[typeNames[h.t]]+'">'+
      typeNames[h.t]+' <b>'+amount(h.value)+'</b></span>';
  }
  function summary() {
    const groups=(hits,out)=>scale.map(value=>{
      const items=hits.filter(x=>x.value===value);
      if (!items.length || value===1) return '';
      return '<div class="mt-band"><b class="'+tone(value,out)+'">'+amount(value)+'</b><div>'+
        items.map(x=>tag(x.t)).join('')+'</div></div>';
    }).join('') || '<p class="hint">Todos os tipos recebem 1×.</p>';
    $('mtSummary').innerHTML=mine.map(t=>'<section><h3>Atacando com '+typeNames[t]+'</h3>'+
      groups(codes.map(enemy=>({t:enemy,value:hit(t,[enemy]).value})),true)+'</section>').join('')+
      '<section><h3>Defendendo com '+title(mine)+'</h3>'+groups(codes.map(t=>hit(t,mine)),false)+'</section>'+
      '<p class="hint">Resumo contra tipos simples. Os tipos omitidos em cada grupo valem 1×.</p>';
  }
  function calculation(h,defenders) {
    const raw=names(defenders).map(d=>relations[typeNames[h.t]][d]??1);
    const parts=names(defenders).map((d,i)=>d+' ('+amount(raw[i])+')').join(' e ');
    return '<p><b>'+typeNames[h.t]+'</b> contra '+parts+' → '+amount(raw.reduce((a,b)=>a*b,1))+' → <b>'+amount(h.value)+' na hunt</b></p>';
  }
  function expand(row) {
    const {ts,off,inc,list}=row;
    return '<div class="mt-breakdown"><div><b>Seus golpes</b>'+off.map(h=>calculation(h,ts)).join('')+
      '</div><div><b>Golpes do adversário</b>'+inc.map(h=>calculation(h,mine)).join('')+'</div></div>'+
      '<p>'+(list.length?'<b>Na hunt</b> · '+list.map(m=>esc(m.name)+' (Nv '+fmtInteger(m.huntLevel)+')').join(' · '):
        'Nenhuma espécie com essa tipagem nas hunts da Pokédex local.')+'</p>';
  }
  function renderList() {
    $('mtTable').scrollTop=0;
    $('mtFilterNote').hidden=!(attack.value && attack.value!=='allStrong' || defense.value && defense.value!=='allSafe');
    const query=search.value.trim(), normalized=normalizeSpecies(query);
    const terms=query.split(/[\s,/+|]+/).map(normalizeSpecies).filter(Boolean);
    const found=[];
    if(mine.length) for(const entry of combinations){
      const {ts,list,aliases}=entry;
      if ((size.value && ts.length!==Number(size.value)) || (real.checked && !list.length)) continue;
      if (terms.length && !terms.every(q=>aliases.some(pair=>pair.some(s=>s.startsWith(q)))) &&
          !entry.species.some(s=>s.includes(normalized))) continue;
      const off=mine.map(t=>hit(t,ts)),inc=ts.map(t=>hit(t,mine));
      if (!matches(off,attack.value) || !matches(inc,defense.value)) continue;
      found.push({...entry,off,inc,dealt:Math.max(...off.map(h=>h.value)),taken:Math.max(...inc.map(h=>h.value))});
    }
    const compare={
      off:(a,b)=>b.dealt-a.dealt || a.taken-b.taken,
      threat:(a,b)=>b.taken-a.taken || a.dealt-b.dealt,
      safe:(a,b)=>a.taken-b.taken || b.dealt-a.dealt,
      name:(a,b)=>a.name.localeCompare(b.name,'pt-BR')
    }[order.value];
    found.sort((a,b)=>compare(a,b)||a.ts.length-b.ts.length||a.name.localeCompare(b.name,'pt-BR'));
    $('mtCount').textContent=found.length+(found.length===1?' confronto':' confrontos');
    if (!found.length) {
      rows.innerHTML='<p class="empty">'+(mine.length?'Nenhum confronto com esses filtros.':'Selecione sua tipagem para começar.')+'</p>';
      return;
    }
    rows.innerHTML=found.map(({ts,off,inc,list},i)=>
      '<details data-opponent="'+ts.join('/')+'"><summary class="mt-cols">'+
      '<span class="mt-foe"><span>'+ts.map(tag).join('')+'</span><small>'+
        (list.length?speciesCount(list.length):'Sem hunt')+(dayType && ts.includes(dayType) && !shield.checked?' · Dia ×2':'')+'</small></span>'+
      '<span class="mt-hits" data-side="Você causa">'+off.map(h=>showHit(h,true)).join('')+'</span>'+
      '<span class="mt-hits" data-side="Você recebe">'+inc.map(h=>showHit(h,false)).join('')+'</span>'+
      '</summary><div class="mt-more" data-row="'+i+'"></div></details>').join('');
    for (const el of rows.children) el.ontoggle=()=>{
      const content=el.lastElementChild;
      if (el.open && !content.childElementCount) content.innerHTML=expand(found[content.dataset.row]);
    };
  }
  function render(){
    for (const btn of $('mtPicker').children) {
      const code=btn.dataset.code;
      btn.setAttribute('aria-pressed',String(mine.includes(code)));
      btn.disabled=!!mine.length && code!==mine[0] && !byPair.has(key([mine[0],code]));
      btn.title=btn.disabled ? 'Sem Pokémon de '+title([mine[0],code])+' na Pokédex' : typeNames[code]+' · '+code;
    }
    showSpecies();
    $('mtTitle').textContent=mine.length?title(mine):'Confrontos';
    $('mtHint').textContent=mine.length===2?'Clique num tipo marcado para removê-lo. Um terceiro tipo substitui o segundo.':
      mine.length?'Escolha um Pokémon ou um segundo tipo. As duplas sem espécie na Pokédex estão desativadas.':
      'Escolha um tipo para ver todos os Pokémon que o possuem.';
    if (mine.length) summary();
    else $('mtSummary').replaceChildren();
    $('mtDay').hidden=!dayType;
    $('mtDay').textContent=dayType?'Dia de '+typeNames[dayType]+(mine.includes(dayType)?' · Seus atributos recebem ×2.':' · Sem bônus para você.')+
      (shield.checked?' O Shield anula o bônus do selvagem.':' “Dia ×2” indica bônus nos atributos do adversário.')+
      ' Os multiplicadores de tipo permanecem iguais.':'';
    renderList();
  }
  species.oninput=()=>{
    const m=options.get(normalizeSpecies(species.value));
    if(m) {mine=[...m.types];render();}
    else if (species.value) $('mtHint').textContent='Escolha uma espécie da lista para mudar a tipagem.';
    else render();
  };
  function resetFilters(){
    search.value=size.value=attack.value=defense.value='';
    real.checked=false;
    order.value='off';
  }
  $('mtClear').onclick=()=>{mine=[];species.value='';resetFilters();render();};
  $('mtReset').onclick=()=>{resetFilters();renderList();};
  search.oninput=renderList;
  size.onchange=order.onchange=real.onchange=renderList;
  return {render};
})();
