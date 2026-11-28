# Visão geral do projeto

## O problema

Existem listas de "melhores jogos coop" às centenas. Nenhuma responde às duas perguntas que realmente decidem se a noite acontece:

1. **"Esse jogo tem crossplay entre exatamente Steam Deck, PS5 e Switch — e como a gente entra na mesma sala?"**
2. **"Quantas pessoas cabem NA MESMA SALA, num console só?"**

Este catálogo é construído inteiramente em torno dessas duas perguntas.

## As duas respostas, viradas em selo

**🎯 TRIO** — o jogo existe nas três plataformas *e* o crossplay cobre as três. Calculado automaticamente a partir de `platforms` + `crossplay`, não escrito à mão. Cada ficha tem um campo **Como fazer funcionar** com a receita concreta: qual versão cada um compra, se precisa de conta de publisher, se precisa de PS Plus ou Nintendo Switch Online, como sai o convite.

**🛋️ 5+** — o jogo suporta 5 ou mais jogadores **na mesma sala**, seja com controles (prioridade Switch, onde Joy-Con avulso vira controle) ou com celular como controle (Jackbox, Sunderfolk, Keep Talking). Vários jogos famosos que "todo mundo acha" que servem foram deliberadamente marcados como 4 no sofá, porque é a verdade.

## Como o catálogo foi montado

- Pesquisa dirigida em quatro frentes paralelas: coop online com crossplay, coop de campanha, party 5+, e lançamentos 2026/2027.
- Cruzamento com a **wishlist** e a **coleção** do Deku Deals — para marcar o que já é seu, o que está na mira e o que está em promoção agora.
- Curadoria manual dos jogos do seu acervo que atendem aos dois focos e não apareceram na pesquisa automática.
- Cada afirmação de crossplay e de número de jogadores foi verificada em fonte primária quando possível; onde não deu, o campo ficou como **"a confirmar"** em vez de virar chute.

## Arquitetura

```
data/games.json  ──►  scripts/render.py  ──►  index.html  ──►  GitHub Pages
       ▲                     │
       │                     ├── scripts/vocab.py     (normaliza gêneros/vibes p/ PT-BR)
       │                     └── scripts/template.html (HTML/CSS/JS)
       │
skills/game-radar (Claude varre a internet e escreve aqui)
```

Um arquivo de dados, um script de build, um HTML estático com os dados embutidos. Sem servidor, sem banco, sem dependência — abre por `file://` e por GitHub Pages igual.

Os dados ficam embutidos no `index.html` de propósito: assim o arquivo funciona sozinho, inclusive baixado e aberto direto no celular sem internet.

## Documentos

- [`01-MEU-SETUP.md`](01-MEU-SETUP.md) — hardware, quantos controles dá pra ligar, o que roda onde
- [`02-GUIA-CROSSPLAY-TRIO.md`](02-GUIA-CROSSPLAY-TRIO.md) — como fazer o trio funcionar, e as pegadinhas
- [`03-GUIA-PARTY-5-MAIS.md`](03-GUIA-PARTY-5-MAIS.md) — as três rotas para grupo grande
- [`04-COMO-ATUALIZAR.md`](04-COMO-ATUALIZAR.md) — manutenção e a skill game-radar
- [`05-SCHEMA-DADOS.md`](05-SCHEMA-DADOS.md) — schema completo do games.json
