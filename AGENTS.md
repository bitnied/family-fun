# Guia do Family Fun

O Family Fun ajuda a família a escolher filmes, séries, videogames, audiolivros, séries em áudio e livros para Kindle. O site em português do Brasil é publicado no GitHub Pages.

Quando a pessoa disser **“atualizar”**, execute a [rotina de atualização](ATUALIZAR.md) completa. Ela cobre as assinaturas, o Deku Deals, novas sugestões e a publicação.

## Contexto e fontes

Leia este guia e [PREFERENCIAS.md](PREFERENCIAS.md) antes de sugerir ou editar. Use [dados/familia.json](dados/familia.json) como fonte dos perfis, assinaturas e controles. Todas as decisões persistentes, fontes, alterações e dados versionáveis ficam nesta pasta. Claude e Gemini leem o mesmo guia por meio dos atalhos próprios do projeto. No Codex ou em outra ferramenta, abra esta pasta e peça para ler este guia. Consulte os arquivos a cada tarefa e registre alterações de contexto nos arquivos do projeto.

- [CATALOGO.md](CATALOGO.md) é a fonte dos filmes e séries e do histórico. [dados/filmes.json](dados/filmes.json) guarda metadados editoriais e sugestões avulsas.
- [dados/leitura.json](dados/leitura.json) guarda obras, edições do Audible e Kindle, acesso, recepção crítica e indicações por pessoa.
- [dados/jogos.json](dados/jogos.json) guarda curadoria, modos, inclusões em assinaturas, faixa etária, acessibilidade e instruções de jogo.
- [dados/thumbnails.json](dados/thumbnails.json) guarda os thumbnails (pôsteres e capas) de filmes, séries e jogos, atualizados por `python3 scripts/importar-thumbnails.py` e compilados em `imagem` pelo `scripts/build.py`.
- [referencias/multiplayer-games](referencias/multiplayer-games) contém todos os arquivos versionados da revisão original `2b8d597`, com 173 fichas, fontes brutas, guias, pesquisa e o app de origem. Os dados para consulta rápida do Family Fun são compilados dessa base junto às fichas locais.
- [dados/deku](dados/deku) guarda os snapshots atuais da coleção e dos desejos do Deku Deals, suas fontes e a data da consulta.
- Lembretes é a origem do histórico importado em 25/11/2026. A lista de consulta e as mudanças futuras são feitas nesta pasta e publicadas pelo repositório.

## Filmes e séries

- Antes de recomendar, verifique as assinaturas da família e pesquise o título e o ano no Brasil. Prefira o catálogo oficial do serviço. Use JustWatch Brasil como apoio. Mostre opções grátis e incluídas primeiro. Diferencie canal adicional, aluguel, compra e estreia no cinema. Apple TV Store é loja. Prime Video Channels pode exigir assinatura adicional. Registre a fonte e a data real da consulta. Se inconclusiva, explique a dúvida e preserve a última informação datada.
- Responda sem spoilers. Diga se o título já está no catálogo e por que combina com as pessoas presentes. Use as hashtags como indicação de companhia, a faixa etária confirmada para Luna e os gostos individuais. A família decidiu liberar a idade por padrão em `dados/familia.json`: exiba a classificação e só exclua pela idade quando o filtro opcional estiver ativo. As preferências ajudam a ordenar combinações, como Elisa e Luna ou Tiago sozinho.
- Quando pedirem inclusão, pesquise título, ano e temporada no catálogo e no histórico para evitar duplicata. Use título brasileiro, nota IMDb em texto simples, direção concisa e a hashtag aplicável. Insira pela nota decrescente, com notas pendentes no fim. Se for uma sugestão sem pedido de inclusão, responda na conversa. Quando quiserem guardar uma sugestão editorial separada, use a seção `extras` de `dados/filmes.json` e informe fonte, data, oferta e faixa etária.
- Para atualizar o streaming em lote, passe pelos títulos ativos, atualize somente os verificados e informe quantos mudaram e quais ficaram pendentes. Para a rotina sob demanda, siga [ATUALIZAR.md](ATUALIZAR.md).

