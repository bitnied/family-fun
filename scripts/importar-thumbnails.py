"""Importa thumbnails (pôsteres e capas) para filmes, séries e jogos do Family Fun.

Execute após `python3 scripts/build.py`:
  python3 scripts/importar-thumbnails.py

Por padrão consulta apenas títulos ainda sem thumbnail em dados/thumbnails.json.
Use `--todos` para reconsultar tudo, `--filmes` ou `--jogos` para filtrar uma seção,
e `--limite N` para testar com poucos itens.
"""
import argparse
import hashlib
import json
import re
import runpy
import tempfile
import time
from datetime import datetime
from difflib import SequenceMatcher
from html import unescape
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

RAIZ = Path(__file__).resolve().parents[1]
DESTINO = RAIZ / "dados/thumbnails.json"
BUILD = runpy.run_path(str(RAIZ / "scripts/build.py"))
chave = BUILD["chave"]

USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)
CACHE_DIR = Path(tempfile.gettempdir()) / "family-fun-thumbnails-cache"


def requisitar(url, *, as_json=False, timeout=15, cache_key=None):
    """Baixa texto ou JSON com cache temporário local."""
    CACHE_DIR.mkdir(exist_ok=True)
    arquivo_cache = None
    if cache_key:
        h = hashlib.sha256(cache_key.encode("utf-8")).hexdigest()
        arquivo_cache = CACHE_DIR / f"{h}.{'json' if as_json else 'txt'}"
        if arquivo_cache.exists():
            conteudo = arquivo_cache.read_text(encoding="utf-8")
            return json.loads(conteudo) if as_json else conteudo

    req = Request(url, headers={"User-Agent": USER_AGENT, "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8"})
    with urlopen(req, timeout=timeout) as resp:
        conteudo = resp.read().decode("utf-8", errors="ignore")
    if arquivo_cache:
        arquivo_cache.write_text(conteudo, encoding="utf-8")
    return json.loads(conteudo) if as_json else conteudo


def similaridade(a, b):
    ca, cb = chave(a), chave(b)
    if not ca or not cb:
        return 0.0
    if ca == cb:
        return 1.0
    return SequenceMatcher(None, ca, cb).ratio()


def limpar_titulo_obra(titulo):
    """Remove sufixos de temporada/parte para melhorar a busca de pôster."""
    return re.sub(r"\s*[—–-]\s*Temporada\s+\d+.*$", "", titulo, flags=re.I).strip()


def otimizar_imdb_url(url, largura=240):
    """Ajusta URL da Amazon/IMDb para miniatura leve e nítida."""
    if not url or "media-amazon.com" not in url:
        return url
    # Substitui sufixo _V1_...jpg por versão redimensionada
    return re.sub(r"\._V1_.*(\.[a-zA-Z]+)$", f"._V1_QL75_UX{largura}_\\1", url)


def extrair_og_image(html):
    for padrao in (
        r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']',
        r'<meta[^>]+name=["\']twitter:image["\'][^>]+content=["\']([^"\']+)["\']',
    ):
        m = re.search(padrao, html, flags=re.I)
        if m:
            url = unescape(m.group(1)).strip()
            if url.startswith("https://"):
                return url
    return None


def extrair_h1_deku(html):
    m = re.search(r'<h1[^>]*class=["\'][^"\']*item-title[^"\']*["\'][^>]*>(.*?)</h1>', html, flags=re.I | re.S)
    if not m:
        return ""
    return unescape(re.sub(r"<[^>]+>", "", m.group(1))).strip()


# ---------- Busca de pôsteres para Filmes e Séries ----------

def imdb_sugestao(consulta, data):
    q = quote(consulta.strip().lower())
    url = f"https://v3.sg.media-imdb.com/suggestion/x/{q}.json"
    return requisitar(url, as_json=True, cache_key=f"imdb:{data}:{consulta}")


