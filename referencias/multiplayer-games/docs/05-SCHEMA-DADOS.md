# Schema de `data/games.json`

Arquivo único, fonte de verdade. O `scripts/render.py` lê, valida, recalcula os campos derivados e gera o `index.html`.

```jsonc
{
  "generatedAt": "2026-08-26",
  "schemaVersion": 2,
  "devices":  { ... },      // rótulos dos meus aparelhos
  "sources":  { ... },      // URLs das listas do Deku Deals
  "counts":   { ... },      // recalculado pelo render.py
  "games":    [ ... ]
}
```

## Campos de um jogo

### Identificação
| Campo | Tipo | Nota |
|---|---|---|
| `id` | string | slug único, ex. `big-walk`. Não repetir. |
| `title` | string | título oficial, em inglês |
| `focus` | `"coop"` \| `"party"` \| `"both"` | qual dos meus dois focos ele atende |
| `genre` | string[] | normalizado por `scripts/vocab.py` — pode escrever em inglês |
| `vibe` | string[] | idem |

### Jogadores — o coração do catálogo
| Campo | Tipo | Nota |
|---|---|---|
| `playersMin` / `playersMax` | int | total suportado, contando online |
| `localMax` | int | **jogadores na MESMA SALA, em um console só.** O campo mais importante e o mais errado nas fichas de loja. `0` = só online. |
| `controllersNeeded` | int | controles físicos para o `localMax`. `1` quando é passa-o-controle ou celular. |
| `phoneController` | bool | dá pra usar celular/tablet como controle (Jackbox, Sunderfolk…) |
| `coopPlayers` | string | faixa do modo coop, ex. `"1-4"` |
| `coopSweetSpot` | int\|null | número ideal de jogadores |
| `storyCoop` | `"full"` \| `"partial"` \| `"none"` \| `"unknown"` | dá pra jogar a campanha/história em coop |

### Multiplayer e crossplay
| Campo | Tipo | Nota |
|---|---|---|
| `multiplayerModes` | string[] | `online`, `local-couch`, `split-screen`, `lan`, `phone`, `remote-play` |
| `onlineOnly` | bool | não tem modo local nenhum |
| `crossplay` | `"full"` \| `"partial"` \| `"none"` \| `"unknown"` | **use `unknown` em vez de chutar** |
| `crossplayDetail` | string | uma frase dizendo *quais* plataformas cruzam com quais |
| `friendsPass` | bool | uma compra libera amigos (Split Fiction, It Takes Two) |

### Plataformas e desempenho
| Campo | Tipo | Nota |
|---|---|---|
| `platforms` | string[] | **apenas** `steamdeck`, `ps5`, `switch1`, `switch2`, `mac`, `ios`. Xbox/PC-desktop/VR ficam fora de propósito. |
| `steamDeck` | `verified` \| `playable` \| `unsupported` \| `untested` \| `n/a` | status oficial da Valve |
| `weightDeck` | `leve` \| `média` \| `pesada` \| `n/a` | quanto pesa no Deck |
| `weightMacAir` | `leve` \| `média` \| `pesada` \| `não roda` \| `n/a` | MacBook Air M4 24 GB |
| `weightMac2019` | idem | MacBook Pro 2019 15" 16 GB — **o gargalo real do catálogo**, Intel + placa de vídeo integrada |
| `macNote` | string | tem build nativa? precisa de Whisky/CrossOver/GPTK? |

