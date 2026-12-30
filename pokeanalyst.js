// Interface local. Os nomes e caminhos dos ícones são constantes, sem dados das contas.
const analyst = (() => {
  const paths = {
    scan:'M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3M15 11a4 4 0 1 1-8 0 4 4 0 1 1 8 0m-1 3 3 3',
    layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    swords:'M3 3l4 1 12 13-2 2L4 7zM14 20l6-6m-2 4 3 3M3 21l3-3m-2-4 6 6m-3-1 4-4m-6 2 4-4m4-4 5-5 3-1-1 4-5 4',
    chart:'M4 20v-7h3v7zm7 0V4h3v16zm7 0V9h3v11z',
    trophy:'M6 3h12v5a6 6 0 1 1-12 0zM6 5H2v2a5 5 0 0 0 5 5m11-7h4v2a5 5 0 0 1-5 5m-5 2v5m-4 2h8',
    ball:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0zM2 12h7m6 0h7m-7 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    shop:'M4 11v10h16V11M2 9l2-6h16l2 6a3 3 0 0 1-5 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-2zM9 21v-6h6v6',
    target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0zM12 1v5m0 12v5M1 12h5m12 0h5m-8 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
    sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0zM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 6 0 0 1 16 0',
    transfer:'M3 8h18l-5-5m5 13H3l5 5',
    pencil:'M3 21l1-5L17 3a2 2 0 0 1 3 3L7 20zM14 6l4 4',
    panel:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 3v18',
    menu:'M3 5h18M3 12h18M3 19h18',
    close:'M5 5l14 14M5 19 19 5',
    help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3h.01',
    cap:'M3 15V9c0-8 15-8 15 0v3l4 4-9 3-5-4H3zm0-3h15m-7 0q0-7-3-8',
    zap:'M14 2 4 14h7l-1 8 10-12h-7z',
    bike:'M9 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0m14 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0m-4 0L15 4h-3M5 16l4-8h7l-5 8-3-10H6',
    sliders:'M3 6h3m4 0h11M3 12h10m4 0h4M3 18h5m4 0h9M10 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m7 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m-5 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
    Normal:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-4 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    Fogo:'M12 2c1 6-5 6-4 11-2-1-3-3-3-4-5 11 5 13 7 13 9 0 11-11 4-16 1 3 0 5-1 5 1-3 0-7-3-9',
    Água:'M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13M9 15q0 2 2 3',
    Elétrico:'M14 2 4 14h7l-1 8 10-12h-7z',
    Planta:'M5 19C0 6 14 6 20 3c2 12-3 20-15 16m-2 3L15 10',
    Gelo:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l3-2-1-4m12 14-1-4 3-2M4 13l3 2-1 4M18 5l-1 4 3 2',
    Lutador:'M5 12V6a2 2 0 0 1 4 0m0 4V4a2 2 0 0 1 4 0v6m0-4a2 2 0 0 1 4 0v5m0-3a2 2 0 0 1 4 0v6l-4 7H8l-5-7q-2-4 3-4h5v3H7',
    Veneno:'M4 15C-1 2 25-2 21 15L17 17v4H7v-4zM8 11v2m8-2v2m-4 6v2',
    Terrestre:'M2 19 9 5l6 14zm11-12 3-3 6 15h-3',
    Voador:'M2 19C2 5 14 7 22 4l-3 6-9 2m7 1-2 3-7 1m4 2-4 2H3',
    Psíquico:'M17 20C6 25-2 10 8 4c9-5 18 7 10 12-5 4-12-1-9-6 2-4 8-1 5 2',
    Inseto:'M7 9q5-6 10 0v7a5 5 0 0 1-10 0zm2-3L6 3m9 3 3-3M4 8l3 4H3m14 0h4m-4 0 3-4M7 16l-4 3m14-3 4 3M12 10v11',
    Pedra:'M3 10 9 4h8l5 8-6 8H7l-5-4zM9 4l3 7 10 1M12 11l-5 9',
    Fantasma:'M4 20V10a8 8 0 0 1 16 0v10l-4-3-4 3-4-3zM9 10v2m6-2v2',
    Dragão:'M4 19 8 9l-3-6 8 4 6-3-2 6 5 5-7 1-2-3-3 7H4m9-10h1',
    Sombrio:'M18 4a9 9 0 1 0 2 14c-10 1-12-12-2-14',
    Aço:'M7 3h10l5 9-5 9H7l-5-9zM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    Fada:'M12 2q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10zM4 2v5M2 4h5'
  };
  const icon=key=>'<svg class="pa-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';
  const $=id=>document.getElementById(id);
  const toolbar=document.querySelector('.toolbar');
  // A tipagem pode ganhar uma segunda linha na virada do dia.
  new ResizeObserver(()=>{
    document.documentElement.style.setProperty('--toolbar-height',toolbar.offsetHeight+'px');
  }).observe(toolbar);
  const behindToolbar=element=>element.getBoundingClientRect().top<toolbar.getBoundingClientRect().bottom;
  for(const item of document.querySelectorAll('[data-icon]')) item.insertAdjacentHTML('afterbegin',icon(item.dataset.icon));
  $('dexSearch').insertAdjacentHTML('beforebegin',icon('search'));
  const mobile=matchMedia('(max-width:900px)');
  const narrow=matchMedia('(max-width:1180px)');
  const rail=$('railToggle'), side=$('sidebar'), opener=$('openMenu');
  const key='pokeanalyst.menu';
  let saved;
  try{saved=localStorage.getItem(key)}catch{}
  function resize(){
    const compact=!mobile.matches && (saved?saved==='compact':narrow.matches);
    document.body.classList.toggle('compact',compact);
    rail.setAttribute('aria-expanded',String(!compact));
    rail.title=compact?'Expandir menu':'Recolher menu';
    rail.setAttribute('aria-label',rail.title);
    for(const btn of side.querySelectorAll('button span')) {
      btn.parentElement.title=btn.textContent;
      btn.parentElement.setAttribute('aria-label',btn.textContent);
    }
  }
  function drawer(open){
    document.body.classList.toggle('show-menu',open);
    $('scrim').hidden=!open;
    opener.setAttribute('aria-expanded',String(open));
    document.querySelector('main').inert=open;
    document.querySelector('.mobile-brand').inert=open;
    if(open) $('closeMenu').focus();
    else if(mobile.matches && side.contains(document.activeElement)) opener.focus({preventScroll:true});
  }
  opener.onclick=()=>drawer(true);
  $('scrim').onclick=$('closeMenu').onclick=()=>drawer(false);
  document.addEventListener('keydown',e=>{if(!e.defaultPrevented && e.key==='Escape' && !$('scrim').hidden) drawer(false)});
  mobile.onchange=()=>{drawer(false);resize()};
  narrow.onchange=resize;
  rail.onclick=()=>{
    saved=document.body.classList.contains('compact')?'expanded':'compact';
    try{localStorage.setItem(key,saved)}catch{}
    resize();
  };
  resize();
  const guide=$('guide'), topics=$('guideTopics'), search=$('guideSearch');
  const simplify=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/[^a-z0-9]+/g,' ').trim();
  const entries=Array.from(topics.querySelectorAll('details'),item=>({
    item, title:simplify(item.querySelector('summary').textContent),
    text:simplify(item.textContent+' '+(item.dataset.keywords || ''))
  }));
  let firstTopic;
  function filterGuide(){
    const words=simplify(search.value).split(' ').filter(Boolean);
    const containsWords=text=>words.every(word=>(' '+text).includes(' '+word));
    const matches=[], others=[];
    for(const {item,title,text} of entries){
      item.hidden=!containsWords(text);
      item.open=words.length ? !item.hidden : item===firstTopic;
      if(item.hidden) continue;
      const priority=words.length ? containsWords(title) : item===firstTopic;
      (priority ? matches : others).push(item);
    }
    topics.prepend(...matches,...others);
    $('guideEmpty').hidden=matches.length+others.length>0;
    topics.scrollTop=0;
  }
  function openGuide(topic){
    if(topic==='active') topic=side.querySelector('.app-tabs [aria-pressed=true]').id;
    firstTopic=$('guide-'+topic) || $('guide-start');
    search.value='';
    filterGuide();
    guide.showModal();
    topics.scrollTop=0;
  }
  search.oninput=filterGuide;
  $('guideClear').onclick=()=>{
    search.value='';
    filterGuide();
    search.focus();
  };
  document.querySelector('main').addEventListener('click',e=>{
    const button=e.target.closest('[data-guide]');
    if(button) openGuide(button.dataset.guide);
  });
  side.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn || btn.id==='closeMenu') return;
    if(!$('scrim').hidden) drawer(false);
    if(btn.id==='help') return openGuide('start');
    const section=btn.dataset.open;
    if(section){
      const advanced=section.endsWith('Tab');
      const panel=$(advanced?'advancedPanel':section);
      panel.open=true;
      if(advanced) $(section).click();
      panel.querySelector('summary').focus({preventScroll:true});
      panel.scrollIntoView({block:'start'});
    } else if(btn.closest('.app-tabs')) {
      window.scrollTo(0,0);
    }
  });
  function welcome(withMon=false){
    const examples=[['Charizard','Fogo'],['Venusaur','Planta'],['Blastoise','Água']];
    return '<div class="welcome"><div class="scanner"><img src="assets/pokeanalyst.svg" width="88" height="88" alt=""></div>'+
      '<h3>Escolha um Pokémon</h3><p>'+(withMon?'Busque o atacante para encontrar as hunts com melhor rendimento.':'Busque pelo nome ou selecione um tipo para descobrir os melhores atacantes.')+'</p>'+
      '<div class="quick-title">Experimente com</div><div class="examples">'+examples.map(([name,type])=>
        '<button type="button" data-example="'+name+'" style="--type:'+colors[type]+'">'+icon(type)+name+'</button>').join('')+'</div></div>';
  }
  $('results').addEventListener('click',e=>{
    const example=e.target.closest('[data-example]');
    if(!example) return;
    $('dexSearch').value=example.dataset.example;
    $('dexSearch').dispatchEvent(new Event('input',{bubbles:true}));
    if(mobile.matches) $('result-title').scrollIntoView({block:'start'});
  });
  return {icon,welcome,behindToolbar};
})();