def buscar_poster_filme(filme, data):
    # 1. ID direto do IMDb (notaFonte) — correspondência exata
    nota_fonte = filme.get("notaFonte") or ""
    if m := re.search(r"(tt\d{6,10})", nota_fonte):
        tt = m.group(1)
        try:
            res = imdb_sugestao(tt, data)
            for item in res.get("d", []):
                img = (item.get("i") or {}).get("imageUrl")
                if item.get("id") == tt and img:
                    return {"url": otimizar_imdb_url(img), "fonte": "IMDb", "data": data}
        except (HTTPError, URLError, TimeoutError, ValueError, KeyError):
            pass

    # 2. Busca por título (inglês primeiro, depois português) no IMDb
    ano = int(filme["ano"]) if str(filme.get("ano", "")).isdigit() else None
    candidatos_titulo = []
    if filme.get("tituloIngles"):
        candidatos_titulo.append(limpar_titulo_obra(filme["tituloIngles"]))
    candidatos_titulo.append(limpar_titulo_obra(filme["titulo"]))
    candidatos_titulo = list(dict.fromkeys(t for t in candidatos_titulo if t))

    for titulo in candidatos_titulo:
        consulta = f"{titulo} {ano}" if ano else titulo
        try:
            res = imdb_sugestao(consulta, data)
            melhor = None
            melhor_score = 0.0
            for item in res.get("d", []):
                img = (item.get("i") or {}).get("imageUrl")
                if not img or not str(item.get("id", "")).startswith("tt"):
                    continue
                sim = max(similaridade(titulo, item.get("l", "")), similaridade(filme["titulo"], item.get("l", "")))
                item_ano = item.get("y")
                if ano and item_ano and abs(int(item_ano) - ano) > 2:
                    continue
                bonus = 0.15 if (ano and item_ano and int(item_ano) == ano) else 0.0
                if sim + bonus > melhor_score and sim >= 0.72:
                    melhor_score = sim + bonus
                    melhor = img
            if melhor:
                return {"url": otimizar_imdb_url(melhor), "fonte": "IMDb", "data": data}
        except (HTTPError, URLError, TimeoutError, ValueError, KeyError):
            pass

    # 3. TVMaze para séries
    if filme.get("tipo") == "serie":
        for titulo in candidatos_titulo:
            try:
                url = "https://api.tvmaze.com/singlesearch/shows?" + urlencode({"q": titulo})
                res = requisitar(url, as_json=True, cache_key=f"tvmaze:{data}:{titulo}")
                img = (res.get("image") or {}).get("medium") or (res.get("image") or {}).get("original")
                if img and similaridade(titulo, res.get("name", "")) >= 0.7:
                    return {"url": img.replace("http://", "https://"), "fonte": "TVMaze", "data": data}
            except (HTTPError, URLError, TimeoutError, ValueError, KeyError):
                pass

    # 4. iTunes Search API (filmes)
    for titulo in candidatos_titulo:
        try:
            params = urlencode({"term": titulo, "media": "movie", "country": "br", "limit": 5})
            res = requisitar(f"https://itunes.apple.com/search?{params}", as_json=True, cache_key=f"itunes-m:{data}:{titulo}")
            for item in res.get("results", []):
                img = item.get("artworkUrl100")
                if not img:
                    continue
                nome = item.get("trackName", "")
                item_ano = int(item["releaseDate"][:4]) if item.get("releaseDate") else None
                if ano and item_ano and abs(item_ano - ano) > 2:
                    continue
                if similaridade(titulo, nome) >= 0.75:
                    return {"url": img.replace("100x100bb", "300x450bb"), "fonte": "iTunes", "data": data}
        except (HTTPError, URLError, TimeoutError, ValueError, KeyError):
            pass

    # 5. JustWatch og:image (se a fonte do catálogo for JustWatch)
    fonte = filme.get("fonte") or ""
    if "justwatch.com" in fonte:
        try:
            html = requisitar(fonte, cache_key=f"jw:{data}:{fonte}")
            img = extrair_og_image(html)
            if img and "justwatch" not in img.lower().split("/")[-1]:
                return {"url": img, "fonte": "JustWatch", "data": data}
        except (HTTPError, URLError, TimeoutError, ValueError):
            pass

    return None


