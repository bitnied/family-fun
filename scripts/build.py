"""Compila os catálogos versionados e monta o site estático em dist/."""
import json
import re
from datetime import date
import shutil
import unicodedata
from pathlib import Path
from urllib.parse import urlsplit

RAIZ = Path(__file__).resolve().parents[1]
CAMINHO_DADOS = RAIZ / "dados"
DESTINO = RAIZ / "dist"
MULTIPLAYER = RAIZ / "referencias/multiplayer-games/data/games.json"
LINK = re.compile(r"\[([^\]]+)\]\((https://[^\s)]+)\)")
GRUPOS = {
    "Luna-Elisa-Tiago": ["luna", "elisa", "tiago"],
    "Luna-Tiago": ["luna", "tiago"],
    "Elisa-Tiago": ["elisa", "tiago"],
    "Tiago": ["tiago"],
}
PLATAFORMAS_DEKU = {
    "Switch": {"switch1", "switch2"},
    "Switch 2": {"switch2"},
    "PS4": {"ps4"},
    "PS5": {"ps5"},
}

def carregar(caminho):
    return json.loads(caminho.read_text(encoding="utf-8"))

def chave(texto):
    return re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", texto)
                  .encode("ascii", "ignore").decode().lower()).strip("-")

def ofertas(texto, assinaturas):
    gratis = "grátis" in texto.lower()
    incluidos = []
    for match in re.finditer(r"([^().]+)\(([^)]+)\)", texto):
        trecho, modalidade = match.groups()
        if "assinatura" not in modalidade or "canal" in modalidade:
            continue
        incluidos.extend(nome for nome in assinaturas if
                         re.search(rf"(?<!\w){re.escape(nome)}(?!\w)", trecho, re.I)
                         and not (nome == "Apple TV" and "Apple TV Store" in trecho)
                         and not re.search(rf"pelo {re.escape(nome)}\b", trecho, re.I))
    tipo = "gratis" if gratis else "incluido" if incluidos else "outros"
    return tipo, list(dict.fromkeys(incluidos))

