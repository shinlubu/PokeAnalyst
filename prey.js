// Cartelas locais da Prey conforme a wiki de 27/12. A virada segue o relógio de Brasília.
function createPrey({species,storageKey,refresh,warn}) {
  const el = id => document.getElementById(id);
  const names = new Map(species.map(mon=>[mon.name.toLowerCase(),mon.name]));
  const namesList = document.createDocumentFragment();
  for (const name of names.values()) namesList.append(new Option(name,name));
  el('preyOptions').append(namesList);
  const tabs = [...document.querySelectorAll('[data-prey-slot]')];
  const stars = Array.from({length:5},(_,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent='★';
    button.setAttribute('aria-label',(i+1)+(i ? ' estrelas' : ' estrela'));
    button.onclick=()=>edit({stars:i+1});
    document.querySelector('.prey-stars').append(button);
    return button;
  });
  const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',
    year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});
  function day(now=Date.now()) {
    const local=Object.fromEntries(clock.formatToParts(now).map(p=>[p.type,p.value]));
    return new Date(Date.UTC(+local.year,+local.month-1,+local.day-(+local.hour<18 ? 1 : 0))).toISOString().slice(0,10);
  }
  const empty=()=>({name:'',kind:'',stars:0,chance:''});
  let cards, selected=0, key, date, target, enabled=true;
  const effects=new Map();
  const neutral={damage:1,incoming:1,extras:0,capture:1,label:''};
  const get=mon=>effects.get(mon?.name) || neutral;
  const signature=()=>JSON.stringify([...effects]);
  function effect(card) {
    const {kind,stars:n}=card;
    if (!card.name || !n || !kind) return null;
    const out={...neutral};
    if (kind==='damage') {
      out.damage=1+n/10;
      out.label='Dano +'+10*n+'%';
    } else if (kind==='defense') {
      out.incoming=1-n/10;
      out.label='Dano recebido −'+10*n+'%';
    } else if (kind==='spawn') {
      out.extras=n;
      out.label='Spawn +'+n+' por onda';
    } else if (kind==='capture') {
      out.capture=1+.03*n;
      out.label='Capture Boost +'+3*n+'%';
    } else return null;
    return out;
  }
  function normalize(saved) {
    if (saved?.date!==day()) return null;
    const slots=[0,1].map(i=>{
      const c=saved?.cards?.[i];
      if (!c) return empty();
      return {
        name:names.get(String(c.name).toLowerCase()) || '',
        kind:['damage','defense','spawn','capture'].includes(c.kind) ? c.kind : '',
        stars:Number.isInteger(c.stars) && c.stars>=1 && c.stars<=5 ? c.stars : 0,
        chance:typeof c.chance==='string' ? c.chance : ''
      };
    });
    if (slots[0].name && slots[0].name===slots[1].name) slots[1]=empty();
    return {date:saved.date,enabled:saved.enabled!==false,cards:slots};
  }
  function snapshot(number) {
    return normalize(JSON.parse(localStorage.getItem(storageKey(number))));
  }
  function read() {
    key=storageKey();
    date=day();
    let saved;
    try { saved=snapshot(); }
    catch { warn('Não foi possível carregar a Prey desta conta.'); }
    enabled=saved?.enabled!==false;
    cards=saved?.cards ?? [empty(),empty()];
    select(0);
  }
  function edit(patch) {
    if (date!==day() || key!==storageKey()) { read(); refresh(); return; }
    const previous=signature();
    Object.assign(cards[selected],patch);
    try { localStorage.setItem(key,JSON.stringify({date,enabled,cards})); }
    catch { warn('A Prey ficou ativa só nesta sessão. Não foi possível salvar as cartelas.'); }
    paint();
    if (previous!==signature()) refresh();
  }
  function select(slot) {
    selected=slot;
    const card=cards[slot];
    el('preySpecies').value=card.name;
    el('preyChance').value=card.chance;
    el('preyBonus').value=card.kind;
    paint();
  }
  function choose(value) {
    el('preySpecies').value=value;
    const name=names.get(value.trim().toLowerCase()) || '';
    const patch={name:name===cards[1-selected].name ? '' : name};
    if (patch.name!==cards[selected].name) {
      patch.chance='';
      el('preyChance').value='';
    }
    edit(patch);
  }
  function paint() {
    const card=cards[selected];
    const input=el('preySpecies').value.trim();
    const info=el('preyInfo');
    effects.clear();
    cards.forEach((c,i)=>{
      const active=effect(c);
      if (enabled && active) effects.set(c.name,active);
      tabs[i].setAttribute('aria-pressed',String(selected===i));
      tabs[i].querySelector('b').textContent=active ? c.name+' · '+active.label : c.name || 'Vazia';
      tabs[i].title=active?.label || 'Cartela incompleta';
    });
    stars.forEach((button,i)=>{
      button.classList.toggle('gold',i<card.stars);
      button.setAttribute('aria-pressed',String(i+1===card.stars));
    });
    el('preyEnabled').checked=enabled;
    el('preyChanceField').hidden=card.kind!=='capture';
    el('preyTarget').hidden=!target || !names.has(target.name.toLowerCase()) || target.name===card.name;
    el('preyTarget').textContent=target ? 'Usar alvo atual · '+target.name : '';
    const badge=el('preyBadge');
    el('preySummary').textContent=cards.filter(c=>c.name).map(c=>{
      const bonus=effect(c);
      return c.name+' · '+(bonus?.label || 'Incompleta');
    }).join('  /  ');
    const active=get(target);
    badge.classList.toggle('active',!!active.label);
    badge.textContent=!enabled ? 'Pausada' : active.label || effects.size+' de 2 ativas';
    const bonus=effect(card);
    info.classList.remove('invalid');
    if (input && !card.name) {
      info.classList.add('invalid');
      info.textContent=names.has(input.toLowerCase()) ? 'Essa espécie já está na outra cartela.' : 'Escolha uma espécie da lista de hunts.';
    } else if (!bonus) {
      info.textContent='Escolha a espécie, o bônus e as estrelas para ativar a cartela.';
    } else {
      let note='';
      if (card.kind==='capture') {
        const chance=Number(card.chance.trim().replace(',','.'));
        if (card.chance.trim()) {
          note=chance>0 && chance<=10 ? ' · Chance com Prey '+Math.min(10,chance*bonus.capture)
            .toLocaleString('pt-BR',{maximumFractionDigits:3})+'%' : ' · Informe uma chance maior que 0 e até 10%.';
        }
        note+=' O limite é 10%. Não altera shiny nem pontos de combate.';
      }
      if (card.kind==='defense') note=' Só muda os pontos se reduzir o tempo perdido com nocautes.';
      info.textContent=(enabled ? '' : 'Pausada · ')+card.name+' · '+bonus.label+note;
    }
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>select(i));
  el('preyTarget').onclick=()=>{ if (target) choose(target.name); };
  el('preySpecies').oninput=e=>choose(e.target.value);
  el('preyBonus').onchange=e=>edit({kind:e.target.value});
  el('preyChance').oninput=e=>edit({chance:e.target.value});
  el('preyClear').onclick=()=>{ edit(empty()); select(selected); };
  el('preyEnabled').onchange=e=>{enabled=e.target.checked;edit({});};
  function sync(mon) {
    target=mon;
    if (key!==storageKey() || date!==day()) read();
    else paint();
  }
  function rollover() {
    if (date && day()!==date) { read(); refresh(); }
  }
  window.addEventListener('focus',rollover);
  document.addEventListener('visibilitychange',rollover);
  window.addEventListener('storage',e=>{if (e.key===key) {read(); refresh();}});
  function nextMinute() {
    setTimeout(()=>{rollover();nextMinute();},60000-Date.now()%60000+50);
  }
  nextMinute();
  // Consulta as cartelas de outra conta sem trocar a conta ativa nem alterar o formulário.
  function forAccount(number) {
    const stored=snapshot(number);
    const byName=new Map();
    if (stored?.enabled) {
      for (const card of stored.cards) {
        const value=effect(card);
        if (value) byName.set(card.name,value);
      }
    }
    return {get:mon=>byName.get(mon?.name) || neutral};
  }
  return {sync,get,signature,forAccount,day,snapshot,normalize,storageKey,reload:read};
}