WIKI_USER_AGENT = "FamilyFunCatalog/1.0 (https://bitnied.github.io/family-fun/)"


def candidatos_titulo_jogo(titulo):
    """Gera variações limpas do título removendo sufixos de edição/plataforma."""
    variantes = [titulo]
    sem_edicao = re.sub(r"\s*[—–-]\s*Nintendo Switch 2 Edition.*$", "", titulo, flags=re.I).strip()
    variantes.append(sem_edicao)
    variantes.append(re.sub(r"\s*\+\s*.*$", "", sem_edicao).strip())
    variantes.append(re.sub(r"\s*\([^)]*\)\s*$", "", sem_edicao).strip())
    variantes.append(
        re.sub(
            r"\s*:\s*(Couch Edition|Enhanced Edition|Noite de Jogos|Definitive Edition|Deluxe).*$",
            "",
            sem_edicao,
            flags=re.I,
        ).strip()
    )
    variantes.append(re.sub(r"^The Dark Pictures Anthology:\s*", "", sem_edicao, flags=re.I).strip())
    variantes.append(re.sub(r"\s+(Deluxe|HD|Plus)\b.*$", "", sem_edicao, flags=re.I).strip())
    return list(dict.fromkeys(v for v in variantes if len(v) >= 3))


def buscar_wikipedia(titulo, data, *, lang="en", contexto="video game"):
    """Usa a API de busca do MediaWiki para encontrar thumbnail com alta taxa de acerto."""
    consulta = f"{titulo} {contexto}".strip()
    params = urlencode({
        "action": "query",
        "generator": "search",
        "gsrsearch": consulta,
        "gsrlimit": 5,
        "prop": "pageimages",
        "piprop": "thumbnail",
        "pithumbsize": 320,
        "format": "json",
    })
    url = f"https://{lang}.wikipedia.org/w/api.php?{params}"
    req = Request(url, headers={"User-Agent": WIKI_USER_AGENT})
    with urlopen(req, timeout=15) as resp:
        res = json.loads(resp.read().decode("utf-8", errors="ignore"))
    paginas = list((res.get("query") or {}).get("pages", {}).values())
    paginas.sort(key=lambda p: p.get("index", 99))
    alvo_c = chave(titulo)
    melhor = None
    melhor_score = 0.0
    for p in paginas:
        thumb = (p.get("thumbnail") or {}).get("source")
        if not thumb or not thumb.startswith("https://"):
            continue
        nome_pagina = re.sub(r"\s*\([^)]*\)\s*$", "", p.get("title", "")).strip()
        pc = chave(nome_pagina)
        sim = similaridade(titulo, nome_pagina)
        if pc and (pc.startswith(alvo_c) or alvo_c.startswith(pc)):
            sim = max(sim, 0.85)
        if sim > melhor_score and sim >= 0.62:
            melhor_score = sim
            melhor = thumb
    return melhor


# ---------- Busca de capas para Videogames ----------

