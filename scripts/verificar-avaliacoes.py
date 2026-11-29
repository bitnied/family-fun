"""Testa a extração das escalas, ausência de notas e correspondência de edição."""
import runpy
from pathlib import Path

extrair = runpy.run_path(str(Path(__file__).with_name('importar-avaliacoes-deku.py')))['extrair']
html = '''<span class="item-title">Jogo &amp; Amigos</span>
<span class="js-star-histogram-trigger">4.3 <span>★</span><div>1,234 ratings</div></span>
<a class="metacritic" href="https://www.metacritic.com/game/exemplo/"><span>88</span><span>7.9</span></a>
<a class="opencritic" href="https://opencritic.com/game/1/exemplo"><div>&nbsp;</div>85</a>'''
f = extrair(html, 'Jogo & Amigos', 'https://www.dekudeals.com/items/exemplo', '2026-11-29')
assert f['metacritic']['valor'] == 88
assert f['usuariosMetacritic']['valor'] == 7.9
assert f['opencritic']['valor'] == 85
assert f['comunidade']['valor'] == 4.3 and f['comunidade']['votos'] == 1234
assert f['metacritic']['evidencia'] == f['fonte']
tbd = extrair(html.replace('<span>88</span><span>7.9</span>', '<span>tbd</span><span>tbd</span>'), 'Jogo & Amigos', f['fonte'], f['data'])
assert 'metacritic' not in tbd and 'usuariosMetacritic' not in tbd
try:
    extrair(html, 'Outra edição', f['fonte'], f['data'])
except ValueError:
    pass
else:
    raise AssertionError('Uma edição diferente não pode receber as notas')
print('Avaliações verificadas: crítica /100, jogadores /10, comunidade /5, votos, tbd e edição.')
