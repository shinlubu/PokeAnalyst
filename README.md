<img src="assets/pokeanalyst.svg" width="64" alt="">

# PokeAnalyst

Calculadora independente de PvE para jogadores de PokeIdle. Compare sua equipe com anúncios do mercado e descubra qual hunt rende mais XP ou abates por hora.

## Primeiros passos

1. Selecione a **tipagem do dia** e uma das quatro contas. Informe o nível do treinador, o bônus de XP e a bicicleta.
2. Em **Meus Pokémon**, adicione uma ficha usando **Copiar p/ ChatGPT** no jogo e cole o texto na calculadora. Também é possível preencher os dados manualmente.
3. Marque os Pokémon que deseja comparar e configure os bônus ativos, como Prey, Ginásios e Bestiário.
4. Abra **Meus melhores farms** e escolha XP/h ou Abates/h. Expanda uma linha para ver até 20 alternativas.

| Se você quer… | Abra |
| --- | --- |
| Escolher um atacante para uma hunt ou um alvo para seu Pokémon | Análise Pokémon |
| Filtrar atributos mínimos, categoria, evolução, tipo e alcance PvP | Atributos base |
| Comparar as hunts de um mesmo nível | Hunts por nível |
| Conferir vantagens, resistências e imunidades | Confronto de tipos |
| Avaliar espécies e anúncios por tipo | Ranking PvE |
| Encontrar a melhor hunt para cada exemplar marcado | Meus melhores farms |

## Atributos base

Os filtros são cumulativos e incluem o mínimo informado em cada campo. Os valores vêm da Pokédex, sem modificadores da conta. A aba exclui a Outland.

Com apenas **Megas** marcado, aparecem as Megas de espécies comuns. As formas Mega e Primais de lendários e míticos exigem também a categoria correspondente. Desmarcar **Megas** oculta toda a família evolutiva das formas Mega e Primais, inclusive os ramos alternativos.

Para manter Charizard sem incluir Charmander, Charmeleon e as duas Megas, desmarque **Megas** e ative **Mostrar finais pré-Mega**. A opção recupera apenas as formas finais com Mega ou Primal própria, respeitando as categorias selecionadas. Para limitar toda a lista às formas finais e espécies que não evoluem, selecione **Só evoluções finais**.

O CSV do jogo não inclui a cadeia evolutiva. Para as espécies com hunt usamos o estágio indicado pela chance da Beast Ball na Wiki do PokeIdle. As linhagens nacionais com Mega foram conferidas pelo campo `evolution_chain_id` da [PokéAPI](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_species.csv). Formas regionais seguem as regras próprias do PokeIdle. Ao atualizar a Pokédex, confira novas linhagens e exceções em `atributos.js`.

## Suas contas e a mudança para o site

O PokeAnalyst guarda os cadastros no armazenamento local do navegador. O arquivo aberto no computador e o site têm cópias separadas. O app não pede a senha do jogo, não controla a conta e não sincroniza dados com um servidor.

Para migrar, abra a versão antiga no navegador em que os dados estão salvos. Use **Transferir contas → Baixar arquivo**. No site, abra **Transferir contas**, escolha o arquivo, confira a ordem das quatro contas e clique em **Importar contas**. Guarde o backup em privado. Limpar os dados do site pode apagar os cadastros.

## Como interpretar as previsões

As taxas são estimativas. O modelo considera atributos, recargas, dano excedente, deslocamento, bônus e ataques em área. A simulação distribui 1.024 selvagens pelos 32 IVs de HP. Em lutas individuais muito longas, usa o HP médio e o ritmo de 256 golpes. O efeito do Ao2 depende da aproximação estimada do bando. As posições exatas e os obstáculos de cada mapa podem mudar o resultado real.

Os dados são locais. A Pokédex foi atualizada com a exportação de 29/12/2026 e os tempos de mapa usam a tabela e as medianas do /hunt de 27/12/2026. A calculadora não acompanha automaticamente as atualizações do jogo.

## Executar e publicar

Para usar localmente, abra `index.html` em um navegador moderno com JavaScript habilitado. Mantenha a pasta `assets` e os arquivos JS e CSS ao lado do HTML.

Para preparar apenas os arquivos do site, execute `node tools/publicar.mjs` na raiz do projeto com Node.js 22 ou superior. A saída fica em `outputs/pages`. A ferramenta valida os scripts e copia uma lista explícita de arquivos. Ela não envia dados ao GitHub.

O repositório inclui um [fluxo manual de publicação](.github/workflows/pages.yml). Depois de enviar os arquivos do projeto para a branch padrão do GitHub, siga estes passos.

1. Em **Settings → Pages → Build and deployment**, selecione **GitHub Actions** em **Source**.
2. Em **Actions → Publicar PokeAnalyst**, clique em **Run workflow** e selecione a branch padrão.
3. Abra o endereço exibido ao final da publicação. Para lançar outra versão, execute o fluxo novamente.

Consulte o [guia de publicação do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

Os testes em `tools/testar-*.cjs` usam Playwright e Google Chrome. Com ambos disponíveis, execute por exemplo `node tools/testar-area.cjs` e `node tools/testar-transferencia.cjs`.

## Créditos

Projeto de fãs, sem vínculo oficial com PokeIdle ou com os titulares de Pokémon. As marcas e os dados de terceiros pertencem aos respectivos titulares. As fontes [Inter](assets/inter-LICENSE.txt) e [Space Grotesk](assets/space-grotesk-LICENSE.txt) são distribuídas com suas licenças SIL Open Font License.
