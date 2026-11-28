# Family Fun

[Abra o Family Fun](https://bitnied.github.io/family-fun/). O site reúne filmes, séries, videogames, Audible e Kindle. Os filtros de companhia, tempo e crítica ajudam a escolher pelo celular.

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
python3 -m http.server 8000 --directory dist
```

Abra http://localhost:8000. O build usa a biblioteca padrão do Python 3 e gera o site a partir dos arquivos versionados. Em GitHub Pages, o workflow roda a cada push para `main`. As instruções de curadoria e manutenção ficam no [guia do projeto](AGENTS.md).

A arte de abertura está em [web/assets/noite-em-familia.jpg](web/assets/noite-em-familia.jpg). Foi gerada com ImageGen com o seguinte prompt.

> Decorative raster asset for Family Fun, landscape 3:2 editorial product photography. A playful home movie-and-game night still life: white popcorn in a red striped paper carton and a generic deep periwinkle game controller, on a vivid but dark indigo-blue studio set under cool ultramarine and lavender lights. Cluster objects on the right half, allow some popcorn kernels scattered in the air, deep rich navy shadows, sleek and tactile, authentic paper, smooth plastic. Dramatic directional lighting, creative premium magazine composition. Dark navy left half fading into shadow for overlay. No people, no logos, no words, no letters, no borders, no interface.
