// Tempos de mapa do /hunt. Rotação e simulação de bandos do PokeAnalyst, em segundos.
function createHuntModel(data) {
  const observedWaves = {Snover:9, Wingull:9, Numel:12, Torchic:12, Mudkip:12};
  const sources = {coletivo:'mediana dos jogadores',mapa:'tabela do mapa',tipo:'mediana do tipo',mediana:'mediana geral'};
  const cache = new WeakMap();
  // Cada bloco é uma permutação dos 32 IVs. Passos ímpares percorrem
  // todos os valores e o início muda para não sincronizar HP e recargas.
  const order=new Uint8Array(1024);
  for (let i=0;i<32;i++) for (let j=0;j<32;j++)
    order[32*i+j]=(j*(2*i+1)+i*7)%32;
  const samplesByHP=new Map();
  function wild(target) {
    if (cache.has(target)) return cache.get(target);
    const level = target.huntLevel / 100;
    const values = Float64Array.from({length:32}, (_,i) =>
      5 * Math.max(24, Math.round((target.hp + 2*(i+1)) * level * 12)));
    const key=target.hp+'|'+level;
    let samples=samplesByHP.get(key);
    if (!samples) {
      samples=new Float64Array(order.length);
      for (let i=0;i<order.length;i++) samples[i]=values[order[i]];
      samplesByHP.set(key,samples);
    }
    const stats = {
      samples, hp:samples.reduce((sum,x)=>sum+x,0)/samples.length, minHP:values[0], maxHP:values[31],
      defense:{F:Math.max(1,(target.def+32)*level),E:Math.max(1,(target.spdef+32)*level)},
      attack:{F:((target.atk||0)+32)*level,E:((target.spatk||0)+32)*level},
      map:data.targets[target.name] || data.fallback
    };
    cache.set(target,stats);
    return stats;
  }

  function mapTime(map, speed, area=false) {
    const base = area ? map.area : map.foot;
    const fixed = area ? map.fixedArea : map.fixed;
    return base * (fixed + (1-fixed)/speed);
  }
  const extraStep=.5;
  // A bike já foi aplicada ao percurso da onda. Os extras aparecem nos
  // bandos existentes e acrescentam só um pequeno trecho por selvagem.
  function spawnTime(base,wave,extras) {
    if (!extras) return base;
    return (wave*base+extras*Math.min(extraStep,base))/(wave+extras);
  }
  function describe(target, speed, extras=0) {
    const map = wild(target).map;
    const wave=observedWaves[target.name] || map.wave;
    return {source:sources[map.source], seconds:spawnTime(mapTime(map,speed),wave,extras),
      wave, observed:!!observedWaves[target.name]};
  }

  // Um selvagem por vez. Os golpes já vêm em ordem de dano, com Investida no fim.
  function rotation(actions, gap, samples, pause) {
    const length=actions.length;
    const next = new Float64Array(length);
    let clock=0, combat=0, excess=0, dealt=0;
    for (let k=0;k<samples.length;k++) {
      const hp=samples[k];
      const arrival = clock;
      let damage=0, attempts=0;
      for (;;) {
        if (++attempts > 4000) return null;
        let index=0, soonest=Infinity;
        while (index < length && next[index] > clock) {
          if (next[index] < soonest) soonest=next[index];
          index++;
        }
        if (index === length) {
          clock=soonest;
          continue;
        }
        const action = actions[index];
        damage += action.damage;
        next[index] = clock + action.cooldown;
        if (damage >= hp) break;
        clock += gap;
      }
      combat += clock-arrival;
      excess += damage-hp;
      dealt += damage;
      clock += pause;
    }
    return {fight:combat/samples.length, waste:excess/dealt};
  }
  // O bando se aproxima durante a luta. As recargas avançam também durante a pausa.
  function delay(base, fight) {
    return base - Math.max(0,.83*base-1.41) * (1-Math.exp(-fight/2.8));
  }
  function settle(actions,gap,samples,base) {
    const atBase = rotation(actions,gap,samples,base);
    const floor = delay(base,Infinity);
    if (!atBase || atBase.fight<=.02 || base-floor<=.02) return atBase;
    const atFloor = rotation(actions,gap,samples,floor);
    if (!atFloor) return atBase;
    // Interpolação entre as duas simulações evita oscilações quando uma recarga termina no limite.
    let low=0, high=1;
    const mix=(a,b,t)=>a+(b-a)*t;
    for (let i=0;i<30;i++) {
      const t=(low+high)/2;
      const fight=mix(atFloor.fight,atBase.fight,t);
      if (delay(base,fight) < mix(floor,base,t)) high=t;
      else low=t;
    }
    const t=(low+high)/2;
    return {fight:mix(atFloor.fight,atBase.fight,t), waste:mix(atFloor.waste,atBase.waste,t)};
  }

  // Aproximação espacial. Não temos as coordenadas nem as rotas de cada mapa.
  // Bandos de 3 a 5, com os extras de Spawn distribuídos em rodízio.
  function packCount(wave) {
    return wave===10 ? 2 : wave===16 ? 4 : Math.min(3,wave);
  }
  const dx=[1,1,0,-1,-1,-1,0,1], dy=[0,1,1,1,0,-1,-1,-1];
  function bandRotation(actions,gap,samples,map,wave,speed,area,extras,returnTime) {
    const wide=area==='aoe', paired=area==='ao2', groups=packCount(wave), total=wave+extras;
    const base=mapTime(map,speed,wide), size=Math.ceil(total/groups);
    const mobile=base-(wide ? map.area*map.fixedArea : map.foot*map.fixed);
    const hp=new Float64Array(size), arrival=new Float64Array(size);
    const directions=new Uint8Array(8);
    const ready=new Float64Array(actions.length);
    const special=actions.findIndex(a=>a.extra);
    const splash=mapTime(map,speed)-mapTime(map,speed,true);
    // Determinístico, com ordens de HP independentes da posição no bando.
    let seed=12345;
    function random() {
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296;
    }
    let clock=0, combat=0, idle=0, dealt=0, excess=0, attacks=0, hits=0;
    let uses=0, extraHits=0, extraKills=0, kills=0, packs=0;
    // Aquecer uma onda para não dar um uso grátis de todas as habilidades.
    // Medir a mesma sequência de 1.024 HP nas duas rotações. A onda de
    // aquecimento não entra na amostra.
    let warm=true, origin=0;
    while (kills<samples.length) {
      // Os bandos não ficam equidistantes. Redistribuir até um trecho de
      // caminhada entre bandos, sem alterar o percurso total de cada onda.
      const phase=packs/groups;
      for (let group=0;group<groups && kills<samples.length;group++) {
        const normal=Math.floor(wave/groups)+(group<wave%groups?1:0);
        const full=normal+Math.floor(extras/groups)+(group<extras%groups?1:0);
        const count=Math.min(full,samples.length-kills);
        const regular=normal*count/full;
        const leg=groups===1 ? 0 : mobile*Math.cos(phase*2.4+group*2*Math.PI/groups)*count/full;
        for (let j=0;j<8;j++) directions[j]=j;
        for (let j=0;j<count;j++) {
          const pick=j+Math.floor(random()*(8-j));
          const dir=directions[pick];
          directions[pick]=directions[j];
          // Ao2: modelar o bando chegando em arco a partir da primeira
          // direção sorteada. Os vizinhos ainda precisam estar vivos e
          // alcançar o 3×3 na hora do golpe. A ordem dos HPs não muda.
          directions[j]=paired && j>0 ? (directions[0]+j)%8 : dir;
          hp[j]=samples[kills+j];
          // Primeiro em contato. Os demais se aproximam em raios diferentes.
          arrival[j]=j===0 ? 0 : Math.floor(random()*8)*extraStep;
        }
        let remaining=count, focus=0, fighting=0, saved=0, attempts=0;
        let lastKill=clock;
        const start=clock;
        while (remaining) {
          if (++attempts>4000*count) return null;
          let i=0, next=Infinity;
          while (i<actions.length && ready[i]>clock) {
            next=Math.min(next,ready[i++]);
          }
          if (i===actions.length) {
            fighting+=next-clock;
            clock=next;
            continue;
          }
          // Geometria de Chebyshev. O primeiro alvo vivo passa a ser o centro
          // do 3×3. O 11×11 sempre fica centrado no atacante.
          const dir=directions[focus];
          let wideMask=0, nearMask=0;
          for (let j=0;j<count;j++) {
            if (hp[j]<=0) continue;
            const radius=j===focus ? 1 : 1+Math.max(0,Math.ceil((arrival[j]-(clock-start))/extraStep));
            const d=directions[j];
            if (radius<=5) wideMask|=1<<j;
            if (Math.abs(radius*dx[d]-dx[dir])<=1 && Math.abs(radius*dy[d]-dy[dir])<=1)
              nearMask|=1<<j;
          }
          const primary=1<<focus, adjacent=nearMask & ~primary;
          const normalMask=wide ? wideMask : paired ? primary|(adjacent & -adjacent) : primary;
          // O golpe de maior dano bruto nem sempre é o de maior dano útil.
          // Desconte o excesso de cada alvo ao comparar 3×3 e 11×11.
          if (i===special && wide && (wideMask & ~nearMask)) {
            let alt=i+1;
            while (alt<actions.length && ready[alt]>clock) alt++;
            if (alt<actions.length) {
              let common=0, burst=0;
              for (let j=0;j<count;j++) {
                if (wideMask & (1<<j)) common+=Math.min(hp[j],actions[alt].damage);
                if (nearMask & (1<<j)) burst+=Math.min(hp[j],actions[i].damage);
              }
              if (common>burst) i=alt;
            }
          }
          const move=actions[i], mask=move.extra ? nearMask : normalMask;
          let victims=0, struck=0;
          for (let j=0;j<count;j++) {
            if (!(mask & (1<<j))) continue;
            struck++;
            hp[j]-=move.damage;
            dealt+=move.damage;
            if (hp[j]<=0) {
              excess-=hp[j];
              victims++;
            }
          }
          attacks++;
          hits+=struck;
          if (move.extra) {
            uses++;
            extraHits+=struck;
            extraKills+=victims;
          }
          ready[i]=clock+move.cooldown;
          remaining-=victims;
          if (victims) {
            // A tabela 11×11 já mede o deslocamento para abates simultâneos.
            // Sem o disco, descontar a aproximação só dos abates colaterais.
            if (!wide) saved+=Math.max(0,splash)*Math.max(0,victims-1);
            while (focus<count && hp[focus]<=0) focus++;
          } else {
            fighting+=gap;
          }
          if (remaining) {
            // Sem o disco, o trajeto até o próximo alvo já avança as recargas.
            const between=victims && !wide ? delay(base,clock-lastKill)*regular/count : 0;
            clock+=Math.max(gap,between);
            if (victims) lastKill=clock;
          }
        }
        // Os tempos empíricos por abate já incluem a primeira ação de cada
        // encontro. O intervalo entre abates sai desse orçamento uma vez.
        const walk=delay(base,fighting/count);
        const travel=regular*walk+leg+(count-regular)*Math.min(extraStep,walk)-saved;
        const pause=Math.max(travel,clock-start-fighting);
        clock=start+fighting+pause+count*returnTime;
        combat+=fighting;
        idle+=pause;
        kills+=count;
        packs++;
      }
      if (warm) {
        warm=false;
        origin=clock;
        combat=idle=dealt=excess=attacks=hits=0;
        uses=extraHits=extraKills=kills=packs=0;
      }
    }
    const elapsed=clock-origin, seconds=elapsed/kills;
    const skill=special<0 ? null : actions[special];
    // Remover a fração de recarga ainda pendente na borda da janela.
    const perHour=skill ? 3600/Math.max(elapsed,uses*skill.cooldown) : 0;
    return {seconds,pace:1/seconds,fight:combat/kills,idle:idle/kills,returnTime,
      waste:excess/dealt,targetsPerHit:hits/attacks,packSize:total/groups,
      extra:skill && {name:skill.extra,cooldown:skill.cooldown,
        uses:uses*perHour,hits:extraHits*perHour,kills:extraKills*perHour}};
  }

  // Para lutas individuais, reutilizamos uma rotação longa quando o adversário
  // ainda está vivo após 96 golpes. O custo não cresce com o nível de uma hunt distante.
  function longReference(actions,gap,stats) {
    const ready=new Float64Array(actions.length);
    let now=0, sum=0, squares=0;
    for (let i=0;i<256;i++) {
      let index=0, next=Infinity;
      while (index<ready.length && ready[index]>now) {
        if (ready[index]<next) next=ready[index];
        index++;
      }
      if (index===ready.length) {
        now=next;
        i--;
        continue;
      }
      const a=actions[index];
      sum+=a.damage;
      if (i<=95 && sum>=stats.minHP) return null;
      squares+=a.damage*a.damage;
      ready[index]=now+a.cooldown;
      now+=gap;
    }
    const excess=squares/(2*sum);
    const fight=(stats.hp+excess)*now/sum-gap;
    return {fight,waste:excess/(stats.hp+excess)};
  }
  // Limite otimista só para médias de alvo único, sem área. Em T segundos,
  // cada golpe pode sair no máximo 1 + T/recarga vezes. Mesmo ignorando
  // o dano perdido, é preciso cobrir o HP de toda a amostra. O tempo inclui
  // as pausas, inclusive quando interpolamos entre as duas rotações.
  function upperPace(target,actions,gap,speed,area,extras,returnTime,reference) {
    if (!actions.length) return 0;
    if (!reference || area || actions.some(a=>a.extra)) return Infinity;
    const {hp,map,samples}=wild(target);
    const base=spawnTime(mapTime(map,speed),observedWaves[target.name] || map.wave,extras);
    const floor=delay(base,Infinity);
    let burst=0,dps=0;
    for (const move of actions) {
      burst+=move.damage;
      dps+=move.damage/move.cooldown;
    }
    // settle pode encerrar a interpolação até 0,02 s antes da convergência.
    const full=Math.max(floor,(hp-burst/samples.length)/dps-.021);
    // A referência longa mede ao menos 256 intervalos de ataque.
    const long=floor+Math.max(0,hp/(dps+burst/(256*gap))-gap);
    return 1/(Math.min(full,long)+returnTime);
  }
  function simulate(target,actions,gap,speed,area,extras,returnTime,reference=false) {
    const {map,samples,maxHP} = wild(target);
    if (!actions.length) return null;
    const extra=actions.find(a=>a.extra);
    const grouped=area==='aoe' || area==='ao2' || !!extra;
    const long=!grouped && longReference(actions,gap,wild(target));
    if ((!reference || !long) && maxHP > 4000 * Math.max(...actions.map(x=>x.damage))) return null;
    const wave=observedWaves[target.name] || map.wave;
    const regular=extra ? actions.filter(a=>!a.extra) : actions;
    let withoutExtra=0;
    function single(factor) {
      // Encontros mais próximos deixam menos tempo para recarregar os golpes.
      // Em bandRotation os extras já fazem parte dos bandos e do relógio.
      const base=spawnTime(mapTime(map,factor),wave,extras);
      const rotationResult=long || settle(regular,gap,samples,base);
      if (!rotationResult) return null;
      const {fight,waste}=rotationResult;
      const idle=delay(base,fight);
      const seconds=fight+idle+returnTime;
      return {seconds,pace:1/seconds,fight,idle,waste,returnTime,solo:fight,approx:!!long};
    }
    function ride(factor) {
      if (!grouped) return single(factor);
      const run=moves=>bandRotation(moves,gap,samples,map,wave,factor,area,extras,returnTime);
      const result=run(actions);
      if (!result || !extra || !regular.length) return result;

      // Mesmo mapa, vida e posições nos dois percursos. Isole a economia do
      // 3×3 sem atribuir ao golpe diferenças entre os dois modelos de HP.
      const control=run(regular);
      if (!control) return result;
      const baseline=area ? control : single(factor);
      if (!baseline) return result;
      withoutExtra=Math.max(withoutExtra,baseline.pace);
      // Se a rotação sem o extra já resolve o encontro tão rápido quanto
      // a alternativa, o ganho líquido estimado é zero.
      const delta=control.seconds-result.seconds;
      const seconds=Math.max(returnTime+Math.min(baseline.idle,result.idle),
        baseline.seconds-Math.max(0,delta));
      const idle=Math.min(seconds-returnTime,baseline.idle+result.idle-control.idle);
      const skill=result.extra;
      const scale=Math.min(result.seconds/seconds,skill.uses ? 3600/(skill.uses*skill.cooldown) : 1);
      return {...result,seconds,idle,fight:Math.max(0,seconds-returnTime-idle),pace:1/seconds,
        extra:{...skill,uses:skill.uses*scale,hits:skill.hits*scale,kills:skill.kills*scale}};
    }
    // Chegar antes permite esperar o mesmo golpe. Compare todas as velocidades
    // anteriores para que uma mudança de fase na rotação não penalize a bike.
    let result=ride(speed);
    if (speed>1 && (grouped || (!long && (!result || result.solo>0)))) {
      for (const slower of [1,2,2.2,2.6,3]) {
        if (slower>=speed) break;
        const candidate=ride(slower);
        if (candidate && (!result || candidate.seconds<result.seconds)) result=candidate;
      }
    }
    if (result?.extra && withoutExtra) {
      result.extra.gain=Math.max(0,result.pace-withoutExtra)*3600;
    }
    return result;
  }
  return {wild,simulate,describe,upperPace};
}
window.HuntModel=createHuntModel(window.HUNT_TIMES);
