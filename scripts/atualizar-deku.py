"""Atualiza os snapshots compartilhados do Deku Deals."""
import json
from datetime import datetime
from pathlib import Path
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

PASTA = Path(__file__).resolve().parents[1] / "dados/deku"
fontes = json.loads((PASTA / "fontes.json").read_text())
downloads = {}
for chave, arquivo in (("colecao", "collection.json"), ("desejos", "wishlist.json")):
    req = Request(f"{fontes[chave]}.json", headers={"User-Agent": "Family Fun (catalog refresh)"})
    with urlopen(req, timeout=30) as resposta:
        dados = json.load(resposta)
    if not isinstance(dados.get("items"), list) or any(
        not isinstance(item, dict) or not item.get("name") for item in dados["items"]
    ):
        raise ValueError(f"Resposta inesperada para {chave}")
    downloads[arquivo] = dados
    print(f"{chave}: {len(dados['items'])} entradas")

fontes["consultadoEm"] = datetime.now(ZoneInfo("America/Sao_Paulo")).date().isoformat()
downloads["fontes.json"] = fontes
for nome, dados in downloads.items():
    destino = PASTA / nome
    temporario = destino.with_suffix(".tmp")
    temporario.write_text(json.dumps(dados, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporario.replace(destino)
