# Como manter o catálogo atualizado

## Jeito rápido — pedir pro Claude

Abra uma sessão do Claude nesta pasta e diga:

> **roda o game-radar**

A skill `game-radar` (em `skills/game-radar/`) faz a varredura completa: lançamentos novos, jogos que saíram do "em breve", mudanças de crossplay, promoções nas suas listas do Deku Deals — e atualiza o `data/games.json`, regera o site e mostra um resumo do que mudou.

Variações úteis:

| O que dizer | O que acontece |
|---|---|
| `roda o game-radar` | varredura completa |
| `game-radar só promoções` | só atualiza preços e ofertas |
| `game-radar só lançamentos` | só o radar de datas e jogos novos |
| `game-radar: pesquisa <nome do jogo>` | pesquisa um jogo específico e adiciona |
| `game-radar: confirma os "a confirmar"` | tenta resolver os campos marcados como desconhecidos |

## Jeito manual

```bash
# 1. edite data/games.json
# 2. valide e regere
python3 scripts/render.py

# 3. veja localmente
open index.html          # macOS

# 4. publique
git add -A
git commit -m "catálogo: <o que mudou>"
git push
```

O GitHub Pages atualiza sozinho em ~1 minuto depois do push.

## Recorrência recomendada

- **Toda semana** — promoções (as ofertas do eShop giram rápido; várias da lista atual acabam em poucos dias).
- **Todo mês** — lançamentos e radar.
- **Depois de cada Nintendo Direct / State of Play / Steam Next Fest** — vale rodar a varredura completa, é quando aparece coisa nova.

Para automatizar de verdade, dá pra criar uma tarefa agendada no Claude ("toda segunda de manhã, roda o game-radar e me manda o resumo").

## Sobre as listas do Deku Deals

O Deku Deals **não tem API pública** (o pedido existe no feedback deles, mas continua em aberto). A integração aqui funciona lendo as suas duas listas públicas:

- wishlist: `https://www.dekudeals.com/wishlist/pnv6wktrp4`
- coleção: `https://www.dekudeals.com/collection/pnv6wktrp4`

Enquanto elas estiverem públicas, o game-radar consegue ler preço, desconto, data de fim da promoção e "menor preço histórico" direto de lá, e cruzar com o catálogo. A coleção é paginada — a skill percorre todas as páginas.

Se um dia você tornar as listas privadas, a varredura de promoções para de funcionar e vai precisar cair pra consulta direta na Steam/eShop.

## Se o build reclamar

`render.py` sai com erro e lista os problemas quando falta campo obrigatório ou há `id` duplicado. Corrija o JSON e rode de novo. Para gerar mesmo assim (não recomendado): `python3 scripts/render.py --force`.
