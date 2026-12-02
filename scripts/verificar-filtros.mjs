/** Execute após python3 scripts/build.py: node scripts/verificar-filtros.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buscarNoCatalogo, capacidade, separarFilmes, separarJogos } from '../web/recomendacao.js';
import { interpretarBusca } from '../web/busca.js';

const dados = JSON.parse(fs.readFileSync(new URL('../dist/catalogo.json', import.meta.url)));
const estado = { numero: 2, busca: '', soCoop: true, aba: 'acervo' };
const listar = (filtros = {}) => separarJogos(dados, { ...estado, ...filtros }).lista;
const ids = (lista) => lista.map(({ jogo }) => jogo.id).sort();
const ordem = (lista) => lista.map(({ jogo }) => jogo.id);
assert.deepEqual(ordem(listar()), ordem(listar({ pessoas: new Set(['luna']), restringirIdade: true })), 'Nomes e idade não devem afetar jogos, nem por estado antigo');
assert.deepEqual(ordem(listar()), ordem(listar({ pessoas: new Set(['tiago', 'elisa']) })));
assert(dados.jogos.every((jogo) => !('idade' in jogo) && !('idadeFonte' in jogo)));
const verificarNotas = (lista) => {
 const notas = lista.map(({ jogo }) => jogo.critica?.valor ?? jogo.opencritic?.valor ?? -1);
 assert.deepEqual(notas, [...notas].sort((a, b) => b - a), 'Metacritic (ou OpenCritic, na falta dele) deve ordenar por padrão, com notas ausentes ao fim');
};
verificarNotas(listar());
verificarNotas(separarJogos(dados, { ...estado, aba: 'encaixe' }).lista);
for (const [ordenacao, campo, escala] of [['opencritic', 'opencritic', 100], ['comunidade', 'comunidadeDeku', 5], ['usuarios', 'usuariosMetacritic', 10]]) {
 const notas = listar({ ordenacao }).map(({ jogo }) => jogo[campo]?.valor ?? -1);
 assert(notas.some((n) => n >= 0));
 assert(notas.every((n) => n === -1 || (n >= 0 && n <= escala)));
 assert.deepEqual(notas, [...notas].sort((a, b) => b - a), `A escala de ${ordenacao} deve ordenar separadamente`);
}
assert.equal(new Set(ids(listar())).size, listar().length, 'Uma ficha por jogo');
const keep = listar().find(({ jogo }) => jogo.id === 'keep-talking-and-nobody-explodes');
assert(keep);
assert.equal(keep.jogo.ano, 2015);
assert.deepEqual([...new Set(keep.modos.map((modo) => modo.plataforma))].sort(), ['ps4', 'switch1', 'switch2']);
const pokopiaQuatro = listar({ numero: 4 }).find(({ jogo }) => jogo.id === 'pokemon-pokopia');
assert(pokopiaQuatro);
assert(pokopiaQuatro.modos.every((modo) => !modo.aparelhos?.includes('switch1')), 'Não anunciar o Switch 1 da dupla GameShare para um grupo de quatro');
const limitados = listar({ tempo: 30 });
assert(limitados.every(({ modos }) => modos.every((modo) => modo.tempo && modo.tempo.minutos <= 30)), 'Plataformas agrupadas devem respeitar o filtro de tempo');

const switch1 = listar({ plataformas: new Set(['switch1']) });
const ps5 = listar({ plataformas: new Set(['ps5']) });
const ambas = listar({ plataformas: new Set(['switch1', 'ps5']) });
assert.deepEqual(ids(ambas), [...new Set([...ids(switch1), ...ids(ps5)])].sort(), 'Plataformas devem ser combinadas por união');
assert(ambas.every(({ modos }) => modos.every((m) => ['switch1', 'ps5'].includes(m.plataforma))));

for (const multiplayer of ['local', 'online']) {
 const jogos = listar({ multiplayer });
 assert(jogos.length > 0);
 assert(jogos.every(({ modo, modos }) => modo.multiplayer === multiplayer && modos.every((m) => m.multiplayer === multiplayer)));
}
assert.equal(capacidade({ multiplayer: 'online', controle: 'individual', max: 8 }, { controles: 4 }), 8);
assert.equal(capacidade({ multiplayer: 'local', controle: 'individual', max: 8 }, { controles: 4 }), 4);

const compartilhados = listar({ gameshare: true });
assert(compartilhados.length >= 7);
assert(compartilhados.every(({ modo }) => modo.gameshare && modo.multiplayer === 'local'
 && modo.aparelhos.includes('switch1') && modo.aparelhos.includes('switch2') && modo.plataforma === 'switch2'
 && modo.min === 2 && modo.max === 2 && modo.fonte.startsWith('https://') && /^2026-(11-28|12-02)$/.test(modo.data)));
assert.equal(listar({ gameshare: true, plataformas: new Set(['switch1']) }).length, 0);
assert.equal(listar({ gameshare: true, plataformas: new Set(['ps5']) }).length, 0);
assert.deepEqual(ids(listar({ gameshare: true, plataformas: new Set(['switch1', 'switch2']) })), ids(compartilhados));
assert.equal(listar({ gameshare: true, multiplayer: 'online' }).length, 0);
const gameshareGratis = listar({ gameshare: true, gratis: true, soCoop: false });
assert(gameshareGratis.some(({ jogo }) => jogo.id === 'super-mario-3d-world-plus-bowsers-fury'));
assert(gameshareGratis.some(({ jogo }) => jogo.id === 'super-mario-wonder-switch-2-edition'));
assert(!gameshareGratis.some(({ jogo }) => jogo.id === 'split-fiction'), 'Coleção sem plataforma não comprova licença Switch 2');
assert(!gameshareGratis.some(({ jogo }) => jogo.id === 'captain-toad-treasure-tracker'), 'GameShare ainda exige o jogo no anfitrião');

assert(dados.familia.assinaturasJogos.includes('PlayStation Plus Essential'));
const plusEssential = dados.jogos.flatMap((j) => j.modos).filter((m) => m.servico?.startsWith('PlayStation Plus Essential'));
assert(plusEssential.length > 0);
assert(plusEssential.every((m) => m.acesso === 'incluido'));
const sackboyPs = dados.jogos.find((j) => j.id === 'sackboy-a-big-adventure')?.modos.filter((m) => ['ps4', 'ps5'].includes(m.plataforma)) ?? [];
assert(sackboyPs.length > 0 && sackboyPs.every((m) => m.acesso === 'incluido'));
const plusExtra = dados.jogos.flatMap((j) => j.modos).filter((m) => m.servico?.startsWith('PlayStation Plus Extra'));
assert(plusExtra.length > 0);
assert(plusExtra.every((m) => m.acesso !== 'incluido'));
const onlinePs = dados.jogos.flatMap((j) => j.modos).filter((m) => m.assinaturaOnline === 'PlayStation Plus');
assert(onlinePs.length > 0 && onlinePs.every((m) => !m.custoOnline));
const splitPs5 = dados.jogos.find((j) => j.id === 'split-fiction')?.modos.filter((m) => m.plataforma === 'ps5') ?? [];
assert(splitPs5.length > 0 && splitPs5.every((m) => m.acesso === 'tenho'));
assert(!listar({ gratis: true, multiplayer: 'online' }).some(({ modo }) => modo.custoOnline));
assert(dados.jogos.some((j) => j.modos.some((m) => m.plataforma === 'netflix' && m.acesso === 'incluido')));
assert(dados.jogos.every((j) => j.modos.every((m) => ['local', 'online'].includes(m.multiplayer))));
assert(dados.jogos.every((j) => j.modos.every((m) => !m.aConfirmar || m.max !== null)), 'Limite desconhecido não deve virar capacidade infinita');

const consulta = 'jogos cooperativos pra dois jogadores, tiago e luna';
const pedido = interpretarBusca(consulta);
assert.equal(pedido.numero, 2);
assert.equal(pedido.texto, '');
assert.deepEqual([...pedido.pessoas].sort(), ['luna', 'tiago']);
const buscar = (texto) => buscarNoCatalogo(dados, texto).flatMap((g) => g.resultados.map((r) => r.ficha.id)).sort();
assert.deepEqual(buscar(consulta), buscar('jogos cooperativos pra dois jogadores, tiago'));
assert(buscar('jogos cooperativos GameShare local para 2 jogadores').length >= 7);
assert(buscar('jogos cooperativos online para 2 jogadores').length > 0);
const filmes = separarFilmes(dados, { pessoas: new Set(['tiago', 'elisa', 'luna']), busca: '', gratis: true, aba: 'companhia' });
assert(filmes.recomendados.some((f) => !f.extra));
console.log(`Filtros conferidos: ${listar().length} cooperativos sem filtros por pessoa/idade; Metacritic decrescente; plataformas agrupadas; ${compartilhados.length} cooperativos com GameShare local.`);