def filmes(familia):
    editorial = carregar(CAMINHO_DADOS / "filmes.json")
    catalogo = (RAIZ / "CATALOGO.md").read_text(encoding="utf-8")
    ativos, historico = re.split(r"^## Concluídos.*$", catalogo, maxsplit=1, flags=re.M)
    saida = []
    for bloco in re.split(r"^### ", ativos, flags=re.M)[1:]:
        cabecalho, *linhas = bloco.splitlines()
        titulo, ano = re.fullmatch(r"(.+) \(([^()]*\d{4})\)", cabecalho).groups()
        linhas = [linha[2:] for linha in linhas if linha.startswith("- ")]
        streaming = linhas[0]
        nota = next((linha[7:].split("/")[0].strip() for linha in linhas if linha.startswith("IMDb — ")), "")
        fonte_texto = next((linha for linha in linhas if linha.startswith("Catálogo — ")), "")
        link = LINK.search(fonte_texto)
        data = re.search(r"\d{4}-\d{2}-\d{2}", fonte_texto)
        nota_fonte = next((LINK.search(linha) for linha in linhas if linha.startswith("Nota — ")), None)
        grupo = next(linha[1:] for linha in linhas if linha.startswith("#"))
        tipo = "serie" if "série," in ano or "Temporada" in titulo or (link and "/serie/" in link[2]) else "filme"
        acesso, inclusos = ofertas(streaming, familia["assinaturasVideo"])
        ficha = editorial["fichas"].get(cabecalho, {})
        saida.append({
            "id": chave(cabecalho), "titulo": titulo, "ano": ano[-4:], "tipo": tipo,
            "nota": float(nota.replace(",", ".")) if re.fullmatch(r"\d+(,\d+)?", nota) else None,
            "notaFonte": nota_fonte[2] if nota_fonte else None,
            "direcao": next((linha[10:] for linha in linhas if linha.startswith("Direção — ")), ""),
            "pessoas": GRUPOS[grupo], "streaming": streaming, "acesso": acesso, "servicos": inclusos,
            "fonte": link[2] if link else None, "data": data[0] if data else None, **ficha,
        })
    cabecalhos = set(re.findall(r"^### (.+)$", ativos, flags=re.M))
    erro_fichas = set(editorial["fichas"]) - cabecalhos
    if erro_fichas:
        raise ValueError(f"Fichas sem correspondência no catálogo: {', '.join(sorted(erro_fichas))}")
    for extra in editorial["extras"]:
        acesso, inclusos = ofertas(extra["streaming"], familia["assinaturasVideo"])
        if any(obra["titulo"] == extra["titulo"] and obra["ano"] == extra["ano"] for obra in saida):
            raise ValueError(f"Sugestão duplicada no catálogo: {extra['titulo']}")
        saida.append({
            "id": chave(f"{extra['titulo']} {extra['ano']}"), "pessoas": GRUPOS["Luna-Elisa-Tiago"],
            "acesso": acesso, "servicos": inclusos, "extra": True, **extra,
        })
    for linha in historico.splitlines():
        if match := re.match(r"- \*\*(.+?)\*\* · #(\S+) · concluído em (\d{4}-\d{2}-\d{2})(?: · (série)(?: · (\d+|\?) de (\d+|\?) temporadas?)?)?", linha):
            titulo, grupo, data, serie, vistas, total = match.groups()
            saida.append({
                "id": "visto-" + chave(titulo), "titulo": titulo, "pessoas": GRUPOS[grupo], "concluido": data,
                "tituloIngles": editorial.get("titulosInglesConcluidos", {}).get(titulo),
                "tipo": "serie" if serie else "filme",
                **({"temporadasVistas": int(vistas)} if vistas and vistas != "?" else {}),
                **({"temporadas": int(total)} if total and total != "?" else {}),
            })
    if len({obra["id"] for obra in saida}) != len(saida):
        raise ValueError("IDs duplicados no catálogo de filmes")
    return saida, editorial["ordem"]

def indice_deku(lista):
    indice = {}
    for item in lista:
        slug = urlsplit(item.get("link", "")).path.rstrip("/").split("/")[-1]
        for identificador in {chave(item["name"]), slug} - {""}:
            indice.setdefault(identificador, []).append(item)
    return indice

def nivel_ps_plus(nome):
    texto = nome.lower()
    if "deluxe" in texto or "premium" in texto:
        return 3
    if "extra" in texto:
        return 2
    if "playstation plus" in texto:
        return 1
    return 0

def assinatura_ativa(servico, familia):
    if not servico:
        return False
    if servico.startswith("PlayStation Plus"):
        necessario = nivel_ps_plus(servico)
        return any(nivel_ps_plus(ativa) >= necessario for ativa in familia["assinaturasJogos"])
    return any(ativa.startswith(servico) for ativa in familia["assinaturasJogos"])

PSN_IGNORAR = {
    "tearaway-unfolded-trilha-sonora",
    "detroit-become-human-trilha-sonora-digital-deluxe",
    "a-arte-de-detroit-become-human",
    "pubg-public-test-server",
}

PSN_ALIASES = {
    "sackboy-uma-grande-aventura": "sackboy-a-big-adventure",
    "lego-star-wars-a-saga-skywalker": "lego-star-wars-the-skywalker-saga",
    "fall-guys-ultimate-knockout": "fall-guys",
    "conhecimento-e-poder": "knowledge-is-power",
    "terra-media-sombras-da-guerra": "middle-earth-shadow-of-war",
    "o-escudeiro-valente": "the-plucky-squire",
    "bob-esponja-calca-quadrada-the-cosmic-shake": "spongebob-squarepants-the-cosmic-shake",
    "ratchet-clank-em-uma-outra-dimensao": "ratchet-clank-rift-apart",
}

def chave_psn(texto):
    texto = texto.replace("®", "").replace("™", "").replace("’", "'").replace("–", "-").replace("—", "-")
    texto = re.sub(r"\s*\((PS4|PS5)\)\s*$", "", texto, flags=re.I)
    return chave(texto)

