// Transferência manual entre navegadores, sem enviar dados para um servidor.
(() => {
  const format = 'pokeidle-equipes-v1';
  const nameKey = 'pokeidle.bestiario.nome';
  const panel = ownedField('transferPanel');
  const toggle = ownedField('transferToggle');
  const message = ownedField('transferMessage');
  const box = ownedField('transferText');
  const file = ownedField('teamsFile');
  const say = (text,error=false) => {
    message.dataset.error = String(error);
    message.textContent = text;
  };
  toggle.onclick = () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute('aria-expanded',String(!panel.hidden));
    if (!panel.hidden && (analyst.behindToolbar(panel) || panel.getBoundingClientRect().bottom>innerHeight)) {
      panel.scrollIntoView({block:'start'});
    }
  };

  function snapshot() {
    const teams = accounts.map(number=>{
      const {items,ids} = readRoster(number);
      return {
        number, items, activeIds:[...ids],
        name:localStorage.getItem(accountStorage(nameKey,number)),
        trainer:JSON.parse(localStorage.getItem(accountStorage(trainerKey,number)) || 'null'),
        bestiary:JSON.parse(localStorage.getItem(bestiaryBonus.key(number)) || 'null'),
        gyms:gymBonus.read(number),
        prey:prey.snapshot(number),
        bike:localStorage.getItem(accountStorage(bikeKey,number))
      };
    });
    return {format,account,teams,offers:marketBook.items()};
  }
  function exportData() {
    try {
      const data = snapshot();
      const count = data.teams.reduce((n,t)=>n+t.items.length,data.offers.length);
      if (!count && !data.teams.some(t=>t.gyms || t.bestiary || t.prey || t.bike || t.trainer)) return say('Nenhuma conta salva aqui. Abra a calculadora no navegador em que fez os cadastros.',true);
      return {json:JSON.stringify(data),count};
    } catch {
      say('Não foi possível ler as quatro contas. Confira o armazenamento do navegador.',true);
    }
  }
  ownedField('copyTeams').onclick = async () => {
    const data = exportData();
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.json);
      say('Cópia pronta com '+data.count+' Pokémon. No outro navegador, abra Transferir contas, cole e clique em Importar contas.');
    } catch {
      box.value = data.json;
      box.focus();
      box.select();
      say('Os dados estão selecionados. Pressione Ctrl + C para copiar e cole no outro navegador.');
    }
  };
  ownedField('exportTeams').onclick = () => {
    const data = exportData();
    if (!data) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data.json],{type:'application/json'}));
    a.download = 'pokeidle-contas-'+new Date().toISOString().slice(0,10)+'.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    say('Arquivo preparado com '+data.count+' Pokémon. No outro navegador, escolha o arquivo e clique em Importar contas.');
  };
  ownedField('loadTeams').onclick = () => file.click();
  file.onchange = async () => {
    const chosen=file.files[0];
    if (!chosen) return;
    file.value='';
    box.value='';
    try {
      box.value=await chosen.text();
      say('Arquivo carregado. Clique em Importar contas para concluir.');
    } catch { say('Não consegui ler o arquivo escolhido.',true); }
  };
  box.oninput=()=>say('');

  function validate(data) {
    if (data?.format!==format || !accounts.includes(data.account) ||
        !Array.isArray(data.teams) || data.teams.length!==accounts.length) throw Error();
    return data.teams.map((team,index)=>{
      if (team?.number!==accounts[index] || !Array.isArray(team.items) || !Array.isArray(team.activeIds)
          || (team.name!=null && (typeof team.name!=='string'||team.name.length>24))
          || (team.bike!=null && ![...bikeInput.options].some(o=>o.value===team.bike))) throw Error();
      const ids=new Set();
      const items=team.items.map(p=>{
        if (profileError(p) || typeof p.id!=='string' || !/^[a-z0-9_-]{1,128}$/i.test(p.id) || ids.has(p.id)) throw Error();
        ids.add(p.id);
        const item={id:p.id,name:p.name,level:p.level,quality:p.quality,power:p.power,ivs:{}};
        if (p.refino) item.refino={...p.refino};
        for (const key of Object.keys(ivInputs)) item.ivs[key]=p.ivs[key];
        for (const key of Object.keys(optionInputs)) {
          if (p[key]!=null && typeof p[key]!=='boolean') throw Error();
          item[key]=!!p[key];
        }
        const types=speciesByName.get(item.name).types;
        item.ztype=types.includes(p.ztype) ? p.ztype : types[0];
        item.zcategory=p.zcategory==='F' ? 'F' : 'E';
        return item;
      });
      if (team.activeIds.some(id=>!ids.has(id))) throw Error();
      let trainer=null;
      if (team.trainer!=null) {
        const {level,starter,shield}=team.trainer;
        if (!Number.isSafeInteger(level)||level<0||(starter!==undefined && typeof starter!=='string')||typeof shield!=='boolean') throw Error();
        trainer={level,starter:starter===undefined ? undefined : ids.has(starter)?starter:'',shield};
        if (team.trainer.xpPercent!==undefined) {
          const percent=team.trainer.xpPercent;
          if (!Number.isFinite(percent) || percent<0) throw Error();
          trainer.xpPercent=percent;
        }
      }
      if(team.gyms!=null) gymBonus.validate(team.gyms);
      if(team.bestiary!=null) bestiaryBonus.validate(team.bestiary);
      return {...team,items,trainer,prey:prey.normalize(team.prey)};
    });
  }

  function merge(teams,sourceAccount,offers) {
    const changes=new Map();
    const addedOffers=marketBook.mergeBackup(offers,changes);
    let added=0, skipped=0, hadData=false;
    for (const team of teams) {
      const n=team.number;
      if (team.prey && !prey.snapshot(n)) changes.set(prey.storageKey(n),JSON.stringify(team.prey));
      const local=readRoster(n);
      if (local.items.length) hadData=true;
      const known=new Set(local.items.map(p=>p.id));
      const incoming=team.items.filter(p=>!known.has(p.id));
      skipped+=team.items.length-incoming.length;
      if (incoming.length) {
        const active=new Set(team.activeIds);
        for (const p of incoming) if (active.has(p.id)) local.ids.add(p.id);
        changes.set(accountStorage(rosterKey,n),JSON.stringify({
          items:local.items.concat(incoming),activeIds:[...local.ids]
        }));
        added+=incoming.length;
      }
      for (const [key,value] of [[nameKey,team.name],[bikeKey,team.bike],[trainerKey,team.trainer && JSON.stringify(team.trainer)],
          [gymBonus.storageKey,team.gyms && JSON.stringify(team.gyms)],
          [bestiaryBonus.storageKey,team.bestiary && JSON.stringify(team.bestiary)]]) {
        const dest=accountStorage(key,n);
        if (value && localStorage.getItem(dest)===null) changes.set(dest,value);
      }
    }
    const nextAccount=hadData ? account : teams[sourceAccount-1].items.length ? sourceAccount :
      teams.find(t=>t.items.length)?.number || account;
    changes.set(accountKey,String(nextAccount));
    const undo=[];
    try {
      for (const [key,value] of changes) {
        const before=localStorage.getItem(key);
        if (before===value) continue;
        localStorage.setItem(key,value);
        undo.push([key,before]);
      }
    } catch (error) {
      for (const [key,old] of undo.reverse()) {
        if (old===null) localStorage.removeItem(key);
        else localStorage.setItem(key,old);
      }
      throw error;
    }
    return {nextAccount,added,skipped,addedOffers};
  }
  ownedField('importTeams').onclick = () => {
    let data,teams,offers;
    try {
      data=JSON.parse(box.value.trim());
      teams=validate(data);
      offers=marketBook.validate(data.offers??[]);
    } catch {
      return say('Cópia inválida ou incompleta. Nenhuma conta foi alterada.',true);
    }
    let result;
    try { result=merge(teams,data.account,offers); }
    catch { return say('Não foi possível importar. Verifique o espaço e o acesso ao armazenamento local.',true); }
    for (const n of accounts) accountPicker.options[n-1].text =
      localStorage.getItem(accountStorage(nameKey,n)) || 'Conta '+n;
    marketBook.load();
    prey.reload();
    if (result.nextAccount!==account) changeAccount(result.nextAccount);
    else {
      const saved=readRoster(account);
      roster=saved.items;
      activeIds=saved.ids;
      restoreBike();
    }
    if (roster.length || result.addedOffers) ownedField('advancedPanel').open=true;
    if (roster.length) {
      rosterTypes.clear();
      showRoster(true);
    }
    if (result.addedOffers && !roster.length) marketBook.open();
    updateAccountCount();
    overviewCache.clear();
    render();
    box.value='';
    say('Importação concluída · Novos '+result.added+' · Já cadastrados '+result.skipped+' · '+
      teams.map(t=>'Conta '+t.number+' · '+readRoster(t.number).items.length).join('  /  ')+
      (offers.length?' · Novas opções no mercado '+result.addedOffers:''));
  };
})();
