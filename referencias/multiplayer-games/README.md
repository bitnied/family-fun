# 🎮 Multiplayer Games

Catálogo pessoal de jogos **cooperativos (3–4 jogadores)** e **party games (5+ pessoas)**, filtrado pelo meu hardware real e mantido atualizado ao longo do tempo.

**➡️ Site:** https://SEU_USUARIO.github.io/multiplayer-games/ — *(ative o Pages: veja [docs/06-PUBLICAR-NO-GITHUB.md](docs/06-PUBLICAR-NO-GITHUB.md))*

---

## Por que este projeto existe

Dois problemas concretos, dois focos:

**1. Coop para 3 pessoas em devices diferentes.**
Eu jogo no Steam Deck, um amigo no Switch 2, outro no PS5 — mas o trio pode ser em qualquer combinação de 3+ dos meus aparelhos (Steam Deck, PS5, Switch, MacBook, iPhone/iPad). A pergunta que importa não é "esse jogo é bom?", é **"esse jogo tem crossplay que cobre esses aparelhos, e como a gente entra na mesma sala?"**. O catálogo responde isso com o selo **TRIO** e um campo de receita de setup em cada ficha.

**2. Party game para 5 ou mais pessoas na mesma sala.**
A Switch é o único aparelho onde eu conecto 5+ controles sem dor de cabeça (Joy-Con avulso na horizontal conta como um controle). O selo **5+** marca os jogos que realmente suportam isso — muitos anunciam "8 jogadores" mas só 4 no sofá. Também entram os jogos em que o celular vira controle, que resolvem grupo grande sem comprar hardware.

## Meu setup

| Aparelho | Observação |
|---|---|
| Steam Deck | biblioteca Steam, roda a maior parte do que é PC |
| PlayStation 5 | |
| Nintendo Switch 1 | |
| Nintendo Switch 2 | **prioridade para party 5+** (mais controles fáceis) |
| MacBook Air M4 · 24 GB | roda bem jogo nativo Apple Silicon |
| MacBook Pro 2019 (15") · 16 GB | Intel — o gargalo de desempenho do grupo, só jogo leve |
| 3 iPhones + 1 iPad mini | controles de Jackbox/Sunderfolk, e jogos mobile |

Xbox, PC desktop e VR estão fora do escopo de propósito.

## Como usar o site

- **Abas no topo** — atalhos para os dois focos e para promoções/radar de lançamentos.
- **Filtros na lateral** (no celular: botão *Filtros*) — plataforma, crossplay, coop na história, peso no Steam Deck e nos dois Macs (Air M4 e o gargalo, o 2019), situação (tenho / wishlist / promoção / lançado).
- **"Detalhes e setup"** em cada card abre a receita concreta de como colocar o grupo pra jogar.
- **Os filtros vão pra URL.** Deixe do jeito que você quer e salve o link nos favoritos — ex.: `#m=trio&own=1` = "o que eu já tenho e funciona com o trio hoje".

## Estrutura do repositório

```
data/games.json          fonte de verdade — todo o catálogo
data/raw/                pesquisa bruta original + listas do Deku Deals
scripts/render.py        gera index.html a partir do games.json
scripts/template.html    HTML/CSS/JS do site (com placeholder __DATA__)
scripts/vocab.py         normalização de gêneros e vibes para PT-BR
index.html               site publicado (gerado — não editar à mão)
skills/game-radar/       skill do Claude que varre a internet e atualiza o catálogo
docs/                    guias de setup, schema, manutenção e publicação
```

## Atualizando

```bash
# 1. edite ou acrescente jogos em data/games.json
# 2. regere o site
python3 scripts/render.py
# 3. publique
git add -A && git commit -m "catálogo: novos jogos" && git push
```

O `render.py` valida o JSON, recalcula os campos derivados (`trioReady`, `localBig`, contagens) e normaliza os gêneros/vibes — então basta preencher os campos factuais.

Ou simplesmente peça ao Claude: **"roda o game-radar"**. Veja [`docs/04-COMO-ATUALIZAR.md`](docs/04-COMO-ATUALIZAR.md).

## Precisão dos dados

Número de jogadores e crossplay mudam com patches, e várias fichas de loja mentem. Três defesas contra isso:

1. Onde a informação não foi confirmada, o campo aparece como **"a confirmar"** em vez de um chute.
2. Cada jogo tem um estado de **verificação**. Selo **TRIO** sólido = crossplay conferido em fonte primária. **TRIO ?** tracejado = indício forte, mas não conferido. **TALVEZ** = está nas três plataformas mas o crossplay é parcial ou desconhecido. O filtro *"Só dados verificados"* esconde o resto.
3. Links diretos de PS Store e YouTube são descartados no build (IDs gerados por pesquisa automática apontavam para jogos errados) — no lugar, o site gera links de **busca** na loja, que nunca erram.

Erros reais já corrigidos assim: Monster Hunter Rise não tem crossplay nenhum; o crossplay do TMNT Shredder's Revenge é só PC+Xbox; a versão de Switch 1 do Apex Legends foi desligada em 04/08/2026; no Minecraft, a edição Java (Steam Deck/Mac) não conecta com a Bedrock (consoles).

**Ainda assim: confirme na loja antes de comprar.**

Fontes: [Deku Deals](https://www.dekudeals.com/) (wishlist e coleção públicas), Steam, Nintendo eShop, PlayStation Store, Co-Optimus, ProtonDB e sites de notícias.