def carregar_psn():
    itens_por_id = {}
    prioridade = {"comprado": 4, "gratis": 3, "ps-plus-essential": 2, "ps-plus-extra-catalogo": 1}
    caminho_psn = CAMINHO_DADOS / "psn/biblioteca.json"
    if caminho_psn.exists():
        for item in carregar(caminho_psn).get("itens", []):
            iid = PSN_ALIASES.get(item["id"], item["id"])
            itens_por_id[iid] = {**item, "id": iid}
    caminho_plus = CAMINHO_DADOS / "psn/psn-ps-plus-importado.json"
    if caminho_plus.exists():
        raw = carregar(caminho_plus)
        idx_split = next((i for i, x in enumerate(raw) if "Destruction AllStars" in x["titulo"]), len(raw) - 1)
        for i, entry in enumerate(raw):
            k = chave_psn(entry["titulo"])
            if not k or k in PSN_IGNORAR:
                continue
            iid = PSN_ALIASES.get(k, k)
            tipo_novo = "ps-plus-essential" if i <= idx_split else "ps-plus-extra-catalogo"
            plats_novas = [p for p in entry.get("plataformas", []) if p in ("ps4", "ps5")]
            if iid in itens_por_id:
                ex = itens_por_id[iid]
                ex["plataformas"] = sorted(set(ex.get("plataformas", [])) | set(plats_novas), reverse=True)
                if prioridade.get(tipo_novo, 0) > prioridade.get(ex.get("tipo"), 0):
                    ex["tipo"] = tipo_novo
                if k != iid:
                    ex["aliases"] = sorted(set(ex.get("aliases", [])) | {k})
            else:
                novo = {
                    "id": iid,
                    "titulo": re.sub(r"\s*\((PS4|PS5)\)\s*$", "", entry["titulo"], flags=re.I).strip(),
                    "plataformas": sorted(set(plats_novas), reverse=True),
                    "tipo": tipo_novo,
                    "fonte": "https://library.playstation.com/ps-plus",
                }
                if k != iid:
                    novo["aliases"] = [k]
                itens_por_id[iid] = novo
    return list(itens_por_id.values())

def indice_psn(lista):
    indice = {}
    for item in lista:
        identificadores = {item.get("id", ""), chave_psn(item.get("titulo", "")), *item.get("aliases", [])} - {""}
        for identificador in identificadores:
            indice.setdefault(identificador, []).append(item)
    return indice

