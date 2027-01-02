// Uma lista por exemplar da conta ativa. A troca de critério reutiliza as simulações.
window.bestFarms = (() => {
  const $=ownedField, num=fmtInteger;
  const panel=$('farmPanel'), area=$('farmRows'), goal=$('farmGoal');
  const layout=document.querySelector('main.wrap > .layout');
  const title=document.querySelector('h1'), intro=document.querySelector('.intro');
  const expanded=new Set();
  let groups=[], previous, epoch=0, lastAccount, huntCount=0;

  function compare(a,b) {
    // O empate em abates é pelo inteiro que o jogador vê na lista.
    if (area.dataset.order==='kills') {
      const delta=Math.round(b.rate)-Math.round(a.rate);
      if (delta) return delta;
    }
    return b.xp-a.xp || b.rate-a.rate || a.target.name.localeCompare(b.target.name,'pt-BR');
  }
  function huntCells({target,rate,xp}) {
    const buffs=[prey.get(target).label,bestiaryBonus.active.label(target)].filter(Boolean);
    const types=target.types.map(t=>typeNames[t]).join(' / ');
    return '<span class="farm-target"><b>'+esc(target.name)+'</b> <span>Nv '+num(target.huntLevel)+'</span>'+
      '<small>'+esc([types,...buffs].join(' · '))+'</small></span>'+
      '<span class="farm-kills">'+hourlyNumber(rate)+'</span>'+
      '<span class="farm-xp">'+hourlyXp(xp)+'</span>';
  }
  function farmGroup({p,hunts,market}) {
    const key=(market?'market:':'owned:')+p.id;
    const source=market?offerLabel(p)+reductionNote(p):'Meu Pokémon';
    const profile='<span class="farm-profile"><b>'+esc(p.name)+'</b> <span>Nv '+num(p.level)+'</span>'+
      '<small><span class="'+(market?'farm-offer':'farm-own')+'">'+source+'</span> · P'+p.power+' · Q '+fmt(p.quality)+(p.shiny?' · Shiny':'')+'</small>'+gymBonus.note(speciesByName.get(p.name),p)+'</span>';
    if (!hunts.length) return '<div class="farm-line farm-unavailable">'+profile+
      '<span>Sem hunt com rendimento estimável.</span></div>';
    const line=profile+huntCells(hunts[0]);
    if (hunts.length===1) return '<div class="farm-line">'+line+'</div>';
    const rest=hunts.slice(1,21);
    return '<details class="farm-group" data-id="'+esc(key)+'"'+(expanded.has(key)?' open':'')+'>'+
      '<summary class="farm-line">'+line+'<span class="farm-more">+'+rest.length+'</span></summary>'+
      '<ol start="2" aria-label="Outras hunts de '+esc(p.name)+'">'+rest.map((hunt,i)=>
        '<li class="farm-line"><span class="farm-pos">'+(i+2)+'º</span>'+huntCells(hunt)+'</li>').join('')+
      '</ol></details>';
  }
  function draw() {
    if (panel.hidden) return;
    const kills=area.dataset.order==='kills';
    $('farmInfo').textContent=xpLabel()+' · '+(kills?'Em caso de empate, vence a maior XP/h.':'Ordenado pela maior XP/h estimada.');
    if (area.getAttribute('aria-busy')==='true') return;
    const count=groups.length;
    const offers=groups.filter(g=>g.market).length;
    $('farmCount').textContent='Meus Pokémon ('+num(count-offers)+') · Mercado ('+num(offers)+') · '+num(huntCount)+' hunts '+
      (purchaseLevel?'até o Nv '+num(purchaseLevel-5):'sem filtro de nível. Informe o nível do treinador para ver só as liberadas.');
    if (!count || !huntCount) {
      area.innerHTML='<p class="empty">'+(!count?'Marque um Pokémon em Meus Pokémon ou uma oferta em Opções no mercado.':
        'Nenhuma hunt liberada neste nível.')+'</p>';
      return;
    }
    for (const group of groups) group.hunts.sort(compare);
    groups.sort((a,b)=>{
      if (!a.hunts.length || !b.hunts.length) return b.hunts.length-a.hunts.length;
      return compare(a.hunts[0],b.hunts[0]) || a.p.name.localeCompare(b.p.name,'pt-BR');
    });
    area.innerHTML='<div class="farm-line farm-columns"><span>Pokémon</span><span>Melhor hunt</span>'+
      '<span class="farm-kills">Abates/h'+(kills?' ↓':'')+'</span><span class="farm-xp">XP/h'+(kills?'':' ↓')+'</span></div>'+
      groups.map(farmGroup).join('');
  }
  async function refresh() {
    if (panel.hidden) return;
    const id=++epoch;
    prey.sync(null);
    if (account!==lastAccount) expanded.clear();
    lastAccount=account;
    const targets=huntSpecies.filter(t=>!purchaseLevel || t.huntLevel<=purchaseLevel-5);
    huntCount=targets.length;
    $('farmTitle').textContent=accountLabel(account)+' · Melhor hunt por Pokémon';
    area.setAttribute('aria-busy','true');
    area.replaceChildren();
    $('farmCount').textContent='Calculando hunts…';
    const next=roster.filter(p=>activeIds.has(p.id)).map(p=>({p,market:false,hunts:[]}));
    for (const p of marketBook.active()) next.push({p,market:true,hunts:[]});
    const jobs=next.flatMap(({p,hunts})=>targets.map(target=>({
      mon:speciesByName.get(p.name),profile:p,target,hunts
    })));
    await calculateHunts(jobs,()=>epoch===id,(done,total)=>{
      $('farmCount').textContent='Calculando · '+num(done)+' de '+num(total)+' confrontos';
    });
    if (epoch!==id) return;
    for (const {hunts,target,result} of jobs) {
      if (result.pace>0) hunts.push({target,rate:result.pace*3600,xp:result.xpBase});
    }
    groups=next;
    area.setAttribute('aria-busy','false');
    draw();
  }
  area.addEventListener('toggle',event=>{
    const item=event.target;
    if (!item.matches('.farm-group')) return;
    if (item.open) expanded.add(item.dataset.id);
    else expanded.delete(item.dataset.id);
  },true);
  goal.onclick=event=>{
    const button=event.target.closest('[data-goal]');
    if (!button || button.dataset.goal===area.dataset.order) return;
    area.dataset.order=button.dataset.goal;
    for (const option of goal.children) option.setAttribute('aria-pressed',String(option===button));
    draw();
  };
  const matches=$('matchPanel'), stats=$('statsPanel');
  const sections={farmTab:panel,matchTab:matches,statsTab:stats};
  function open(tabId) {
    if (!sections[tabId].hidden) return;
    if (!panel.hidden) stopFarm();
    renderId++;
    if (!layout.hidden) previous={title:title.textContent,desc:intro.textContent,footer:document.querySelector('.footer').hidden};
    layout.hidden=true;
    for (const [id,section] of Object.entries(sections)) section.hidden=id!==tabId;
    document.querySelector('.footer').hidden=true;
    for (const tab of document.querySelectorAll('.app-tabs button')) tab.setAttribute('aria-pressed',String(tab.id===tabId));
    if (tabId==='statsTab') {
      title.textContent='Atributos base';
      intro.textContent='Compare os valores da Pokédex sem bônus da conta. Cada Pokémon precisa atingir todos os mínimos preenchidos.';
      initBaseStats();
      return;
    }
    if (tabId==='matchTab') {
      title.textContent='Confronto de tipos';
      intro.textContent='Escolha um ou dois tipos para comparar o dano causado e recebido contra cada tipagem da hunt.';
      render();
      return;
    }
    title.textContent='Meus melhores farms';
    intro.textContent='Compare os Pokémon e anúncios marcados nas opções avançadas. Abra uma linha para ver até 20 outras hunts.';
    refresh();
  }
  function stopFarm() {
    epoch++;
    groups=[];
    area.replaceChildren();
  }
  function leave(showPve,showLevel=false) {
    if (layout.hidden) {
      if (!panel.hidden) stopFarm();
      for (const [id,section] of Object.entries(sections)) {
        section.hidden=true;
        $(id).setAttribute('aria-pressed','false');
      }
      layout.hidden=false;
      title.textContent=previous.title;
      intro.textContent=previous.desc;
      document.querySelector('.footer').hidden=previous.footer;
      $('bestiaryTab').setAttribute('aria-pressed',String(!showPve && !showLevel));
      $('levelTab').setAttribute('aria-pressed',String(showLevel));
      $('pveTab').setAttribute('aria-pressed',String(showPve));
      if (showPve===pveMode && showLevel===levelMode) {render();return;}
    }
    switchSection(showPve,showLevel);
  }
  for (const id of Object.keys(sections)) $(id).onclick=()=>open(id);
  $('levelTab').onclick=()=>leave(false,true);
  $('pveTab').onclick=()=>leave(true);
  $('bestiaryTab').onclick=()=>leave(false);
  function manage(tab) {
    $('advancedPanel').open=true;
    $(tab).click();
    $('advancedPanel').scrollIntoView({block:'start'});
  }
  $('farmManage').onclick=()=>manage('rosterTab');
  $('farmMarket').onclick=()=>manage('marketTab');
  return {refresh,draw};
})();