def buscar_capa_jogo(jogo, indice_deku, ids_extras, data):
    titulo = jogo["titulo"]
    candidatos = candidatos_titulo_jogo(titulo)

    # 1. Deku Deals (página do item -> og:image, validando o título)
    urls_deku = []
    if jogo.get("deku"):
        urls_deku.append(jogo["deku"])
    for k in [jogo["id"], *ids_extras, chave(titulo)]:
        if k in indice_deku:
            urls_deku.append(indice_deku[k])
    urls_deku.append(f"https://www.dekudeals.com/items/{jogo['id']}")
    urls_deku = list(dict.fromkeys(urls_deku))

    for url in urls_deku[:2]:
        try:
            html = requisitar(url, cache_key=f"deku:{data}:{url}")
            h1 = extrair_h1_deku(html)
            if h1 and similaridade(h1, titulo) >= 0.75:
                img = extrair_og_image(html)
                if img:
                    return {"url": img, "fonte": "Deku Deals", "data": data}
        except (HTTPError, URLError, TimeoutError, ValueError):
            pass

    # 2. Steam Store Search API (testa título completo e variações sem sufixo de edição)
    for termo in candidatos[:3]:
        try:
            params = urlencode({"term": termo, "l": "english", "cc": "US"})
            res = requisitar(
                f"https://store.steampowered.com/api/storesearch/?{params}",
                as_json=True,
                cache_key=f"steam:{data}:{termo}",
            )
            tc = chave(termo)
            melhor = None
            melhor_sim = 0.0
            for item in res.get("items", []):
                nome = item.get("name", "")
                nc = chave(nome)
                sim = similaridade(termo, nome)
                if tc and nc and (nc.startswith(tc) or tc.startswith(nc)):
                    sim = max(sim, 0.85)
                if sim > melhor_sim and sim >= 0.78:
                    melhor_sim = sim
                    appid = item.get("id")
                    melhor = (
                        f"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/{appid}/header.jpg"
                        if appid
                        else item.get("tiny_image")
                    )
            if melhor:
                return {"url": melhor, "fonte": "Steam", "data": data}
        except (HTTPError, URLError, TimeoutError, ValueError, KeyError):
            pass

    # 3. Página oficial da loja cadastrada nos modos (Nintendo, PlayStation, Netflix, Epic)
    fontes_loja = list(dict.fromkeys(
        m.get("fonte", "") for m in jogo.get("modos", [])
        if any(dom in (m.get("fonte") or "") for dom in ("nintendo.com", "store.playstation.com", "netflix.com", "epicgames.com"))
        and "/search" not in (m.get("fonte") or "")
    ))
    for url_loja in fontes_loja[:2]:
        try:
            html = requisitar(url_loja, cache_key=f"loja:{data}:{url_loja}")
            img = extrair_og_image(html)
            if img and not any(generico in img.lower() for generico in ("nintendo-logo", "default", "og-image-default")):
                nome_loja = "Nintendo" if "nintendo.com" in url_loja else "PlayStation" if "playstation.com" in url_loja else "Netflix" if "netflix.com" in url_loja else "Loja oficial"
                return {"url": img, "fonte": nome_loja, "data": data}
        except (HTTPError, URLError, TimeoutError, ValueError):
            pass

    # 4. iTunes App Store (útil para Apple Arcade / Netflix Games / mobile)
    for termo in candidatos[:2]:
        try:
            params = urlencode({"term": termo, "media": "software", "country": "br", "limit": 5})
            res = requisitar(
                f"https://itunes.apple.com/search?{params}",
                as_json=True,
                cache_key=f"itunes-g:{data}:{termo}",
            )
            tc = chave(termo)
            for item in res.get("results", []):
                img = item.get("artworkUrl512") or item.get("artworkUrl100")
                nome = item.get("trackName", "")
                nc = chave(nome)
                sim = similaridade(termo, nome)
                if tc and nc and (nc.startswith(tc) or tc.startswith(nc)):
                    sim = max(sim, 0.82)
                if img and sim >= 0.78:
                    return {"url": img.replace("100x100bb", "256x256bb").replace("512x512bb", "256x256bb"), "fonte": "App Store", "data": data}
        except (HTTPError, URLError, TimeoutError, ValueError, KeyError):
            pass

    # 5. Wikipedia Search API (excelente para exclusivos Nintendo, Minecraft, Rocket League, etc.)
    for termo in candidatos:
        for contexto in ("video game", ""):
            try:
                thumb = buscar_wikipedia(termo, data, lang="en", contexto=contexto)
                if thumb:
                    return {"url": thumb, "fonte": "Wikipedia", "data": data}
            except (HTTPError, URLError, TimeoutError, ValueError, KeyError):
                pass

    return None


