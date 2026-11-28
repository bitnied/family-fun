# Rotina de atualização do Family Fun

Quando a pessoa disser **“atualizar”** neste projeto, execute os passos a seguir na pasta **Filmes e Jogos**. A frase vale para os catálogos, o Deku Deals e a curadoria. Se o pedido especificar um recorte, use esse recorte. Registre o que foi conferido e faça a publicação da revisão.

## 1. Revisar assinaturas e licenças no Brasil

1. Leia [AGENTS.md](AGENTS.md), [PREFERENCIAS.md](PREFERENCIAS.md) e [dados/familia.json](dados/familia.json). Confira a última atualização nos próprios catálogos e no histórico Git.
2. Rode `python3 scripts/atualizar-deku.py`. Compare os snapshots com a revisão anterior e informe jogos adicionados ou removidos da coleção ou da lista de desejos. Uma mudança só nas listas pode alterar o acesso mostrado no app. Mudanças na própria conta seguem o procedimento autenticado do guia.
3. Procure estreias, entradas, saídas e mudanças de oferta nas assinaturas ativas. Para vídeo, use o catálogo oficial por título, ano e temporada e consulte JustWatch Brasil se necessário. Para jogos, use a PlayStation Store do país da conta e a Netflix Brasil para as versões de TV. Consulte a App Store Brasil para o Apple Arcade e indique se a assinatura ainda precisa ser confirmada. Confira especialmente títulos com oferta vencida, desconhecida ou próxima de expirar.
4. Para o Audible, pesquise cada edição no catálogo brasileiro. Atualize para **incluído** quando a edição exibir explicitamente “Incluído na assinatura Audible” ou equivalente para a assinatura mensal. Um teste grátis, preço com desconto, crédito ou uma edição diferente não confirma inclusão. Confira também as séries em áudio e se são gratuitas ou incluídas. No Kindle, separe compra, edição gratuita, Prime Reading e Kindle Unlimited. Só indique acesso sem custo adicional quando a oferta e a assinatura correspondente estiverem confirmadas.
5. Registre link, data da consulta e edição ou plataforma. Preserve o último resultado datado quando a fonte estiver inconclusiva. Registre uma remoção quando houver evidência. Confira a faixa etária, a disponibilidade e o idioma relevantes para a família.

## 2. Trazer novas sugestões

Em cada atualização, procure ao menos uma boa ideia nova em cada frente **filme ou série**, **videogame**, **livro para Kindle** e **audiolivro ou série em áudio**. Salve só as sugestões cuja edição e acesso estejam identificados. Informe as frentes sem novidades adequadas.

- Cruze as opções com os gostos e com quem vai assistir, jogar, ler ou ouvir. Para Tiago e Elisa, procure especialmente Machado de Assis. Para Tiago, inclua também Murakami, Kafka, Chico Buarque e obras afins quando fizer sentido. Para Luna, confira adequação à idade e selecione histórias apropriadas.
- Antes de salvar, confira título, autor, ano, temporada ou edição para evitar duplicatas. Use `extras` de [dados/filmes.json](dados/filmes.json) para novas sugestões de vídeo. Informe `pessoas` explicitamente, `streaming`, `fonte`, `data` e por que serve para o grupo. Use [dados/jogos.json](dados/jogos.json) e [dados/leitura.json](dados/leitura.json) para as outras sugestões.
- Quando houver fonte crítica, registre a avaliação original, o nome da fonte e o link. Use IMDb para a ordem de filmes e séries, Metascore nos jogos e as categorias do Book Marks na leitura. Registre o título oficial em inglês quando disponível e identifique qual tradução recebeu as resenhas literárias.
- Para filmes, registre a duração confirmada. Para séries, identifique se o tempo vale por episódio ou para um episódio específico. Nos jogos, indique a duração da partida, rodada, fase ou trecho de campanha e marque estimativas como tal.

## 3. Validar, versionar e publicar

1. Rode `python3 scripts/build.py` e `git diff --check`. Confira o catálogo gerado, uma seleção com duração curta, a ordenação por IMDb e Metacritic e o filtro Audible sem custo extra.
2. Registre a data, as mudanças verificadas, as novas sugestões e as fontes ou pendências em [HISTORICO-ATUALIZACOES.md](HISTORICO-ATUALIZACOES.md). Dê acesso aos links dentro do catálogo.
3. Faça um commit das mudanças da rotina, publique pelo repositório do Family Fun e confirme a execução do GitHub Pages e a versão servida. Resuma o que entrou, saiu ou ficou pendente.