### Formato do catálogo

```markdown
### Título brasileiro (ano)

- Nome do serviço (incluído na assinatura)
- IMDb — 7,5/10
- Direção — Nome
- #Elisa-Tiago
- Catálogo — [Fonte](URL) · consulta em AAAA-MM-DD
```

Use `#Luna-Elisa-Tiago`, `#Luna-Tiago`, `#Elisa-Tiago` ou `#Tiago`. Quando faltarem informações sobre a companhia para uma adição, confirme com a família. Para a ficha editorial, use como chave o cabeçalho completo, incluindo ano e temporada quando houver.

## Videogames

- Verifique o número de jogadores no modo em que a família vai jogar. Priorize participação de todos, inclusive jogos em que cada pessoa usa seu celular. Em grupos maiores, ofereça revezamento e indique quando trocar quem está jogando. Quando ninguém estiver livre para cuidar do Leo, priorize turnos ou pausas concretas entre partidas ou fases. Considere os controles por aparelho, quem é iniciante e quem prefere cooperação. Distinga plateia de jogadores.
- Em toda resposta a um pedido de pesquisa de videogames, inclua lado a lado, para cada título, um link direto para o trailer no YouTube, de preferência oficial, e um link para a ficha da edição ou do conteúdo correspondente no Deku Deals. Se faltar um link direto, indique isso e use a busca por título no serviço correspondente.
- Procure primeiro ao menos na coleção, na lista de desejos, nos jogos grátis e nas assinaturas. Confira o jogo e a edição exata na loja oficial. No PS Plus, use a região da conta e diferencie jogos incluídos, resgates do mês e versões de teste. No Apple Arcade, indique a assinatura necessária conforme a lista ativa. No Netflix Games, confirme modo TV, quantidade de participantes, compatibilidade e idioma. Registre a fonte e a data no modo ou na ficha consultada.
- Por decisão da família em 29/11/2026, videogames não usam filtros por pessoa nem classificação etária na interface, na busca ou na ordenação. Use a quantidade de jogadores. Campos principais de uma ficha: `ano`, `anoFonte`, `critica`, `facil`, `coop`, `qualidades`, `motivo` e `modos`. Mostre nome, ano e crítica nessa ordem, com Metacritic decrescente por padrão e notas pendentes ao fim. Cada título tem um card com todas as plataformas que passam pelos filtros; mantenha custo, modo e fonte por edição. Anos desconhecidos devem aparecer como a confirmar. Cada modo tem `plataformas`, `min`, `max`, `controle`, `setup`, fonte e, quando há evidência, `rodadas` e `turnos`. Registre `multiplayer` (`local` ou `online`) e `conexao` (`console`, `dispositivos`, `sem-fio`, `gameshare` ou `internet`) por modo. Para GameShare local entre os aparelhos da família, use `gameshare: true`, `aparelhos: ["switch2", "switch1"]` e a plataforma do anfitrião; confira a edição e o trecho compartilhável. `licencaPlataformas` só pode vincular outra edição com evidência de atualização gratuita. Use `assinaturaOnline` para custos de acesso à rede separados da licença do jogo. Use `max: null` somente se a dinâmica do jogo não tiver teto fixo. Registre aluguel, assinatura ou compra separadamente do modo de jogar. Use `idsDeku` para vincular outras edições conferidas.
- Para sugerir algo fora do acervo, diga se é grátis, incluído ou se depende de compra ou outra assinatura. Nenhum status do Deku Deals comprova, por si só, inclusão em assinatura. Licença sem plataforma pede conferência da edição.

## Leitura

