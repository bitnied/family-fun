---
name: game-radar
description: Varre a internet em busca de novidades para o catálogo Multiplayer Games — novos jogos coop 3-4 e party 5+, lançamentos e mudanças de data, atualizações de crossplay e de número de jogadores, e promoções nas listas do Deku Deals. Atualiza data/games.json e regera o site. Use quando o usuário disser "roda o game-radar", "atualiza o catálogo de jogos", "tem promoção nova?", "o que vai lançar?", "procura jogos coop novos", "atualiza os jogos", ou pedir para pesquisar/adicionar um jogo específico ao catálogo.
---

# Game Radar

Mantém atualizado o catálogo pessoal de jogos multiplayer em `data/games.json`.

## Contexto que muda todas as decisões

O dono do catálogo tem **exatamente** estes aparelhos: **Steam Deck, PS5, Nintendo Switch 1, Nintendo Switch 2, MacBook Air M4 (24 GB), MacBook Pro 2019 15" Intel (16 GB), 3 iPhones, 1 iPad mini.**

O MacBook Pro 2019 é o gargalo de desempenho do grupo — GPU Intel/AMD antiga, sem Apple Silicon. O MacBook Air M4 roda bem qualquer coisa com build nativa. São campos separados no schema (`weightMacAir` e `weightMac2019`) e filtros separados no site — não trate "roda no Mac" como uma coisa só.

**Xbox, PC desktop e VR estão FORA de escopo.** Um jogo exclusivo de Xbox não entra. Um jogo cujo crossplay é "PC + Xbox" entra no catálogo, mas com `crossplay: "partial"` e uma nota explícita de que **não serve pro trio**.

**"Trio" não é mais só Steam Deck+PS5+Switch.** O build considera 5 grupos de aparelho (`steamdeck`, `ps5`, `switch` 1/2, `mac`, `ios`) e dá o selo **TRIO** a qualquer jogo que cubra 3 ou mais desses grupos com `crossplay: "full"`. Um jogo em Steam Deck + Mac + iPhone, por exemplo, também conta — desde que o crossplay entre eles seja de fato total (confira, não assuma).

Dois focos, e só dois:

1. **Coop para 3 jogadores** (às vezes 4) em **aparelhos diferentes**. O que importa é: existe em 3+ dos 5 grupos de aparelho **e** o crossplay cobre todos eles? Referências de gosto: **Big Walk** (House House) e **Dear Passengers** — coop charmoso, engraçado, sem estresse.
2. **Party game para MAIS de 4 pessoas na mesma sala.** Prioridade Switch 1/2, porque é o único aparelho onde conectar 5+ controles é fácil (Joy-Con avulso na horizontal conta como um controle). Jogos em que o **celular vira controle** (Jackbox, Sunderfolk, Keep Talking) também contam, porque escalam o grupo sem hardware.

## Fluxo

### 1. Ler o estado atual

```bash
python3 -c "
import json;d=json.load(open('data/games.json'))
g=d['games'];print(len(g),'jogos');print(d.get('counts'))
print('ÚLTIMA ATUALIZAÇÃO:',d['generatedAt'])
print('NÃO LANÇADOS:',[(x['title'],x['releaseDate']) for x in g if not x['released']])
print('A CONFIRMAR (crossplay):',[x['title'] for x in g if x['crossplay']=='unknown'][:40])
"
```

Guarde a lista de títulos existentes — **nunca duplique um jogo**. Compare por título normalizado (minúsculas, sem acento, sem pontuação, sem "the"/"a").

### 2. Escolher o escopo

Pelo que o usuário pediu:

| Pedido | Rode as etapas |
|---|---|
| "roda o game-radar" (padrão) | 3, 4, 5, 6, 7 |
| "só promoções" | 6, 7 |
| "só lançamentos" | 4, 7 |
| "procura jogos novos" | 3, 7 |
| "confirma os a confirmar" | 5, 7 |
| "pesquisa <jogo>" | pesquisa dirigida + 7 |

### 3. Caçar jogos novos

Busque na web (múltiplos ângulos — um só não encontra tudo):

