"""Importa avaliações públicas dos jogos locais; não é uma cópia do catálogo inteiro.

Execute após o build. Por padrão consulta fichas sem Metacritic; --todos consulta
os títulos do Family Fun. Preserva a última consulta válida se uma página falhar.
"""
import argparse
import json
import re
import runpy
import time
import hashlib
import tempfile
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

RAIZ = Path(__file__).resolve().parents[1]
DESTINO = RAIZ / 'dados/deku/avaliacoes.json'
BUILD = runpy.run_path(str(RAIZ / 'scripts/build.py'))
chave = BUILD['chave']

class No:
    def __init__(self, tag='', attrs=()):
        self.tag, self.attrs, self.filhos = tag, dict(attrs), []
    @property
    def texto(self):
        return ''.join(n if isinstance(n, str) else n.texto for n in self.filhos).strip()
    def buscar(self, tag=None, classe=None):
        for n in self.filhos:
            if not isinstance(n, No):
                continue
            if (not tag or n.tag == tag) and (not classe or classe in n.attrs.get('class', '').split()):
                yield n
            yield from n.buscar(tag, classe)

class Pagina(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.raiz = No()
        self.pilha = [self.raiz]
        self.feed(html)
    def handle_starttag(self, tag, attrs):
        n = No(tag, attrs)
        self.pilha[-1].filhos.append(n)
        if tag not in {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'}:
            self.pilha.append(n)
    def handle_endtag(self, tag):
        for i in range(len(self.pilha)-1, 0, -1):
            if self.pilha[i].tag == tag:
                del self.pilha[i:]
                break
    def handle_data(self, data):
        self.pilha[-1].filhos.append(data)

def numero(texto, maximo):
    try:
        valor = float(texto.replace(',', '.'))
    except ValueError:
        return None
    return valor if 0 <= valor <= maximo else None

def extrair(html, titulo, fonte, data):
    arvore = Pagina(html).raiz
    h1 = next(arvore.buscar(classe='item-title'), None)
    if not h1 or chave(h1.texto) != chave(titulo):
        raise ValueError('Título da página não corresponde à edição: ' + (h1.texto if h1 else 'sem título'))
    saida = {'titulo': h1.texto, 'fonte': fonte, 'data': data, 'situacao': 'consultado'}
    comunidade = next(arvore.buscar(classe='js-star-histogram-trigger'), None)
    if comunidade:
        nota = re.match(r'([0-5](?:\.\d+)?)', comunidade.texto)
        votos = re.search(r'([\d,]+) ratings', comunidade.texto)
        if nota:
            saida['comunidade'] = {'valor': float(nota[1]), 'nome': 'Deku Deals', 'escala': 5, 'fonte': fonte, 'data': data}
            if votos:
                saida['comunidade']['votos'] = int(votos[1].replace(',', ''))
    for classe, nome in [('metacritic', 'Metacritic'), ('opencritic', 'OpenCritic')]:
        a = next(arvore.buscar('a', classe), None)
        if not a:
            continue
        spans = list(a.buscar('span'))
        nota = numero(spans[0].texto, 100) if classe == 'metacritic' and spans else numero(a.texto, 100)
        url = a.attrs.get('href', '')
        if nota is not None and url.startswith('https://'):
            saida[classe] = {'valor': int(nota), 'nome': nome, 'fonte': url, 'data': data, 'evidencia': fonte}
        if classe == 'metacritic' and len(spans) > 1:
            usuarios = numero(spans[1].texto, 10)
            if usuarios is not None and url.startswith('https://'):
                saida['usuariosMetacritic'] = {'valor': usuarios, 'nome': 'Metacritic (jogadores)', 'fonte': url, 'data': data, 'evidencia': fonte}
    return saida

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--todos', action='store_true', help='Consultar todos os jogos locais, não o catálogo público inteiro.')
    args = parser.parse_args()
    dados = json.loads((RAIZ / 'dist/catalogo.json').read_text())
    editorial = json.loads((RAIZ / 'dados/jogos.json').read_text())['fichas']
    indice = {}
    for nome in ['collection', 'wishlist']:
        for item in json.loads((RAIZ / f'dados/deku/{nome}.json').read_text())['items']:
            indice[chave(item['name'])] = item['link']
            indice[item['link'].rstrip('/').split('/')[-1]] = item['link']
    anterior = json.loads(DESTINO.read_text()) if DESTINO.exists() else {'fichas': {}}
    fichas = anterior['fichas']
    data = datetime.now(ZoneInfo('America/Sao_Paulo')).date().isoformat()
    pendencias = []
    cache = Path(tempfile.gettempdir()) / 'family-fun-deku-publico'
    cache.mkdir(exist_ok=True)
    alvos = [j for j in dados['jogos'] if args.todos or not j.get('critica')]
    for i, jogo in enumerate(alvos, 1):
        ids = [jogo['id'], *editorial.get(jogo['id'], {}).get('idsDeku', []), chave(jogo['titulo'])]
        fonte = next((indice[k] for k in ids if k in indice), f'https://www.dekudeals.com/items/{jogo["id"]}')
        try:
            pagina = cache / (hashlib.sha256((data + fonte).encode()).hexdigest() + '.html')
            if pagina.exists():
                html = pagina.read_text()
            else:
                req = Request(fonte, headers={'User-Agent': 'Family Fun catalog import'})
                with urlopen(req, timeout=15) as resposta:
                    html = resposta.read().decode('utf-8')
                pagina.write_text(html)
            ficha = extrair(html, jogo['titulo'], fonte, data)
            fichas[jogo['id']] = ficha
            notas = [f'{k}: {ficha[k]["valor"]}' for k in ['metacritic', 'opencritic'] if k in ficha]
            print(f'{i}/{len(alvos)} {jogo["titulo"]}: {", ".join(notas) or "sem nota de crítica na página"}', flush=True)
        except (HTTPError, URLError, TimeoutError, ValueError) as erro:
            pendencias.append({'id': jogo['id'], 'fonte': fonte, 'erro': str(erro), 'data': data})
            print(f'{i}/{len(alvos)} {jogo["titulo"]}: pendente ({erro})', flush=True)
        # Save progress between pages, preserving earlier evidence and failures.
        resultado = {'consultadoEm': data, 'escopo': 'Avaliações dos jogos locais do Family Fun', 'fichas': dict(sorted(fichas.items())), 'pendencias': pendencias}
        tmp = DESTINO.with_suffix('.tmp')
        tmp.write_text(json.dumps(resultado, ensure_ascii=False, indent=2) + '\n')
        tmp.replace(DESTINO)
        if i < len(alvos):
            time.sleep(1)
    print(f'{len(fichas)} fichas consultadas; {len(pendencias)} pendências nesta execução.')

if __name__ == '__main__':
    main()