- Confira a edição com título, autor e, no Audible, narrador e idioma. Registre cada opção separadamente, com `formato`, `tipo`, `acesso`, `rotulo`, `fonte` e `data`. Use `evidencia` para indicar a página da loja que confirma inclusão se ela for diferente da página da edição.
- Dê prioridade ao Audible quando for grátis ou estiver no catálogo da assinatura mensal. Indique claramente compra, outra assinatura ou oferta a verificar. Para Kindle, use links da Amazon Brasil sem parâmetros de afiliado.
- Para a ordem por crítica, use `critica.categoria` (`rave`, `positive`, `mixed` ou `pan`) e `critica.fonte` do Book Marks. Explique em `critica.contexto` qual tradução foi avaliada. Indicações sem recepção agregada aparecem ao fim dessa ordenação.
- Use `pessoas` para marcar para quem a obra serve. Registre no motivo a relação com os gostos. Confira a adequação antes de marcar a Luna.

## Avaliação e tempo

- Filmes e séries usam a nota do IMDb como ordem principal. Registre a nota no catálogo ou em `nota` para sugestões extras, com a fonte. Quando disponível, inclua `tituloIngles` com o título oficial de divulgação em inglês. Guarde referências de crítica em separado. Em jogos, use Metacritic como fonte principal de avaliação profissional, com `critica.valor` de 0 a 100, `critica.nome` e `critica.fonte`, ou o Metascore da referência importada.
- Em filmes, grave `minutos` e `duracaoFonte`. Em séries, adicione `duracaoEscopo` quando o número se referir a um episódio específico. Em jogos, registre `tempo.minutos` e `tempo.contexto` por modo, com `tempo.fonte` para duração publicada ou `tempo.estimativa: true` para estimativas de sessão. O filtro de tempo exclui fichas sem duração e conta o total das baterias necessárias para o grupo.

## Atualizar o Deku Deals

- `dados/deku/avaliacoes.json` guarda as notas públicas consultadas, as respectivas escalas, votos, fontes e datas. Rode `python3 scripts/importar-avaliacoes-deku.py` após o build para consultar jogos locais sem Metacritic; `--todos` consulta todos os jogos locais. Preserve a última consulta válida quando houver falha e nunca transfira notas entre edições sem correspondência de título. Não confunda esse procedimento com importar todo o catálogo público, solicitado pela família e ainda pendente conforme `dados/deku/catalogo-publico.json`.
- Em cada card de jogo, deixe a busca no YouTube pelo título visível fora dos detalhes. Metacritic e OpenCritic são avaliações profissionais /100, Metacritic de jogadores é /10 e a comunidade do Deku Deals é /5; mostre e ordene essas escalas separadamente.
- Para trazer mudanças da conta ao projeto, rode `python3 scripts/atualizar-deku.py`. O script consulta as duas listas compartilhadas, valida os retornos e atualiza os arquivos versionados. Rode o build e confira as alterações antes de publicar.
- Se o pedido for alterar jogos na própria conta, use a sessão autenticada no Deku Deals para editar a coleção ou a lista de desejos conforme os títulos, edições e plataformas indicados. Confira a mudança na interface, importe as listas novamente e publique quando aplicável. Se o navegador autenticado estiver inacessível, indique o que ficou pendente. Os links compartilhados fornecem dados para leitura. Guarde somente dados das listas e mantenha credenciais na sessão autenticada.

## Interface do site

Decisões da revisão de usabilidade de 02/12/2026, pedidas pela família. Mantenha-as ao editar `web/`.

