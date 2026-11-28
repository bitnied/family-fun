#!/usr/bin/env python3
"""Gera index.html a partir de data/games.json + scripts/template.html.
Uso:  python3 scripts/render.py        (rode na raiz do projeto)
"""
import json, os, sys, datetime, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vocab import norm_terms

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "games.json")
TPL  = os.path.join(ROOT, "scripts", "template.html")
OUT  = os.path.join(ROOT, "index.html")

REQUIRED = ["id","title","focus","platforms","playersMax","localMax","crossplay","storyCoop","released"]

# Regras de validação de link. Verificado em 08/2026: appids da Steam e slugs da
# eShop conferem; IDs de "concept" da PS Store e IDs de vídeo do YouTube gerados por
# pesquisa automática apontavam para o jogo ERRADO. Por isso esses dois tipos só
# entram quando confirmados manualmente e marcados com "#verificado" no fim da URL.
# Sem link direto, o site gera um link de BUSCA na loja — sempre correto.
LINK_RULES = {
    "steam":    r"^https://store\.steampowered\.com/app/\d+",
    "eshop":    r"^https?://(www\.)?nintendo\.[a-z.]+/",
    "psn":      r"^https?://(store\.)?playstation\.com/.+#verificado$",
    "youtube":  r"^https?://(www\.)?(youtube\.com|youtu\.be)/.+#verificado$",
    "official": r"^https?://",
}

def clean_links(links):
    """Remove URLs malformadas ou inventadas. Melhor sem link do que com link quebrado —
    o site gera um link de busca na loja automaticamente quando não há URL."""
    out = {}
    for k, v in (links or {}).items():
        if not v or not isinstance(v, str): continue
        rule = LINK_RULES.get(k)
        if rule and not re.match(rule, v.strip(), re.I): continue
        out[k] = v.strip()
    return out


# Grupos de aparelho do usuário. "Trio" não é mais fixo em Steam Deck+PS5+Switch:
# qualquer 3 desses grupos contando como jogadores diferentes servem, incluindo
# Mac e iPhone/iPad — porque um amigo pode perfeitamente entrar pelo Mac ou pelo
# celular num jogo com crossplay amplo.
DEVICE_GROUPS = {
    "steamdeck": ("steamdeck",),
    "ps5":       ("ps5",),
    "switch":    ("switch1", "switch2"),
    "mac":       ("mac",),
    "ios":       ("ios",),
}

# Jogos "coop"/"both" em que o cooperativo é claramente um modo ANEXADO a uma
# experiência primariamente solo ou PvP — não o motivo de existir do jogo.
# Tudo que não está aqui e é focus coop/both é tratado como coopMainMode=true
# por padrão (foi selecionado pro catálogo justamente pelo coop). Ajustável a
# qualquer momento via game-radar ou edição manual do campo "coopMainMode".
COOP_BOLT_ON = {
    "baldur s gate 3", "diablo iii eternal collection", "diablo iv",
    "monster hunter rise", "monster hunter wilds",
    "borderlands 3", "borderlands 4", "remnant 2",
    "no man s sky", "apex legends", "rocket league", "fall guys",
    "minecraft", "sonic racing crossworlds", "mario kart 8 deluxe",
    "elden ring", "cyberpunk 2077",
}

def _slug_key(t):
    t = re.sub(r"[^a-z0-9]+", " ", t.lower()).strip()
    return re.sub(r"\b(the|a|an)\b", "", t).strip()

