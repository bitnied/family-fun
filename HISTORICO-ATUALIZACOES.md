# Histórico de atualizações

## 2026-12-06

- Filmografias de Christopher Nolan, Quentin Tarantino, Spike Jonze, Stanley Kubrick, Michel Gondry, Charlie Kaufman e Paul Thomas Anderson. Entraram 103 obras entre longas, curtas, documentários, montagens e séries. Nas séries com participação pontual, a ficha indica o crédito.
- Notas e durações cruzadas com os [dados públicos do IMDb](https://developer.imdb.com/non-commercial-datasets/). Links de crédito, lojas, festivais e ofertas brasileiras ficam nas fichas. Curtas de circulação limitada e materiais de arquivo seguem na lista quando identificados.
- Das novas obras, 58 ficaram com disponibilidade no Brasil a confirmar e 16 com nota pendente. A ficha de A Odisseia foi atualizada para compra digital.

## 2026-12-02

- **Revisão de usabilidade** do site, a pedido da família: as três seções abrem direto no catálogo, com cards compactos (nota, título, dados e selo de acesso), filtros recolhíveis, listas de vistos, jogados e lidos marcadas no aparelho, botão Sortear e um único campo de busca tolerante a erros de digitação. A seção “Para hoje” e o campo “Filtrar este catálogo” saíram. As decisões estão em [AGENTS.md](AGENTS.md).
- **Filmes e séries:** 137 sugestões novas em `extras` de [dados/filmes.json](dados/filmes.json), incluindo os quatro favoritos citados pela família e obras de Nolan, Spielberg, Kubrick, Tarantino, Kaufman, Jonze e Nathan Fielder, séries e filmes para ver com a Luna. Disponibilidade, nota IMDb, duração e classificação lidas no JustWatch Brasil em 02/12/2026. Pendências: *O Fantástico Sr. Raposo* ficou com disponibilidade a conferir; em *Minority Report* e *Pluribus* o JustWatch lista serviços que pareceram incomuns (Apple TV e Prime Video, respectivamente) e que não foram registrados como incluídos; o Tomatometer veio do JustWatch e pode estar defasado; os links de IMDb de parte dos títulos não foram abertos um a um.
- **Videogames:** 35 fichas novas com cooperativo local em [dados/jogos.json](dados/jogos.json): 23 lançamentos de 2025–2026, 3 por lançar (*Rayman Origins: Enhanced Edition*, *Out of Words* e *He-Man: Dragon Pearl of Destruction*) e 9 consagrados. Plataformas, jogadores e datas vêm do Deku Deals e da Nintendo Store; o Metascore, da página do Metacritic (pode diferir do exibido no Deku). As lojas PlayStation não foram conferidas uma a uma, e os tempos são estimativas. Três jogos antigos ganharam Metascore e seis ganharam ano; 24 seguem sem nota de crítica publicada.
- **Leitura:** histórico de `Livros/Livros lidos.md` importado para [dados/lidos.json](dados/lidos.json) (62 registros). A fila do Tiago ganhou edições conferidas em 42 obras e média do Goodreads em 53. Entraram 39 sugestões novas com Kindle conferido, 23 delas com audiolivro incluído no Audible. Pendências: as médias do Goodreads vieram de resultados de busca, porque o site bloqueou a leitura direta; as inclusões no Audible vêm do selo exibido na busca da loja; algumas edições incluídas são em inglês, resumidas ou adaptações (indicado na ficha); “Kindle+” aparece no rótulo, mas a família não informou se assina; *A linguagem da girafa* não foi localizada em nenhuma loja.
- Não foi rodada a rotina do Deku Deals nem a revisão de saídas das assinaturas dos títulos antigos.
- Séries passam a ser marcadas por temporada e todo título pode sair de Vistos, Jogados ou Lidos. Total de temporadas de 39 séries consultado no JustWatch Brasil em 02/12/2026. Ruptura registrada com as temporadas 1 e 2 vistas (2 de 2 no JustWatch); em Black Mirror, falta saber quais das 7 temporadas foram vistas. Sem total registrado: O Ensaio, O Segredo de Widow’s Bay, Os Dinossauros e O Meu Pai é um Caçador de Recompensas!.

## 2026-11-29

- Reativação do **PlayStation Plus Essential** registrada em [dados/familia.json](dados/familia.json) e [PREFERENCIAS.md](PREFERENCIAS.md), com diferenciação de níveis (Essential vs. Extra/Deluxe) em [scripts/build.py](scripts/build.py).
- Criação de [dados/psn/biblioteca.json](dados/psn/biblioteca.json) com 15 jogos verificados pelos recibos da PlayStation Store no Gmail (abr/2024 a nov/2026), integrados ao build para licenças compradas, títulos gratuitos e resgates mensais do PS Plus Essential. Resgates anteriores a abril de 2024 seguem pendentes de exportação da biblioteca web da PSN.

## 2026-11-27

- Inauguração da seção Leitura com edições brasileiras para Audible e Kindle. As inclusões no Audible foram verificadas por edição nas fontes registradas em [dados/leitura.json](dados/leitura.json).
- Inclusão de avaliações profissionais e de durações para filmes e jogos. As durações estimadas dos jogos têm indicação nas fichas.
- Importação do Deku Deals verificada com 344 entradas na coleção e 790 na lista de desejos, sem alterações desde a revisão anterior.
- Rotina sob demanda registrada em [ATUALIZAR.md](ATUALIZAR.md).
