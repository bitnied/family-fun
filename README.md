# Family Fun

[Abra o Family Fun](https://bitnied.github.io/family-fun/). O site reúne filmes, séries, videogames, Audible e Kindle. Cada seção abre direto no catálogo, ordenado pela nota, com cards compactos que mostram se o título está incluído nas assinaturas. A busca do topo procura nas três seções e aceita erros de digitação. O botão ✓ marca o que já foi visto, jogado ou lido neste aparelho.

Abra a pasta **Filmes e Jogos** no Gemini, Claude, Codex ou em outra IA com acesso aos arquivos e peça para ler o [guia do projeto](AGENTS.md). Assim, a ferramenta usa o mesmo catálogo e as mesmas preferências.

Diga **“atualizar”** na conversa do projeto para acionar a [rotina completa](ATUALIZAR.md). Ela revisa as assinaturas e o Deku Deals, acrescenta sugestões verificadas e publica a revisão.

Exemplos de pedidos

- “Sugira três filmes para mim e a Luna, incluídos nas nossas assinaturas.”
- “Confira no Brasil quais títulos do catálogo entraram ou saíram das minhas assinaturas. Atualize as fichas, cite as fontes e publique.”
- “Atualize minha coleção e minha lista de desejos do Deku Deals no Family Fun.”
- “Adicione este jogo à minha lista de desejos no Deku Deals e atualize o site.”
- “Para sábado, ache opções para 10 pessoas, com iniciantes e rodízio para cuidar do Leo.”

## Rodar e atualizar

```sh
python3 scripts/atualizar-deku.py  # quando quiser consultar mudanças na coleção e nos desejos
python3 scripts/build.py
node scripts/verificar-filtros.mjs  # requer Node.js; regressões de idade, plataformas, multiplayer e assinaturas
python3 -m http.server 8000 --directory dist
```

Abra http://localhost:8000. O build usa a biblioteca padrão do Python 3 e gera o site a partir dos arquivos versionados. Em GitHub Pages, o workflow roda a cada push para `main`. As instruções de curadoria e manutenção ficam no [guia do projeto](AGENTS.md).

Nos videogames, os botões de plataformas aceitam várias seleções. O filtro Multiplayer distingue local de online, e GameShare local considera Switch 2 como anfitrião e Switch 1 como convidado. As fichas desse compartilhamento descrevem uma dupla, um jogador por aparelho, mesmo quando o jogo admite grupos maiores. As edições conferidas têm fonte e data em `dados/jogos.json`; modos da base original ainda não conferidos por edição permanecem identificados como “a confirmar”. Videogames usam a quantidade de jogadores, sem filtros por pessoa ou idade. Os cards mostram nome, ano, Metacritic e as plataformas agrupadas; a ordem padrão é a nota decrescente, com notas pendentes ao fim. Anos ainda não cadastrados ficam como “Ano a confirmar”. Nos filmes, a classificação continua visível, com restrição opcional desativada por padrão.

Os cards de jogos têm busca no YouTube visível com os detalhes fechados. As avaliações públicas do Deku Deals ficam em `dados/deku/avaliacoes.json`, com fonte e data: Metacritic e OpenCritic da crítica (/100), Metacritic de jogadores (/10) e comunidade Deku (/5). O site oferece ordenações separadas. Após o build, `python3 scripts/importar-avaliacoes-deku.py` consulta jogos locais sem Metacritic; `--todos` consulta todos os jogos locais. O script valida o título da edição e preserva consultas anteriores em caso de falha. Confira o parser com `python3 scripts/verificar-avaliacoes.py`.

A família pediu a importação de todo o catálogo público do Deku Deals em 29/11/2026. Essa importação **está pendente**: o índice público lista 401.475 páginas de itens (incluindo edições e DLCs), e as consultas automáticas da listagem geral responderam HTTP 403. O navegador conseguiu ler a listagem após a verificação automática: com todas as plataformas, ela informou 290.713 entradas em 582 páginas. A evidência da tentativa está em `dados/deku/catalogo-publico.json`. A importação de avaliações dos títulos locais não equivale à cópia integral do catálogo.

A arte usada como abertura até 02/12/2026 (hoje fora da tela, para sobrar espaço para a lista) está em [web/assets/noite-em-familia.jpg](web/assets/noite-em-familia.jpg). Foi editada com ImageGen a partir da arte anterior.

> Edit this existing Family Fun hero photograph, same wide landscape 3:2 composition and dark ink-blue editorial studio lighting. Keep the familiar red and white popcorn carton, periwinkle game controller, and violet knit texture. Introduce a clearly recognizable pair of books into the right-hand still life: an open cream-paged hardcover leaning on one closed dusty plum clothbound novel, with no legible words. Arrange or slightly reposition the objects so all three categories (open book, popcorn, and controller) are recognizable even within a narrow crop of the right half. Keep the main cluster between 58% and 92% across the image and vertically centered; open book behind the controller on the right, with cream pages lit enough to read visually as a book. Keep the left 47% in clean, nearly solid dark navy shadow for live web text, with no objects in this area. Maintain the polished photographic style, rich indigo shadows and soft purple edge light. No people, logos, words, frames or UI.