def derive(g):
    """Recalcula os campos derivados — chamado sempre, para que edições manuais
    em games.json (ou da skill game-radar) atualizem os filtros automaticamente."""
    g.setdefault("phoneController", False)
    g.setdefault("multiplayerModes", [])
    g.setdefault("localMax", 0)
    g.setdefault("verified", False)
    g.setdefault("verifiedNote", "")
    g.setdefault("metacritic", {})
    mc = g["metacritic"] or {}
    mc_url = mc.get("url", "") or ""
    if not re.match(r"^https://www\.metacritic\.com/(game|movie)?/?", mc_url):
        mc_url = ""  # mesma cautela dos outros links: sem confirmação, sem URL direta
    g["metacritic"] = {
        "criticScore": mc.get("criticScore"), "criticCount": mc.get("criticCount"),
        "userScore": mc.get("userScore"), "userCount": mc.get("userCount"),
        "url": mc_url,
    }
    if "coopMainMode" not in g:
        g["coopMainMode"] = (g.get("focus") in ("coop", "both")) and (_slug_key(g["title"]) not in COOP_BOLT_ON)

    g["genre"], g["vibe"] = norm_terms(g.get("genre"), g.get("vibe"))
    if g.get("coopMainMode") and "Coop principal" not in g["vibe"]:
        g["vibe"] = [*g["vibe"], "Coop principal"]

    g["links"] = clean_links(g.get("links"))
    plats = g.get("platforms", [])
    g["hasDeck"]   = "steamdeck" in plats
    g["hasPS5"]    = "ps5" in plats
    g["hasSwitch"] = any(p in plats for p in ("switch1", "switch2"))
    g["hasMac"]    = "mac" in plats
    g["hasIOS"]    = "ios" in plats
    g["localBig"]  = g["localMax"] >= 5 or (g["phoneController"] and g.get("playersMax", 0) >= 5)

    online = ("online" in " ".join(g["multiplayerModes"]).lower()) or g.get("onlineOnly", False)
    covered = [name for name, keys in DEVICE_GROUPS.items() if any(k in plats for k in keys)]
    g["deviceGroupsCovered"] = covered
    # "trio" = 3+ AMIGOS EM APARELHOS DIFERENTES entre os grupos que o usuário possui
    # (Steam Deck, PS5, Switch, Mac, iPhone/iPad) — não mais fixo nos três originais.
    base = (g.get("playersMax", 0) >= 3 and online
            and len(covered) >= 3
            and not g["phoneController"])
    # trioReady exige crossplay COMPLETO. "parcial" quase sempre significa "PC + Xbox",
    # que é exatamente o recorte que costuma NÃO servir pro grupo real.
    g["trioReady"] = base and g.get("crossplay") == "full"
    g["trioMaybe"] = base and g.get("crossplay") in ("partial", "unknown") and not g["trioReady"]
    g["trioCrossplay"] = g["trioReady"] or g["trioMaybe"]
    g["trioConfidence"] = ("alta" if (g["trioReady"] and g.get("verified")) else
                           "media" if g["trioReady"] else
                           "baixa" if g["trioMaybe"] else "")
    if not g.get("releaseDate"): g["releaseDate"] = "TBA"
    return g

def main():
    d = json.load(open(DATA, encoding="utf-8"))
    games = d["games"]
    problems = []
    seen = set()
    for i, g in enumerate(games):
        for k in REQUIRED:
            if k not in g: problems.append(f"[{i}] {g.get('title','?')}: falta campo '{k}'")
        if g.get("id") in seen: problems.append(f"[{i}] id duplicado: {g.get('id')}")
        seen.add(g.get("id"))
        derive(g)
    if problems:
        print("PROBLEMAS ENCONTRADOS:"); [print("  -", p) for p in problems]
        if "--force" not in sys.argv: sys.exit(1)

    games.sort(key=lambda g: g["title"].lower())
    d["games"] = games
    d["counts"] = {
        "total": len(games),
        "coop": sum(1 for g in games if g["focus"] in ("coop","both")),
        "party": sum(1 for g in games if g["focus"] in ("party","both")),
        "trioReady": sum(1 for g in games if g["trioReady"]),
        "trioMaybe": sum(1 for g in games if g["trioMaybe"]),
        "localBig": sum(1 for g in games if g["localBig"]),
        "owned": sum(1 for g in games if g.get("owned")),
        "wishlist": sum(1 for g in games if g.get("wishlist")),
        "onSale": sum(1 for g in games if g.get("deal")),
        "unreleased": sum(1 for g in games if not g["released"]),
        "verified": sum(1 for g in games if g.get("verified")),
        "coopMainMode": sum(1 for g in games if g.get("coopMainMode")),
        "metacriticScored": sum(1 for g in games if (g.get("metacritic") or {}).get("criticScore") is not None),
    }
    json.dump(d, open(DATA,"w",encoding="utf-8"), ensure_ascii=False, indent=1)

    tpl = open(TPL, encoding="utf-8").read()
    payload = json.dumps(d, ensure_ascii=False, separators=(",",":"))
    html = tpl.replace("__DATA__", payload)
    open(OUT,"w",encoding="utf-8").write(html)
    print(f"OK  index.html  ({len(html)/1024:.0f} KB)")
    for k,v in d["counts"].items(): print(f"    {k:12} {v}")

if __name__ == "__main__":
    main()