- `upcoming co-op games 2026 2027 crossplay PS5 Switch 2 Steam`
- `new local multiplayer party game 5 players Nintendo Switch 2`
- `games like Big Walk co-op chill funny 2026`
- `best 3 player co-op crossplay 2026`
- `Wholesome Direct` / `Nintendo Direct` / `State of Play` / `Steam Next Fest` — anúncios recentes
- `Jackbox Party Pack` novidades / novos jogos com celular como controle
- Co-Optimus (`co-optimus.com`) para número de jogadores confiável
- ProtonDB / Steam Deck Verified para o peso no Deck

Para cada candidato, decida: **entra?** Só entra se atender ao Foco 1 ou ao Foco 2 e existir em pelo menos uma das plataformas do dono. Descarte exclusivos de Xbox, VR e PC-desktop-com-requisito-pesado-sem-Deck.

### 4. Atualizar o radar de lançamentos

Para cada jogo com `released: false`:
- Ele já saiu? → `released: true`, `releaseDate` com a data real, e atualize `setupRecipe` e `crossplay` com o que foi confirmado no lançamento.
- A data mudou? → atualize e registre o adiamento em `notes`.
- Foi cancelado? → mantenha no catálogo com `notes` explicando; não apague silenciosamente.

### 5. Reverificar o que estava incerto

**O campo `verified`.** Todo jogo tem `verified: true|false` e `verifiedNote`. Só marque `true` quando você mesmo abriu uma **fonte primária** (página da loja, site oficial do estúdio, patch notes, anúncio do publisher) e confirmou o crossplay E o número de jogadores. Um artigo de site de notícias ou uma wiki de fã **não** conta como primária — use, mas deixe `verified: false`. Escreva em `verifiedNote` o que foi confirmado e onde.

Elevar a contagem de `verified` é um objetivo permanente da skill: a cada rodada, converta alguns `false` em `true`, priorizando os que têm `trioReady: true` (é neles que o erro custa dinheiro).

O mesmo vale para `metacritic`: quando um jogo não tem `criticScore`/`userScore` (ficou `null`), é porque a pesquisa automática não achou a ficha — tente de novo em rodadas futuras, especialmente para lançamentos recentes que ainda não tinham nota na época. Sempre valide a URL: só grava em `metacritic.url` se for um link real de `metacritic.com` que você conferiu (mesma regra defensiva do PSN/YouTube — o build descarta URL que não bater com esse padrão).


Para jogos com `crossplay: "unknown"` ou `storyCoop: "unknown"`, tente confirmar em fonte primária (página da loja, site oficial, patch notes, Co-Optimus). **Se continuar sem confirmação, deixe `unknown`** — não promova chute a fato.

Reveja também jogos já lançados cujo crossplay pode ter mudado por patch (é comum: um jogo lança PC-only no crossplay e adiciona consoles meses depois). Priorize os que têm `trioReady: false` mas estão nas três plataformas — são os que mais mudariam de vida se ganhassem crossplay.

### 6. Promoções

Leia as duas listas públicas do Deku Deals (a coleção é paginada — percorra `?page=2`, `?page=3`… até dar 404):

- `https://www.dekudeals.com/wishlist/pnv6wktrp4`
- `https://www.dekudeals.com/collection/pnv6wktrp4`

Para cada jogo do catálogo que aparecer na wishlist com desconto, preencha:

```json
"deal": {"msrp": 29.99, "price": 11.99, "discount": 60,
         "saleEnds": "2026-09-10", "lowestEver": false,
         "source": "Deku Deals", "store": "Nintendo eShop / loja da plataforma"}
```

**Limpe as promoções vencidas**: se `saleEnds` já passou, ponha `deal: null`. Atualize também `owned` (coleção) e `wishlist`.

Se algum jogo da wishlist com desconto forte **ainda não estiver no catálogo** e for multiplayer relevante, pesquise e adicione.

O Deku Deals não tem API pública — a leitura é das páginas públicas mesmo. Se as listas estiverem privadas ou fora do ar, diga isso ao usuário em vez de inventar preços.

### 7. Gravar e regerar

