// Anúncios compartilhados pelas contas deste navegador. O nível salvo é o do anúncio.
function createMarketBook() {
  const key='pokeidle.bestiario.mercado.v1';
  const $=ownedField, list=$('offerList');
  let entries=[], next=1, blocked=false, displayedAccount;
  function validate(data) {
    if (!Array.isArray(data)) throw Error();
    const ids=new Set();
    return data.map(p=>{
      if (profileError(p) || typeof p.id!=='string' || !/^[a-z0-9_-]{1,128}$/i.test(p.id) ||
          ids.has(p.id) || !Number.isSafeInteger(p.optionNo) || p.optionNo<1 || typeof p.enabled!=='boolean') throw Error();
      ids.add(p.id);
      const item={id:p.id,name:p.name,optionNo:p.optionNo,enabled:p.enabled,level:p.level,power:p.power,
        quality:p.quality,ivs:{},refino:{...p.refino},ztype:p.ztype,zcategory:p.zcategory};
      for (const k of Object.keys(ivInputs)) item.ivs[k]=p.ivs[k];
      for (const k of Object.keys(optionInputs)) item[k]=!!p[k];
      return item;
    });
  }
  function load() {
    try {
      const data=JSON.parse(localStorage.getItem(key)||'{"items":[]}');
      entries=validate(data.items);
      next=Number.isSafeInteger(data.next)?data.next:1;
      for (const p of entries) next=Math.max(next,p.optionNo+1);
      blocked=false;
    } catch {blocked=true;storageWarning('Não foi possível ler as opções no mercado. Os dados foram preservados.');}
    $('marketTab').textContent='Opções no mercado'+(entries.length?' ('+entries.length+')':'');
  }
  function store(items,sequence=next) {
    if (blocked) throw Error();
    localStorage.setItem(key,JSON.stringify({items,next:sequence}));
    load();
  }
  function active(limit=purchaseLevel) {
    return entries.filter(p=>p.enabled).map(p=>limit && limit<p.level ? {...p,listedLevel:p.level,level:limit} : p);
  }
  function mergeBackup(incoming,changes) {
    if (!incoming.length) return 0;
    if (blocked) throw Error();
    const ids=new Set(entries.map(p=>p.id));
    const used=new Set(entries.map(p=>p.optionNo));
    let seq=next;
    const additions=incoming.filter(p=>!ids.has(p.id)).map(p=>{
      const optionNo=used.has(p.optionNo)?seq:p.optionNo;
      seq=Math.max(seq,optionNo+1);
      used.add(optionNo);
      return {...p,optionNo};
    });
    if (additions.length) changes.set(key,JSON.stringify({items:entries.concat(additions),next:seq}));
    return additions.length;
  }
  function grouped() {
    const groups=new Map();
    for (const p of active()) {
      if (!groups.has(p.name)) groups.set(p.name,[]);
      groups.get(p.name).push(p);
    }
    return groups;
  }
  function open() {
    if (offerDraft) fillProfile(null);
    $('rosterPanel').hidden=$('profilePanel').hidden=true;
    $('marketPanel').hidden=false;
    $('marketTab').setAttribute('aria-pressed','true');
    $('rosterTab').setAttribute('aria-pressed','false');
    profileStatus('');
    draw();
  }
  function destinationLevel(p,n) {
    const trainer=JSON.parse(localStorage.getItem(accountStorage(trainerKey,n)))?.level;
    return Number.isSafeInteger(trainer) && trainer>0 ? Math.min(p.level,trainer+5) : p.level;
  }
  function draw() {
    const destinations=new Map();
    if (displayedAccount===account) {
      for (const row of list.querySelectorAll('[data-offer]'))
        destinations.set(row.dataset.offer,Number(row.querySelector('select').value));
    }
    displayedAccount=account;
    $('offerCount').textContent=entries.filter(p=>p.enabled).length+' de '+entries.length+' em comparação';
    list.innerHTML=entries.map(p=>{
      const tags=[p.desmoralizado&&'▼ Desmoralizado',p.shiny&&'Shiny',p.aoe&&'AoE',p.ao2&&'Ao2',p.tm&&'TM',p.zmove&&'Z-Move',
        totalRefino(p)&&'Refino +'+totalRefino(p)].filter(Boolean);
      const types=speciesByName.get(p.name).types.map(t=>chip(typeNames[t],1)).join('');
      const ivs=Object.keys(ivInputs).map(k=>p.ivs[k]).join(' / ');
      const selected=destinations.get(p.id)??account;
      const options=accounts.map(n=>'<option value="'+n+'" '+(n===selected?'selected':'')+'>'+esc(accountLabel(n))+
        ' · Nv '+fmt(destinationLevel(p,n))+'</option>').join('');
      return '<div class="offer-row" data-offer="'+p.id+'">'+
        '<label><input type="checkbox" '+(p.enabled?'checked':'')+'><span>#'+p.optionNo+'</span> '+esc(p.name)+'</label>'+
        '<div class="roster-types">'+types+'</div><div class="offer-values"><b>Nv '+fmt(p.level)+' · P'+p.power+' · Q '+fmt(p.quality)+'</b>'+
        (tags.length?' · '+tags.join(' · '):'')+'<small>IVs '+ivs+'</small></div>'+
        '<div class="offer-tools"><button type="button" class="compare-button" data-offer-action="edit">Editar</button>'+
        '<button type="button" class="reset" data-offer-action="remove">Excluir</button></div>'+
        '<div class="offer-send"><select aria-label="Conta de destino da opção '+p.optionNo+'">'+options+'</select>'+
        '<button type="button" class="compare-button" data-offer-action="send">Enviar</button></div></div>';
    }).join('') || '<div class="empty">Adicione fichas do mercado para comparar ofertas da mesma espécie.</div>';
  }
  function edit(id) {
    const p=entries.find(item=>item.id===id);
    if (id && !p) return;
    $('advancedPanel').open=true;
    fillProfile(p||null,p||{});
    showRoster(false);
    profileStatus(p?'Editando a opção #'+p.optionNo+' · '+p.name:'Cole uma ficha ou preencha o anúncio manualmente.');
    ownedSheet.focus();
    $('advancedPanel').scrollIntoView({block:'nearest'});
  }
  function save(p,inline=false) {
    const fail=text=>inline?$('compareStatus').textContent=text:profileStatus(text,true);
    const error=profileError(p);
    if (error) return fail(error);
    const previous=inline?null:offerDraft;
    const updating=!!previous?.id;
    const item={...p,id:previous?.id||crypto.randomUUID(),optionNo:previous?.optionNo||next,enabled:previous?.enabled??true};
    try {
      store(updating?entries.map(x=>x.id===item.id?item:x):[...entries,item],updating?next:next+1);
    } catch {return fail('Não foi possível salvar a opção neste navegador.');}
    if (inline) {
      delete comparisonProfiles[p.name];
      comparisonTargetName='';
      if (!$('marketPanel').hidden) draw();
    } else {
      if (temporaryProfile?.name===p.name) temporaryProfile=null;
      fillProfile(null);
      open();
      profileStatus('Opção #'+item.optionNo+' · '+p.name+' salva.');
    }
    if (pveMode) pveOrder.value='current';
    render();
    if (inline) document.querySelector('[data-edit-offer="'+item.id+'"]')?.scrollIntoView({block:'nearest'});
  }
  function send(p,n) {
    if (!accounts.includes(n) || blocked) return;
    const dest=accountStorage(rosterKey,n);
    const team=readRoster(n);
    const {optionNo,enabled,...item}=p;
    item.id=crypto.randomUUID();
    item.level=destinationLevel(p,n);
    team.items.push(item);
    team.ids.add(item.id);
    const original=localStorage.getItem(dest);
    localStorage.setItem(dest,JSON.stringify({items:team.items,activeIds:[...team.ids]}));
    try {store(entries.filter(x=>x.id!==p.id));}
    catch (error) {
      if (original===null) localStorage.removeItem(dest);
      else localStorage.setItem(dest,original);
      throw error;
    }
    if (account===n) {
      roster=team.items;
      activeIds=team.ids;
      updateAccountCount();
      rosterTypes.clear();
    }
    profileStatus(p.name+' · Nv '+fmt(item.level)+' enviado para '+accountLabel(n)+' e selecionado em Meus Pokémon.');
  }
  function update(event) {
    const row=event.target.closest('[data-offer]');
    if (!row) return;
    const p=entries.find(x=>x.id===row.dataset.offer);
    if (!p) return;
    const action=event.target.dataset.offerAction;
    if (action==='edit') return edit(p.id);
    try {
      if (action==='send') send(p,Number(row.querySelector('select').value));
      else if (action==='remove') {
        if (!confirm('Excluir a opção #'+p.optionNo+' de '+p.name+' do mercado?')) return;
        store(entries.filter(x=>x.id!==p.id));
        profileStatus('Opção removida.');
      } else if (event.type==='change' && event.target.type==='checkbox') {
        store(entries.map(x=>x.id===p.id?{...x,enabled:event.target.checked}:x));
        profileStatus('');
      } else return;
    } catch {profileStatus('Não foi possível salvar a alteração. Confira o armazenamento e a conta de destino.',true);}
    draw();
    render();
  }
  list.onclick=list.onchange=update;
  $('marketTab').onclick=open;
  $('newOffer').onclick=()=>edit();
  $('saveOffer').onclick=()=>save(readOwnedFields());
  load();
  return {active,grouped,open,draw,edit,save,load,validate,mergeBackup,items:()=>entries};
}
