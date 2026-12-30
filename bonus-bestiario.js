// Os totais usam centésimos de ponto percentual. 70 equivale a +0,70%.
function createBestiaryBonus() {
  const storageKey='pokeidle.bestiario.bonus.v1';
  const key=n=>accountStorage(storageKey,n);
  const codes=Object.keys(typeNames);
  const tiers=new Map([[25000,5],[50000,15],[100000,50]]);
  const eligible=new Map(huntSpecies.map(mon=>[mon.name,mon]));
  const empty=()=>({mode:'types',types:{},species:{}});
  const validMap=(m,check)=>m && typeof m==='object' && !Array.isArray(m) &&
    Object.entries(m).every(([k,v])=>Number.isInteger(v) && check(k,v));
  function validate(data) {
    if (!['types','species'].includes(data?.mode) ||
        !validMap(data.types,(k,v)=>codes.includes(k) && v>=0 && v<=10000) ||
        !validMap(data.species,(k,v)=>eligible.has(k) && tiers.has(v))) throw Error('Bestiário inválido');
    return data;
  }
  const read=n=>validate(JSON.parse(localStorage.getItem(key(n)) || 'null') ?? empty());
  const percent=points=>(points/100).toFixed(2).replace('.',',');
  function calculate(data) {
    const totals=Object.fromEntries(codes.map(c=>[c,data.mode==='types' ? data.types[c] || 0 : 0]));
    if(data.mode==='species') {
      for(const [name,tier] of Object.entries(data.species)) {
        for(const code of eligible.get(name).types) totals[code]+=tiers.get(tier);
      }
    }
    const sum=target=>target.types.reduce((n,t)=>n+(totals[t] || 0),0);
    return {
      totals, signature:codes.map(c=>totals[c]).join(','),
      factor:target=>1+sum(target)/10000,
      label:target=>sum(target) ? 'Bestiário +'+percent(sum(target))+'%' : ''
    };
  }

  const grid=ownedField('bonusTypes'), rows=ownedField('bonusRows');
  const search=ownedField('bonusSearch'),marked=ownedField('bonusMarked');
  const buttons=document.querySelectorAll('[data-bonus-mode]');
  const error=ownedField('bonusError');
  let data=empty(), active=calculate(data), timer;
  grid.innerHTML=codes.map(c=>'<label style="--stripe:'+colors[typeNames[c]]+'"><span>'+typeNames[c]+
    '</span><input type="text" inputmode="decimal" data-type="'+c+'" placeholder="0,00" aria-label="Bônus contra '+typeNames[c]+' em porcentagem">%</label>').join('');
  const inputs=[...grid.querySelectorAll('input')];
  const options='<option value="0">Menos de 25 mil</option>'+[...tiers].map(([n,v])=>
    '<option value="'+n+'">'+n/1000+' mil · +'+percent(v)+'%</option>').join('');
  const searchable=huntSpecies.map(mon=>({
    mon, dex:window.POKEIDLE_DEX_ORDER[mon.name],
    terms:[mon.name,...mon.types.map(t=>typeNames[t])].map(normalizeSpecies)
  }));
  function showSpecies() {
    const q=normalizeSpecies(search.value).replace(/^#/,'');
    const matches=searchable.filter(({mon,dex,terms})=>(!marked.checked || data.species[mon.name]) &&
      (!q || String(dex)===q || terms.some(t=>t.includes(q))));
    rows.innerHTML=matches.map(({mon,dex})=>{
      const tier=data.species[mon.name] || 0;
      return '<label class="bonus-row'+(tier?' has-bonus':'')+'"><span>'+esc(mon.name)+
        '<small>#'+dex+' · '+mon.types.map(t=>typeNames[t]).join(' / ')+'</small></span>'+
        '<select data-mon="'+esc(mon.name)+'" aria-label="Abates de '+esc(mon.name)+'">'+
        options.replace('value="'+tier+'"','value="'+tier+'" selected')+'</select></label>';
    }).join('') || '<p>Nenhuma espécie encontrada neste filtro.</p>';
    rows.scrollTop=0;
  }
  function updateStatus() {
    const count=codes.filter(c=>active.totals[c]).length;
    ownedField('dexBonusStatus').textContent=accountLabel(account)+' · '+
      (count ? count+(count===1?' tipo':' tipos')+' com bônus' : 'Sem bônus');
  }
  function showTotals(typing=null) {
    for(const input of inputs) {
      const value=active.totals[input.dataset.type];
      if(input!==typing && !input.hasAttribute('aria-invalid')) input.value=value?percent(value):'';
      input.readOnly=data.mode==='species';
      input.parentElement.classList.toggle('has-bonus',!!value);
    }
    updateStatus();
  }
  function showMode() {
    const bySpecies=data.mode==='species';
    for(const b of buttons) b.setAttribute('aria-pressed',String(b.dataset.bonusMode===data.mode));
    ownedField('bonusGuide').textContent=bySpecies ?
      'Marque o maior patamar de abates de cada espécie na Pokédex, incluindo o Safari. Cada forma regional conta separadamente. Espécies de Outland ficam fora da lista. Os totais abaixo são automáticos.' :
      'Digite o bônus total de dano de cada tipo como aparece no jogo. Para +0,70%, digite 0,70. Deixe em branco para zerar.';
    ownedField('bonusSpecies').hidden=!bySpecies;
    if(bySpecies) showSpecies();
    else rows.replaceChildren();
    for(const input of inputs) input.removeAttribute('aria-invalid');
    error.textContent='';
    showTotals();
  }
  function restore() {
    clearTimeout(timer);
    try {data=read(account);}
    catch {data=empty();storageWarning('Não foi possível carregar o Bestiário desta conta.');}
    active=calculate(data);
    search.value='';
    marked.checked=false;
    showMode();
  }
  function save(next,typing=null) {
    try {localStorage.setItem(key(account),JSON.stringify(validate(next)));}
    catch {
      showMode();
      error.textContent='Não foi possível salvar o bônus neste navegador. Os valores anteriores foram mantidos.';
      return;
    }
    const changedMode=next.mode!==data.mode;
    data=next;
    active=calculate(data);
    if(changedMode) showMode();
    else showTotals(typing);
    clearTimeout(timer);
    if(typing) timer=setTimeout(render,250);
    else render();
  }
  for(const button of buttons) button.onclick=()=>{
    if(button.dataset.bonusMode!==data.mode) save({...data,mode:button.dataset.bonusMode});
  };
  search.oninput=marked.onchange=showSpecies;
  rows.onchange=({target})=>{
    const name=target.dataset.mon, tier=Number(target.value);
    const species={...data.species};
    if(tier) species[name]=tier;
    else delete species[name];
    target.parentElement.classList.toggle('has-bonus',!!tier);
    save({...data,species});
    if(!tier && marked.checked) showSpecies();
  };
  grid.oninput=({target})=>{
    const raw=target.value.trim().replace(/%$/,'').trim().replace(',','.');
    if(raw && (!/^\+?(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(raw) || Number(raw)>100)) {
      target.setAttribute('aria-invalid','true');
      error.textContent='Digite de 0 a 100 com até duas casas decimais. Valor inválido não salvo.';
      return;
    }
    target.removeAttribute('aria-invalid');
    if(!grid.querySelector('[aria-invalid]')) error.textContent='';
    const types={...data.types}, code=target.dataset.type;
    const value=Math.round(Number(raw)*100);
    if(value) types[code]=value;
    else delete types[code];
    save({...data,types},target);
  };
  grid.onfocusout=({target})=>{
    target.removeAttribute('aria-invalid');
    error.textContent='';
    showTotals();
  };
  return {storageKey,key,validate,restore,updateStatus,get active(){return active;},forAccount:n=>calculate(read(n))};
}