def jogos(familia):
    origem = carregar(MULTIPLAYER)
    editorial = carregar(CAMINHO_DADOS / "jogos.json")
    caminho_avaliacoes = CAMINHO_DADOS / "deku/avaliacoes.json"
    avaliacoes = carregar(caminho_avaliacoes).get("fichas", {}) if caminho_avaliacoes.exists() else {}
    psn_itens = carregar_psn()
    indice_biblioteca_psn = indice_psn(psn_itens)
    base = {item["id"]: item for item in origem["games"]}
    fichas = editorial["fichas"]
    colecao = carregar(CAMINHO_DADOS / "deku/collection.json")["items"]
    desejos = carregar(CAMINHO_DADOS / "deku/wishlist.json")["items"]
    indice_colecao = indice_deku(colecao)
    indice_desejos = indice_deku(desejos)
    plataformas = familia["plataformas"]
    saida = []
    for id_jogo in base.keys() | fichas.keys():
        importado = base.get(id_jogo, {})
        ficha = fichas.get(id_jogo, {})
        titulo = ficha.get("titulo") or importado["title"]
        ids_deku = [id_jogo, *ficha.get("idsDeku", [])]
        licencas = [item for id_deku in ids_deku for item in indice_colecao.get(id_deku, [])]
        licencas_psn = [item for id_deku in ids_deku for item in indice_biblioteca_psn.get(id_deku, [])]
        desejado = any(id_deku in indice_desejos for id_deku in ids_deku)
        possuidas = set().union(*(PLATAFORMAS_DEKU.get(item.get("platform"), set()) for item in licencas))
        possuidas_psn = set().union(*(set(item.get("plataformas", [])) for item in licencas_psn if item.get("tipo") == "comprado"))
        plus_essential_psn = set().union(*(set(item.get("plataformas", [])) for item in licencas_psn if item.get("tipo") == "ps-plus-essential"))
        plus_extra_psn = set().union(*(set(item.get("plataformas", [])) for item in licencas_psn if item.get("tipo") == "ps-plus-extra-catalogo"))
        gratis_psn = set().union(*(set(item.get("plataformas", [])) for item in licencas_psn if item.get("tipo") == "gratis"))
        possuidas |= possuidas_psn
        modo_base = {
            "plataformas": [id_p for id_p in importado.get("platforms", []) if id_p in plataformas],
            "min": None,
            "max": importado.get("localMax", 0),
            "controle": "celular" if importado.get("phoneController") else "individual",
            "setup": importado.get("setupRecipe", ""),
            "aConfirmar": True,
            "multiplayer": "local",
            "conexao": "dispositivos" if importado.get("phoneController") else "console",
        }
        modos = list(ficha.get("modos", [modo_base] if modo_base["max"] else []))
        if "online" in importado.get("multiplayerModes", []) and not any(m.get("multiplayer") == "online" for m in modos):
            modos.append({
                "plataformas": modo_base["plataformas"], "multiplayer": "online", "conexao": "internet",
                "min": max(2, importado.get("playersMin") or 2), "max": importado.get("playersMax") or 0,
                "controle": "dispositivos", "aConfirmar": True,
                "setup": "Modo online da referência importada. Confiram a edição, os participantes, as cópias e a assinatura para jogar pela internet.",
            })
        saida_modos = []
        for modo in modos:
            for plataforma in modo["plataformas"]:
                acesso = modo.get("acesso")
                servico = modo.get("servico")
                plataformas_licenca = modo.get("licencaPlataformas", [plataforma])
                if acesso != "gratis" and any(id_p in possuidas for id_p in plataformas_licenca):
                    acesso = "tenho"
                elif acesso != "gratis" and any(id_p in gratis_psn for id_p in plataformas_licenca):
                    acesso = "gratis"
                elif acesso != "gratis" and any(id_p in plus_essential_psn for id_p in plataformas_licenca):
                    servico = "PlayStation Plus Essential (resgate mensal)"
                    acesso = "incluido" if assinatura_ativa("PlayStation Plus Essential", familia) else "assinatura"
                elif acesso != "gratis" and any(id_p in plus_extra_psn for id_p in plataformas_licenca):
                    servico = "PlayStation Plus Extra ou superior"
                    acesso = "incluido" if assinatura_ativa("PlayStation Plus Extra", familia) else "assinatura"
                elif acesso == "incluido" and not assinatura_ativa(servico or "", familia):
                    acesso = "assinatura"
                elif not acesso:
                    acesso = "edicao" if licencas and any(not i.get("platform") for i in licencas) else "comprar"
                saida_modos.append({
                    **{k: v for k, v in modo.items() if k != "plataformas"},
                    **({"servico": servico} if servico else {}),
                    "plataforma": plataforma, "acesso": acesso,
                    "custoOnline": bool(modo.get("assinaturaOnline") and not assinatura_ativa(modo["assinaturaOnline"], familia))
                    or (modo.get("multiplayer") == "online" and modo.get("aConfirmar", False)),
                    "fonte": modo.get("fonte") or ficha.get("fonte") or importado.get("links", {}).get("eshop")
                    or importado.get("links", {}).get("official") or f"https://www.dekudeals.com/search?q={id_jogo}",
                    "data": modo.get("data") or ficha.get("data")
                    or (editorial["consultadoEm"] if ficha else origem["generatedAt"]),
                })
        if not saida_modos:
            continue
        meta = importado.get("metacritic") or {}
        avaliacao = avaliacoes.get(id_jogo, {})
        critica = avaliacao.get("metacritic") or ficha.get("critica") or editorial.get("criticas", {}).get(id_jogo)
        if critica is None and meta.get("criticScore") is not None and meta.get("url"):
            critica = {"valor": meta["criticScore"], "fonte": meta["url"], "nome": "Metacritic"}
        data_lancamento = ficha.get("dataLancamento") or importado.get("releaseDate")
        ano = ficha.get("ano") or editorial.get("anos", {}).get(id_jogo, {}).get("ano") or (int(data_lancamento[:4]) if data_lancamento and re.match(r"^\d{4}", data_lancamento) else None)
        saida.append({
            "critica": critica, "id": id_jogo, "titulo": titulo, "modos": saida_modos,
            "opencritic": avaliacao.get("opencritic"), "comunidadeDeku": avaliacao.get("comunidade"),
            "usuariosMetacritic": avaliacao.get("usuariosMetacritic"),
            "avaliacoesConsultadas": avaliacao.get("situacao") == "consultado",
            "deku": avaliacao.get("fonte"),
            "ano": ano, "anoFonte": ficha.get("anoFonte"), "facil": ficha.get("facil", False),
            "coop": ficha.get("coop", importado.get("coopMainMode", False)),
            "curadoria": ficha.get("curadoria", 0), "motivo": ficha.get("motivo"),
            "acessibilidade": ficha.get("acessibilidade"), "generos": importado.get("genre", []),
            "qualidades": ficha.get("qualidades", []),
            "lancado": ficha.get("lancado", importado.get("released", True)),
            "desejado": desejado,
            "dataLancamento": data_lancamento,
        })
    return sorted(saida, key=lambda item: chave(item["titulo"])), {
        "colecao": len(colecao), "desejos": len(desejos),
        **carregar(CAMINHO_DADOS / "deku/fontes.json"),
    }

