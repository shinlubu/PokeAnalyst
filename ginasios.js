// Bônus de hunt da conta. Os tipos pertencem ao atacante, não ao golpe.
function createGymBonus() {
  const storageKey='pokeidle.bestiario.ginasios.v1';
  const percentages=[0,25,10,5];
  const grid=ownedField('gymRanks'), status=ownedField('gymStatus');
  let places={}, signature='';
  function validate(data) {
    if (!data || typeof data!=='object' || Array.isArray(data) ||
        Object.entries(data).some(([code,n])=>!Object.hasOwn(typeNames,code) ||
          !Number.isInteger(n) || n<1 || n>3)) throw Error('Pódio inválido');
    return data;
  }
  function read(number) {
    const raw=localStorage.getItem(accountStorage(storageKey,number));
    return raw===null ? null : validate(JSON.parse(raw));
  }
  const fields=Object.entries(typeNames).map(([code,name])=>{
    const label=document.createElement('label');
    label.style.setProperty('--type',colors[name]);
    label.textContent=name;
    const select=document.createElement('select');
    select.dataset.gym=code;
    select.setAttribute('aria-label','Ginásio de '+name);
    select.add(new Option('Sem pódio','0'));
    for(let n=1;n<=3;n++) select.add(new Option(n+'º · +'+percentages[n]+'%',String(n)));
    label.append(select);
    grid.append(label);
    return select;
  });
  function display(next) {
    places=next;
    signature=Object.keys(places).length ? JSON.stringify(places) : '';
    for(const field of fields) {
      field.value=String(places[field.dataset.gym] || 0);
      field.classList.toggle('ranked',field.value!=='0');
    }
    const names=Object.keys(places);
    status.textContent=names.length===0?'Sem pódio':names.length===1?
      typeNames[names[0]]+' +'+percentages[places[names[0]]]+'%':names.length+' pódios';
    status.classList.toggle('ranked',!!names.length);
    ownedField('clearGyms').disabled=!names.length;
  }
  function restore() {
    try { display(read(account) || {}); }
    catch {
      display({});
      storageWarning('Não foi possível carregar os pódios desta conta.');
    }
  }
  function save(next) {
    try { localStorage.setItem(accountStorage(storageKey),JSON.stringify(next)); }
    catch {
      display(places);
      storageWarning('Não foi possível salvar os pódios desta conta.');
      return;
    }
    display(next);
    render();
  }
  grid.onchange=()=>save(Object.fromEntries(fields.filter(f=>f.value!=='0').map(f=>[f.dataset.gym,Number(f.value)])));
  ownedField('clearGyms').onclick=()=>save({});
  function percent(mon) {
    let best=0;
    for (const code of mon.types) best=Math.max(best,percentages[places[code] || 0]);
    return best;
  }
  function factor(mon,profile) {
    return (1+percent(mon)/100)*(profile?.desmoralizado ? .9 : 1);
  }
  function label(mon,profile) {
    const pct=percent(mon);
    return [pct && 'Ginásio +'+pct+'%',profile?.desmoralizado && '▼ Desmoralizado −10%'].filter(Boolean).join(' · ');
  }
  function note(mon,profile) {
    const text=label(mon,profile);
    return text ? '<small class="damage-note">'+text+'</small>' : '';
  }
  return {storageKey,read,validate,restore,percent,factor,label,note,get signature(){return signature;}};
}
