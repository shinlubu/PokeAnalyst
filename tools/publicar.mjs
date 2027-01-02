// Apenas arquivos necessários ao site. Mantém as ferramentas fora do Pages.
import { copyFile, mkdir, readFile, readdir } from 'node:fs/promises';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const dest = join(root, 'outputs', 'pages');
const files = [
  'index.html', 'atributos.css', 'atributos.js', 'bestiario.js', 'bonus-bestiario.js', 'farm.css', 'farm.js',
  'ficha.js', 'ginasios.js', 'hunt-model.js', 'mercado.js', 'pokeanalyst.css',
  'pokeanalyst.js', 'pokedex-order.js', 'pokeidle-data.js', 'prey.js',
  'ritmos.js', 'tipos.css', 'tipos.js', 'transferir-contas.js',
  'assets/pokeanalyst.svg', 'assets/scanner.svg',
  'assets/inter.woff2', 'assets/inter-LICENSE.txt',
  'assets/space-grotesk.woff2', 'assets/space-grotesk-LICENSE.txt'
];
await mkdir(join(dest, 'assets'), {recursive:true});
for (const dir of ['', 'assets/']) {
  for (const entry of await readdir(join(dest, dir), {withFileTypes:true})) {
    if (!dir && entry.isDirectory() && entry.name === 'assets') continue;
    if (!entry.isFile() || !files.includes(dir + entry.name))
      throw new Error('Arquivo inesperado na pasta de publicação — ' + dir + entry.name);
  }
}
for (const file of files) {
  const src = join(root, file);
  if (file.endsWith('.js')) new Script(await readFile(src,'utf8'), {filename:file});
  if (file === 'index.html') {
    const html = await readFile(src,'utf8');
    for (const [,code] of html.matchAll(/<script>([\s\S]*?)<\/script>/gi))
      new Script(code, {filename:file});
    for (const [,ref] of html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"?]+).*?"/gi))
      if (!files.includes(ref)) throw new Error('Recurso ausente no pacote — ' + ref);
  }
  await copyFile(src, join(dest, file));
}
console.log('Site pronto em outputs/pages com ' + files.length + ' arquivos.');