- As três seções têm a mesma estrutura: pergunta no título, um painel **Filtros** recolhível (fechado no celular), duas listas (**Para assistir / Vistos**, **Para jogar / Jogados**, **Para ler / Lidos**), o botão **Sortear** e a lista de cards. Sem filtro, a seção abre direto no catálogo completo, ordenado pela nota (IMDb nos filmes, Metacritic nos jogos, recomendação na leitura).
- Cada card é uma linha compacta: nota em destaque à esquerda, **título** e ano, uma linha de dados (tipo, duração e direção; jogadores e plataformas; autor) e o selo de acesso colorido: verde para grátis, incluído ou já comprado, âmbar para custo extra, cinza para pendências. Os detalhes abrem ao tocar na linha. Nos jogos, o atalho do YouTube fica na própria linha.
- Séries são marcadas por temporada. O ✓ de uma série abre os detalhes com os botões de temporada; a pessoa toca na última que viu. Com temporadas por ver, a série continua em Para assistir com a etiqueta “Vistas T1–2”; com todas vistas, ou sem total conhecido, vai para Vistos como “Temporadas 1–2 de 2”. Guarde o total em `temporadas`, com `temporadasFonte` e `temporadasData`, em `fichas` ou `extras` de `dados/filmes.json`. Fichas de uma temporada só (“Euphoria — Temporada 2”) são marcadas como um filme.
- Todo título em Vistos, Jogados ou Lidos tem o botão ↶ **Tirar de Vistos** (ou Jogados, Lidos), inclusive os do histórico do `CATALOGO.md` e de `dados/lidos.json`. Para esses, a retirada fica no aparelho como `{ removido }` e aparece em **Copiar lista** como “tirar de Vistos”; ao receber, remova a linha do histórico.
- Em “Concluídos” do `CATALOGO.md`, uma série leva ` · série · 2 de 2 temporadas` ao fim da linha (vistas de total; use `?` quando não souber).
- O botão ✓ de cada card pede confirmação antes de marcar o título como visto, jogado ou lido (e nas séries multi-temporada, quando a seleção retira a série da lista principal). As marcações ficam no aparelho (`localStorage`, chave `family-fun-marcados`). O valor é a data ou, nas séries, `{ data, temporadas }`. Em Configurações, **Copiar lista** gera o texto para a pessoa colar na conversa; ao receber essa lista, registre os filmes em “Concluídos” do `CATALOGO.md` e os livros em `dados/lidos.json`.
- Há um único campo de busca, no topo, que procura nas três seções ao mesmo tempo, tolera erros de digitação e entende pedidos como “filmes da Netflix até 90 min”. Cada resultado mostra o selo de acesso, e cada seção oferece um link para procurar o termo fora do catálogo (JustWatch Brasil, Deku Deals, Audible e Kindle).
- Textos da interface: frases curtas, em português do Brasil, sem jargão. Use “Sem custo extra” para o filtro de grátis ou incluído, nas três seções.
- `dados/filmes.json` aceita `favorito: true` em `extras` para os filmes preferidos da família, que aparecem com a etiqueta Favorito. `pessoas` em `extras` define a companhia; sem o campo, vale a família inteira.
- `dados/lidos.json` guarda o histórico de leitura do Tiago (título, autor, ano e observação), importado de `Livros/Livros lidos.md`. O build o publica na lista Lidos e anota “Tiago leu em AAAA” nas obras do catálogo com o mesmo título.
- Em `dados/leitura.json`, `leitores` guarda a média de leitores (`valor` de 0 a 5, `nome`, `fonte`, `data`), mostrada à parte da categoria do Book Marks.
- Em `dados/jogos.json`, `criticas` e `anos` guardam notas e anos conferidos para jogos da base importada que não têm ficha local. Na ordem por crítica, o OpenCritic cobre os jogos sem Metascore. Com um número de jogadores escolhido, entram primeiro os modos conferidos e depois os importados “a confirmar” cujo limite comporta o grupo.

## Verificar e publicar

Execute `python3 scripts/build.py` e, havendo Node.js, `node scripts/verificar-filtros.mjs`. Confira as mudanças com `git diff`. Para abrir localmente, rode `python3 -m http.server 8000 --directory dist`. Teste no celular ou em largura equivalente, além dos filtros alterados. Salve as alterações em commits focados. O push para `main` publica o site pelo workflow do GitHub Pages. Confira se a execução concluiu e se https://bitnied.github.io/family-fun/ serve a versão esperada.