def carregar_thumbnails():
    caminho = CAMINHO_DADOS / "thumbnails.json"
    if not caminho.exists():
        return {"filmes": {}, "jogos": {}}
    dados = carregar(caminho)
    return {
        "filmes": dados.get("filmes", {}),
        "jogos": dados.get("jogos", {}),
    }

def main():
    familia = carregar(CAMINHO_DADOS / "familia.json")
    obras, ordem = filmes(familia)
    games, deku = jogos(familia)
    thumbs = carregar_thumbnails()
    for obra in obras:
        thumb = thumbs["filmes"].get(obra["id"])
        if thumb and thumb.get("url"):
            obra["imagem"] = thumb["url"]
    for jogo in games:
        thumb = thumbs["jogos"].get(jogo["id"])
        if thumb and thumb.get("url"):
            jogo["imagem"] = thumb["url"]
    leitura = carregar(CAMINHO_DADOS / "leitura.json")
    lidos = carregar(CAMINHO_DADOS / "lidos.json")
    ja_lidos = {chave(item["titulo"]): item["ano"] for item in lidos}
    for obra in leitura:
        if chave(obra["titulo"]) in ja_lidos and not obra.get("historico"):
            obra["historico"] = f"Tiago leu em {ja_lidos[chave(obra['titulo'])]}."
    leitura += [{
        "id": f"lido-{chave(item['titulo'])}-{item['ano']}", "titulo": item["titulo"], "autor": item.get("autor", ""),
        "pessoas": ["tiago"], "concluido": str(item["ano"]), "nota": item.get("nota"), "edicoes": [],
    } for item in lidos]
    if len({obra["id"] for obra in leitura}) != len(leitura):
        raise ValueError("IDs duplicados no catálogo de leitura")
    shutil.copytree(RAIZ / "web", DESTINO, dirs_exist_ok=True)
    dados = {
        "atualizadoEm": date.today().isoformat(), "familia": familia, "filmes": obras, "ordemFilmes": ordem, "jogos": games, "deku": deku, "leitura": leitura,
    }
    (DESTINO / "catalogo.json").write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(obras)} fichas de filmes, séries e histórico; {len(games)} fichas de jogos e {len(leitura)} de leitura.")

if __name__ == "__main__":
    main()
