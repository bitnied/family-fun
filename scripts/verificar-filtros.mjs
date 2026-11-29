/** Execute após python3 scripts/build.py: node scripts/verificar-filtros.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buscarNoCatalogo, capacidade, separarFilmes, separarJogos } from '../web/recomendacao.js';
import { interpretarBusca } from '../web/busca.js';

const dados = JSON.parse(fs.readFileSync(new URL('../dist/catalogo.json', import.meta.url)));
const estado = { pessoas: new Set(['tiago', 'luna']), numero: 2, busca: '', soCoop: true,
  aba: 'acervo', ordenacao: 'critica' };
const listar = (filtros = {}) => separarJogos(dados, { ...estado, ...filtros }).lista;
const ids = (lista) => lista.map(({ jogo }) => jogo.id).sort();
assert.equal(dados.familia.pessoas.find((p) => p.id === 'luna').idade, 9);
assert.equal(dados.familia.filtros.restringirIdade, false);
assert.deepEqual(ids(listar()), ids(listar({ pessoas: new Set(['tiago']) })), 'Luna não deve excluir jogos por idade no padrão');
const restritos = listar({ restringirIdade: true });
assert(restritos.length < listar().length);
assert(restritos.every(({ jogo }) => jogo.idade != null && jogo.idade <= 9));
assert(listar().some(({ jogo }) => jogo.idade == null));
assert(listar().some(({ jogo }) => jogo.idade > 9));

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
 && modo.min === 2 && modo.max === 2 && modo.fonte.startsWith('https://') && modo.data === '2026-11-28'));
assert.equal(listar({ gameshare: true, plataformas: new Set(['switch1']) }).length, 0);
assert.equal(listar({ gameshare: true, plataformas: new Set(['ps5']) }).length, 0);
assert.deepEqual(ids(listar({ gameshare: true, plataformas: new Set(['switch1', 'switch2']) })), ids(compartilhados));
assert.equal(listar({ gameshare: true, multiplayer: 'online' }).length, 0);
const gameshareGratis = listar({ gameshare: true, gratis: true, soCoop: false });
assert(gameshareGratis.some(({ jogo }) => jogo.id === 'super-mario-3d-world-plus-bowsers-fury'));
assert(gameshareGratis.some(({ jogo }) => jogo.id === 'super-mario-wonder-switch-2-edition'));
assert(!gameshareGratis.some(({ jogo }) => jogo.id === 'split-fiction'), 'Coleção sem plataforma não comprova licença Switch 2');
assert(!gameshareGratis.some(({ jogo }) => jogo.id === 'captain-toad-treasure-tracker'), 'GameShare ainda exige o jogo no anfitrião');

assert(!dados.familia.assinaturasJogos.some((s) => s.startsWith('PlayStation Plus')));
const plus = dados.jogos.flatMap((j) => j.modos).filter((m) => m.servico?.startsWith('PlayStation Plus'));
assert(plus.length > 0);
assert(plus.every((m) => m.acesso !== 'incluido'));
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
console.log(`Filtros conferidos: ${restritos.length} jogos com restrição de idade; ${listar().length} sem restrição; ${compartilhados.length} cooperativos com GameShare local.`);