Edite `data/games.json` (leia `docs/05-SCHEMA-DADOS.md` para o schema completo) e rode:

```bash
python3 scripts/render.py
```

Ele valida campos obrigatórios, detecta `id` duplicado, normaliza gêneros/vibes, recalcula `trioReady` / `localBig` / contagens e reescreve `index.html`. **Se ele sair com erro, corrija o JSON — não use `--force`.**

Atualize `generatedAt` para a data de hoje.

Se o repositório tiver um remote git configurado, ofereça publicar:
```bash
git add -A && git commit -m "game-radar: <resumo>" && git push
```

### 8. Relatar

Um resumo curto, em português, com o que **mudou** — não um despejo do catálogo:

```
🎮 Game Radar — 26/08/2026

NOVOS (3)
  • Nome do Jogo — coop 1-4, crossplay total, sai 12/11/2026 · ✅ serve pro trio
  ...
LANÇARAM (2)
  • Jogo X — saiu 20/08; crossplay confirmado PC/PS5/Switch
ATUALIZADOS (4)
  • Jogo Y — crossplay virou "total" no patch 1.4 · agora serve pro trio
PROMOÇÕES (7 novas, 3 vencidas removidas)
  🔥 Jogo Z −75% (US$ 4,99, menor preço histórico) — acaba em 03/09
AINDA A CONFIRMAR (5)
  • Jogo W — número de jogadores locais não confirmado em nenhuma fonte
```

Destaque no topo qualquer coisa que **ganhou o selo TRIO** ou o selo **5+** — é o que muda a vida do usuário.

## Regras invioláveis

1. **Nunca invente.** Sem confirmação → `unknown` / `"a confirmar"`. Um campo honestamente vazio vale mais que um chute que faz ele comprar errado.
2. **`localMax` é jogadores na MESMA SALA, em um console só.** Fichas de loja mentem sobre isso o tempo todo — "8 jogadores" quase sempre é online. Verifique separado de `playersMax`.
3. **"Tem crossplay" não basta.** Registre em `crossplayDetail` *quais* plataformas cruzam com quais. Use `crossplay: "full"` **somente** quando todas as plataformas do jogo cruzarem entre si de verdade. Na dúvida use `"partial"` — o build só dá o selo TRIO para `full`, e "parcial" na prática quase sempre significa "PC + Xbox", que não serve pro trio. Erros já pegos assim: Deep Rock Galactic, TMNT Shredder's Revenge, Monster Hunter Rise, Gunfire Reborn, Trine 4, Minecraft (Java x Bedrock), Baldur's Gate 3 (crossplay listado como total mas na verdade só existe cross-*progressão*, não crossplay).
4. **`setupRecipe` é o campo mais valioso.** Escreva instruções acionáveis: qual versão cada pessoa compra, precisa de conta EA/Ubisoft, precisa de PS Plus ou NSO, como sai o convite, tem Friend's Pass, quantos Joy-Con. Genérico não serve.
5. **Não duplique.** Compare títulos normalizados antes de inserir.
6. **Não apague jogos** sem o usuário pedir. Marque em `notes`.
7. **`platforms` só aceita** `steamdeck`, `ps5`, `switch1`, `switch2`, `mac`, `ios`.
8. **Textos em português do Brasil**, títulos de jogos no original.
9. **Nunca invente URL.** IDs de "concept" da PS Store e IDs de vídeo do YouTube gerados de cabeça apontam para o jogo errado — isso já aconteceu neste catálogo. O build descarta esses dois tipos de link a menos que a URL termine com `#verificado`, e o site gera um link de **busca** na loja no lugar. Só use link direto de Steam (`/app/<id>/`) e eShop quando você **abriu a página** e confirmou o título.
10. **Não crie contradição interna.** Se você mudar `crossplay`, atualize `crossplayDetail` e `setupRecipe` junto. Um card dizendo "Crossplay total" logo acima de "não há confirmação de crossplay" destrói a confiança no catálogo inteiro.

## Referências

- `references/fontes.md` — onde procurar cada tipo de informação
- `docs/05-SCHEMA-DADOS.md` — schema completo dos campos