def salvar(estado):
    tmp = DESTINO.with_suffix(".tmp")
    tmp.write_text(json.dumps(estado, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(DESTINO)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--todos", action="store_true", help="Reconsultar todos os itens, mesmo os que já têm thumbnail.")
    parser.add_argument("--filmes", action="store_true", help="Consultar apenas filmes e séries.")
    parser.add_argument("--jogos", action="store_true", help="Consultar apenas videogames.")
    parser.add_argument("--limite", type=int, default=0, help="Limitar a quantidade de itens consultados por seção.")
    parser.add_argument("--pausa", type=float, default=0.35, help="Pausa em segundos entre consultas (padrão: 0.35).")
    args = parser.parse_args()

    caminho_catalogo = RAIZ / "dist/catalogo.json"
    if not caminho_catalogo.exists():
        raise SystemExit("Execute `python3 scripts/build.py` antes de importar thumbnails.")

    catalogo = json.loads(caminho_catalogo.read_text(encoding="utf-8"))
    editorial_jogos = json.loads((RAIZ / "dados/jogos.json").read_text(encoding="utf-8")).get("fichas", {})

    indice_deku = {}
    for nome in ("collection", "wishlist"):
        p = RAIZ / f"dados/deku/{nome}.json"
        if p.exists():
            for item in json.loads(p.read_text(encoding="utf-8")).get("items", []):
                indice_deku[chave(item["name"])] = item["link"]
                indice_deku[item["link"].rstrip("/").split("/")[-1]] = item["link"]

    anterior = (
        json.loads(DESTINO.read_text(encoding="utf-8"))
        if DESTINO.exists()
        else {"consultadoEm": None, "filmes": {}, "jogos": {}, "pendencias": []}
    )
    filmes_map = dict(anterior.get("filmes", {}))
    jogos_map = dict(anterior.get("jogos", {}))
    data = datetime.now(ZoneInfo("America/Sao_Paulo")).date().isoformat()
    pendencias = []

    fazer_filmes = args.filmes or not args.jogos
    fazer_jogos = args.jogos or not args.filmes

    if fazer_filmes:
        alvos = [f for f in catalogo["filmes"] if args.todos or f["id"] not in filmes_map]
        if args.limite:
            alvos = alvos[: args.limite]
        print(f"Consultando thumbnails de {len(alvos)} filmes/séries...", flush=True)
        for i, filme in enumerate(alvos, 1):
            achado = buscar_poster_filme(filme, data)
            if achado:
                filmes_map[filme["id"]] = achado
                print(f"  [filmes {i}/{len(alvos)}] {filme['titulo']} -> {achado['fonte']}", flush=True)
            else:
                pendencias.append({"secao": "filmes", "id": filme["id"], "titulo": filme["titulo"], "data": data})
                print(f"  [filmes {i}/{len(alvos)}] {filme['titulo']} -> pendente", flush=True)
            salvar({
                "consultadoEm": data,
                "filmes": dict(sorted(filmes_map.items())),
                "jogos": dict(sorted(jogos_map.items())),
                "pendencias": pendencias,
            })
            if i < len(alvos) and args.pausa:
                time.sleep(args.pausa)

    if fazer_jogos:
        alvos = [j for j in catalogo["jogos"] if args.todos or j["id"] not in jogos_map]
        if args.limite:
            alvos = alvos[: args.limite]
        print(f"Consultando thumbnails de {len(alvos)} jogos...", flush=True)
        for i, jogo in enumerate(alvos, 1):
            ids_extras = editorial_jogos.get(jogo["id"], {}).get("idsDeku", [])
            achado = buscar_capa_jogo(jogo, indice_deku, ids_extras, data)
            if achado:
                jogos_map[jogo["id"]] = achado
                print(f"  [jogos {i}/{len(alvos)}] {jogo['titulo']} -> {achado['fonte']}", flush=True)
            else:
                pendencias.append({"secao": "jogos", "id": jogo["id"], "titulo": jogo["titulo"], "data": data})
                print(f"  [jogos {i}/{len(alvos)}] {jogo['titulo']} -> pendente", flush=True)
            salvar({
                "consultadoEm": data,
                "filmes": dict(sorted(filmes_map.items())),
                "jogos": dict(sorted(jogos_map.items())),
                "pendencias": pendencias,
            })
            if i < len(alvos) and args.pausa:
                time.sleep(args.pausa)

    print(
        f"Concluído: {len(filmes_map)} filmes/séries e {len(jogos_map)} jogos com thumbnail; "
        f"{len(pendencias)} pendências nesta execução."
    )


if __name__ == "__main__":
    main()
