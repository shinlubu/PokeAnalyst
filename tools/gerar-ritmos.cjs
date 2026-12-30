// node tools/gerar-ritmos.cjs caminho/ritmo.js caminho/medianas.json
// Entrada local da extensão /hunt e instantâneo público de https://api.hunt-medidas.workers.dev/v1/medianas
// Lê somente o JSON da tabela. Nenhum script da extensão é executado.
const fs = require('node:fs');
const path = require('node:path');
const [source, snapshot] = process.argv.slice(2);
const raw = fs.readFileSync(source, 'utf8');
const data = JSON.parse(raw.slice(raw.indexOf('{', raw.indexOf('.ritmo = '))).trim().replace(/;$/, ''));
const samples = JSON.parse(fs.readFileSync(snapshot, 'utf8').replace(/^\uFEFF/, ''));
global.window = global;
require('../pokeidle-data.js');
const norm = v => v.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
const aliases = {
  nidoranfe:'nidoranfemale', nidoranma:'nidoranmale', castformfire:'castform',
  burmyplantcloak:'burmy', wormadamplantcloak:'wormadam',
  wormadamsandycloak:'wormadamsandy', wormadamtrashcloak:'wormadamtrash'
};
const groups = new Map();
for (const [key, sample] of Object.entries(samples.chaves)) {
  const [slug, map, condition] = key.split('|');
  if (!groups.has(slug)) groups.set(slug, new Map());
  const maps = groups.get(slug);
  if (!maps.has(map)) maps.set(map, {map, count:0});
  const info = maps.get(map);
  info.count += sample.n;
  if (condition === '1g.pe.sem.s0' && sample.n >= 30 && sample.kph > 0) info.seconds = 3600/sample.kph;
  if (sample.onda && sample.n >= 10 && sample.n > (info.weight || 0)) {
    info.wave = sample.onda;
    info.weight = sample.n;
  }
}
const byName = new Map();
for (const slug of new Set([...Object.keys(data.hunts), ...groups.keys()])) {
  const id = norm(slug.replace(/_(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|hisui|outland)$/, ''));
  const name = aliases[id] || id;
  if (byName.has(name)) throw Error('Hunt ambígua ' + name);
  byName.set(name, slug);
}
function build(slug) {
  const observed = [...(groups.get(slug)?.values() || [])].sort((a,b)=>b.count-a.count)[0];
  const info = observed?.count >= 3 ? observed : null;
  const known = info && data.mapas[info.map];
  const type = data.faixasPorTipo[data.trocados[slug]];
  const map = known || (!type && data.mapas[data.hunts[slug]]);
  const foot = info?.seconds || map?.s || type?.mediana || data.faixa.mediana;
  const area = foot * (map?.sAoe ? map.sAoe/map.s : 1/data.ganhoAoe);
  const fixed = (walk, bike, fallback) => bike ? Math.min(1,Math.max(0,2*bike/walk-1)) : fallback;
  const out = {
    foot, area, fixed:fixed(map?.s,map?.sBike,data.fixoBike),
    fixedArea:fixed(map?.sAoe,map?.sAoeBike,data.fixoBikeAoe),
    wave: (known || info?.seconds ? info.wave : null) || map?.onda || type?.onda || data.onda,
    source:info?.seconds ? 'coletivo' : map ? 'mapa' : type ? 'tipo' : 'mediana'
  };
  for (const key of ['foot','area','fixed','fixedArea']) {
    if (!Number.isFinite(out[key])) throw Error('Tempo inválido em ' + slug);
    out[key] = +out[key].toFixed(9);
  }
  return out;
}
const result = { date: samples.geradoEm.slice(0,10), game:data.versaoDoJogo, fallback:build(), targets:{} };
const counts = {};
for (const p of POKEIDLE_POKEMON) {
  if (p.capture !== 'pokebola' || !(p.huntLevel > 0)) continue;
  const row = build(byName.get(norm(p.name)));
  result.targets[p.name] = row;
  counts[row.source] = (counts[row.source] || 0) + 1;
}
const output = '// Tempos em segundos e frações fixas por hunt. Gerado por tools/gerar-ritmos.cjs.\n' +
  'window.HUNT_TIMES = ' + JSON.stringify(result).replaceAll('},"','},\n"') + ';\n';
fs.writeFileSync(path.join(__dirname,'../ritmos.js'),output);
console.log(result.date, counts);
for (const n of ['Snover','Torchic','Numel','Wingull']) console.log(n,result.targets[n]);
