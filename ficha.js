// Texto do botão “Copiar p/ ChatGPT”. Lemos somente os dados da ficha,
// sem usar os exemplos de potência, shiny e IV no fim do texto.
function parsePokeIdleSheet(text, index, types) {
  const clean = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const lines = text.replace(/\\|[*\x60]/g,'').split(/\r?\n/).map(s=>s.trim());
  const fields = new Map(), ivs = {}, refino = {};
  let ivColumn, refineColumn=-1, refineTotal;
  const stats = ['hp','atk','def','spatk','spdef','spd'];
  for (const line of lines) {
    if (/^#*\s*como o jogo calcula/.test(clean(line))) break;
    const field = line.match(/^(?:[-•+]\s*)?([^:|]+):\s*(.+)$/);
    if (field) {
      const key = clean(field[1]);
      if (key==='especie' && fields.has(key)) throw Error('Cole apenas uma ficha por vez.');
      fields.set(key,field[2].trim());
    }
    if (!line.includes('|')) continue;
    const cells = line.replace(/^\||\|$/g,'').split('|').map(s=>s.trim());
    const key = clean(cells[0]).replace(/[.\s]/g,'');
    if (key==='stat') {
      ivColumn=cells.findIndex(c=>/^iv\b/.test(clean(c)));
      refineColumn=cells.findIndex(c=>/^refino\b/.test(clean(c)));
      continue;
    }
    if (key==='total' && refineColumn>=0) refineTotal=Number(cells[refineColumn]);
    if (!stats.includes(key)) continue;
    const iv=cells[ivColumn ?? (cells.length===5 ? 3 : 2)];
    if (key in ivs || !/^\d{1,2}$/.test(iv || '')) throw Error('Confira a coluna de IVs da ficha.');
    ivs[key] = Number(iv);
    const refine=cells[ivColumn===undefined && cells.length===5 ? 2 : refineColumn] ?? '0';
    if (!/^\+?\d+$/.test(refine) || !Number.isSafeInteger(Number(refine)) || (key==='spd' && Number(refine)!==0))
      throw Error('Confira a coluna de refino da ficha.');
    if (Number(refine)) refino[key]=Number(refine);
  }
  const species = fields.get('especie');
  if (!species) throw Error('Use “Copiar p/ ChatGPT” no PokeIdle e cole a ficha completa.');
  const name = species.split(/\s*\(\s*#|\s+[–—-]\s+/)[0].replace(/▼(?:\s*desmoralizado)?/gi,'').trim();
  const match = index.find(item=>item.name===normalizeSpecies(name));
  if (!match) throw Error('Espécie não encontrada na Pokédex. Confira o nome da ficha.');
  const level = fields.get('nivel') || '';
  if (!/^(?:\d+|\d{1,3}(?:[.,\s]\d{3})+)$/.test(level)) throw Error('Confira o nível na ficha.');
  const power = fields.get('potencia')?.match(/^P\s*(\d+)\b/i);
  const quality = fields.get('qualidade')?.match(/^(\d+(?:[.,]\d+)?)(?=\s|\(|$)/);
  if (!power || !quality) throw Error('Faltam a potência ou a qualidade. Cole a ficha completa.');
  if (stats.some(key=>!(key in ivs))) throw Error('Faltam IVs. Inclua as seis linhas da tabela de stats.');
  const total = fields.get('iv somado')?.match(/^\d+/);
  if (total && Number(total[0])!==Object.values(ivs).reduce((sum,v)=>sum+v,0))
    throw Error('A soma dos seis IVs difere do IV somado da ficha.');
  if (refineTotal!==undefined && refineTotal!==Object.values(refino).reduce((sum,v)=>sum+v,0))
    throw Error('A soma dos refinos difere do total da ficha.');
  const flag = value => {
    const v = clean(value || '');
    if (/^(nao|nenhum[a]?|sem|false|inativo|desativado)\b/.test(v)) return false;
    if (/^(sim|true|ativo|ativado)\b/.test(v)) return true;
  };
  const shiny = flag(fields.get('shiny'));
  if (shiny===undefined) throw Error('Confira a linha “Shiny” da ficha.');
  const mark=fields.get('desmoralizado') ?? fields.get('▼ desmoralizado');
  const marked=species.includes('▼') || lines.some(line=>/^#\s+.*▼.*ficha do pokeidle/i.test(line));
  const desmoralizado=flag(mark?.replace(/^▼\s*/,'')) ??
    (marked || mark?.includes('▼') || /[-−]10\s*%/.test(mark || '') ? true : undefined);
  const p = {name:match.mon.name, level:Number(level.replace(/[.,\s]/g,'')), ivs, refino, shiny,
    desmoralizado,
    power:Number(power[1]),quality:Number(quality[1].replace(',','.')),
    aoe:flag(fields.get('tm aoe')), ao2:flag(fields.get('ao2')), tm:flag(fields.get('tm do inicial'))};
  const z = clean(fields.get('z-move') || '');
  if (z) {
    p.zmove = flag(z) !== false;
    if (p.zmove) {
      const words = z.split(/[^a-z]+/);
      p.ztype = match.mon.types.find(t=>words.includes(clean(t)) || words.includes(clean(types[t]))) || '';
      // A linha Categoria explica as duas opções depois do valor selecionado.
      // Na ficha compacta o código pode aparecer junto do tipo elemental.
      const category=fields.get('categoria do z-move') ?? fields.get('categoria');
      const value=category ? clean(category).match(/^[a-z]+/)?.[0] :
        words.find(word=>['fisico','physical','especial','special','f','e'].includes(word));
      p.zcategory = ['f','fisico','physical'].includes(value) ? 'F' :
        ['e','especial','special'].includes(value) ? 'E' : '';
    }
  }
  return p;
}
