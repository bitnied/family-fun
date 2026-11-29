"""Compila os catálogos versionados e monta o site estático em dist/."""
import json
import re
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
            "id": chave(extra["titulo"]), "pessoas": GRUPOS["Luna-Elisa-Tiago"],
            "acesso": acesso, "servicos": inclusos, "extra": True, **extra,
        })
    for linha in historico.splitlines():
        if match := re.match(r"- \*\*(.+?)\*\* · #(\S+) · concluído em (\d{4}-\d{2}-\d{2})", linha):
            titulo, grupo, data = match.groups()
            saida.append({
                "id": "visto-" + chave(titulo), "titulo": titulo, "pessoas": GRUPOS[grupo], "concluido": data,
                "tituloIngles": editorial.get("titulosInglesConcluidos", {}).get(titulo),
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

def assinatura_ativa(servico, familia):
    if not servico:
        return False
    nome = "PlayStation Plus" if servico.startswith("PlayStation Plus") else servico
    return any(ativa.startswith(nome) for ativa in familia["assinaturasJogos"])

def jogos(familia):
    origem = carregar(MULTIPLAYER)
    editorial = carregar(CAMINHO_DADOS / "jogos.json")
    caminho_avaliacoes = CAMINHO_DADOS / "deku/avaliacoes.json"
    avaliacoes = carregar(caminho_avaliacoes).get("fichas", {}) if caminho_avaliacoes.exists() else {}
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
        desejado = any(id_deku in indice_desejos for id_deku in ids_deku)
        possuidas = set().union(*(PLATAFORMAS_DEKU.get(item.get("platform"), set()) for item in licencas))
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
                plataformas_licenca = modo.get("licencaPlataformas", [plataforma])
                if acesso != "gratis" and any(id_p in possuidas for id_p in plataformas_licenca):
                    acesso = "tenho"
                elif acesso == "incluido" and not assinatura_ativa(modo.get("servico", ""), familia):
                    acesso = "assinatura"
                elif not acesso:
                    acesso = "edicao" if licencas and any(not i.get("platform") for i in licencas) else "comprar"
                saida_modos.append({
                    **{k: v for k, v in modo.items() if k != "plataformas"},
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
        critica = avaliacao.get("metacritic") or ficha.get("critica")
        if critica is None and meta.get("criticScore") is not None and meta.get("url"):
            critica = {"valor": meta["criticScore"], "fonte": meta["url"], "nome": "Metacritic"}
        data_lancamento = ficha.get("dataLancamento") or importado.get("releaseDate")
        ano = ficha.get("ano") or (int(data_lancamento[:4]) if data_lancamento and re.match(r"^\d{4}", data_lancamento) else None)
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

def main():
    familia = carregar(CAMINHO_DADOS / "familia.json")
    obras, ordem = filmes(familia)
    games, deku = jogos(familia)
    leitura = carregar(CAMINHO_DADOS / "leitura.json")
    if len({obra["id"] for obra in leitura}) != len(leitura):
        raise ValueError("IDs duplicados no catálogo de leitura")
    shutil.copytree(RAIZ / "web", DESTINO, dirs_exist_ok=True)
    dados = {
        "familia": familia, "filmes": obras, "ordemFilmes": ordem, "jogos": games, "deku": deku, "leitura": leitura,
    }
    (DESTINO / "catalogo.json").write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(obras)} fichas de filmes, séries e histórico; {len(games)} fichas de jogos e {len(leitura)} de leitura.")

if __name__ == "__main__":
    main()