### Lançamento, situação e conteúdo
| Campo | Tipo | Nota |
|---|---|---|
| `released` | bool | |
| `releaseDate` | string | `YYYY-MM-DD`, `YYYY-MM`, `2026 Q4`, `2027` ou `TBA` |
| `setupRecipe` | string | **o campo mais valioso.** Instruções concretas: qual versão cada um compra, precisa de conta de publisher, como convidar, precisa de PS Plus/NSO, quantos Joy-Con. |
| `notes` | string | qualquer coisa útil |
| `owned` | bool | está na minha coleção do Deku Deals |
| `wishlist` | bool | está na minha wishlist |
| `deal` | objeto\|null | `{msrp, price, discount, saleEnds, lowestEver, source, store}` |
| `links` | objeto | `steam`, `eshop`, `psn`, `official`, `youtube` — URLs completas. **Links de PS Store e YouTube são descartados no build** a menos que terminem com `#verificado`: IDs de "concept" da PSN e IDs de vídeo do YouTube gerados por pesquisa automática apontavam para jogos errados. Sem link direto, o site gera um link de **busca** na loja, que nunca erra. |
| `verified` | bool | **Um humano/fonte primária confirmou os dados críticos** (crossplay, nº de jogadores). Muda o selo TRIO de tracejado para sólido. |
| `verifiedNote` | string | O que foi confirmado e onde |
| `metacritic` | objeto | `{criticScore, criticCount, userScore, userCount, url}`. `criticScore` 0–100, `userScore` 0–10. Qualquer campo pode ser `null` quando não encontrado. `url` só sobrevive ao build se apontar para `metacritic.com` — caso contrário o site gera um link de busca. |
| `coopMainMode` | bool | o coop é o **motivo de ser** do jogo, não um modo bolado depois (ex.: `true` em It Takes Two, `false` em Baldur's Gate 3 ou Monster Hunter, que são primariamente solo/PvP com coop anexado). Controla a tag **"Coop principal"** em `vibe`. Default calculado por `render.py`, mas pode ser setado à mão no JSON. |

### Campos derivados — **não edite à mão**
Recalculados pelo `render.py` a cada build:

| Campo | Significa |
|---|---|
| `hasDeck` / `hasPS5` / `hasSwitch` / `hasMac` / `hasIOS` | está na plataforma |
| `localBig` | 5+ na mesma sala, ou celular como controle com 5+ |
| `deviceGroupsCovered` | lista dos meus 5 grupos de aparelho que o jogo cobre: `steamdeck`, `ps5`, `switch` (1 ou 2), `mac`, `ios`. Base do cálculo de trio. |
| `trioReady` | cobre **3+ dos 5 grupos de aparelho** (Steam Deck, PS5, Switch, Mac, iPhone/iPad — não precisa mais ser especificamente Deck+PS5+Switch) **e** `crossplay == "full"` → selo **TRIO** |
| `trioMaybe` | cobre 3+ grupos, mas crossplay é `partial` ou `unknown` → selo **TALVEZ** |
| `trioCrossplay` | `trioReady` ou `trioMaybe` |
| `trioConfidence` | `alta` (trioReady + verified) · `media` (trioReady) · `baixa` (trioMaybe) |

**Por que `partial` não vira TRIO:** na prática, "crossplay parcial" quase sempre quer dizer **PC + Xbox** — exatamente o recorte que não serve para Steam Deck + PS5 + Switch. Deep Rock Galactic e TMNT: Shredder's Revenge são os exemplos clássicos.

**Por que Mac/iPhone/iPad contam agora:** o filtro de trio original só olhava Deck+PS5+Switch. Como o dono também tem MacBook Air M4, MacBook Pro 2019 e iPhones/iPad mini, qualquer combinação de 3 desses 5 grupos com crossplay total serve — o filtro de "3 amigos em aparelhos diferentes" na sidebar reflete isso.

## Adicionando um jogo — mínimo viável

```json
{
  "id": "nome-do-jogo",
  "title": "Nome do Jogo",
  "focus": "coop",
  "genre": ["Aventura"],
  "vibe": ["Chill"],
  "playersMin": 1, "playersMax": 4, "localMax": 0,
  "controllersNeeded": 0, "phoneController": false,
  "coopPlayers": "1-4", "coopSweetSpot": 3,
  "storyCoop": "full",
  "multiplayerModes": ["online"],
  "onlineOnly": true,
  "crossplay": "unknown",
  "crossplayDetail": "",
  "platforms": ["steamdeck", "ps5", "switch2"],
  "steamDeck": "untested",
  "weightDeck": "média", "weightMacAir": "não roda", "weightMac2019": "não roda",
  "macNote": "",
  "released": false, "releaseDate": "2027",
  "setupRecipe": "A confirmar — plataformas anunciadas mas crossplay ainda não.",
  "friendsPass": false,
  "notes": "",
  "links": { "steam": "https://..." },
  "owned": false, "wishlist": false, "deal": null,
  "verified": false, "verifiedNote": ""
}
```

Depois: `python3 scripts/render.py`. Ele reclama se faltar campo obrigatório ou se o `id` repetir.

## Regra de honestidade

Se você não confirmou, escreva `unknown` / `"a confirmar"`. Um catálogo com lacunas assumidas é útil; um catálogo com chutes que parecem fatos faz você comprar o jogo errado.
