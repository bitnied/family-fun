import { interpretarBusca, normalizar, pontuarBusca } from './busca.js';

const acessoJogo = { tenho: 5, incluido: 4, gratis: 4, edicao: 2, assinatura: 1, comprar: 0 };
export const semCusto = (acesso) => ['tenho', 'incluido', 'gratis'].includes(acesso);

const recepcaoLiteraria = { rave: 4, positive: 3, mixed: 2, pan: 1 };

function valorCritica(ficha) {
  return ficha.critica?.valor ?? recepcaoLiteraria[ficha.critica?.categoria] ?? -1;
}

function ordenarPorCritica(itens, ficha = (item) => item) {
  return [...itens].sort((a, b) => valorCritica(ficha(b)) - valorCritica(ficha(a)));
}


function combinaFilme(filme, pessoas, familia, restringirIdade) {
  const menor = familia.pessoas.find((pessoa) => pessoas.includes(pessoa.id) && pessoa.id === 'luna');
  if (menor) {
    return pessoas.every((id) => filme.pessoas.includes(id))
      && (!restringirIdade || (filme.idade != null && filme.idade <= menor.idade));
  }
  if (pessoas.length === 0) return true;
  if (pessoas.length === 2) return pessoas.every((id) => filme.pessoas.includes(id));
  if (pessoas[0] === 'elisa') return filme.pessoas.includes('elisa');
  return filme.pessoas.includes('tiago');
}

function notaIMDb(filme) {
  return filme.nota ?? -1;
}

function ordenarFilmes(a, b, ordem, desempate = () => 0) {
  const principal = ordem === 'imdb' ? notaIMDb(b) - notaIMDb(a)
    : ordem === 'ano' ? Number(b.ano) - Number(a.ano)
      : ordem === 'tempo' ? (a.minutos ?? 1e9) - (b.minutos ?? 1e9) : 0;
  return principal || desempate(a, b);
}

function relevanciaFilme(filme, texto) {
  return pontuarBusca(texto, [filme.titulo, filme.tituloIngles, filme.tituloOriginal],
    [filme.direcao, filme.ano, filme.streaming, ...(filme.climas || []), ...(filme.temas || [])]);
}

export function separarFilmes(dados, estado) {
  const grupo = dados.familia.pessoas.filter((pessoa) => estado.pessoas.has(pessoa.id));
  const pessoas = grupo.map((pessoa) => pessoa.id);
  const ordem = dados.ordemFilmes[pessoas.join('-')] || [];
  const gostos = grupo.flatMap((pessoa) => pessoa.filmes);
  const achou = (filme) => relevanciaFilme(filme, estado.busca) > 0;
  const filtrar = (filme) => !filme.concluido && achou(filme)
    && (!estado.gratis || semCusto(filme.acesso))
    && (!estado.servico || filme.servicos.includes(estado.servico))
    && (!estado.tipo || filme.tipo === estado.tipo)
    && (!estado.clima || filme.climas?.includes(estado.clima))
    && (!estado.tempo || (filme.minutos && filme.minutos <= estado.tempo));
  const catalogo = dados.filmes.filter(filtrar);
  const pontuar = (filme) => {
    const posicao = ordem.indexOf(filme.titulo);
    const curadoria = posicao < 0 ? 0 : 24 - 2 * posicao;
    const aderencia = gostos.filter((gosto) => filme.climas?.includes(gosto) || filme.temas?.includes(gosto)).length;
    const etiqueta = filme.pessoas.length === pessoas.length && filme.pessoas.every((id) => pessoas.includes(id));
    return curadoria + 4 * aderencia + 5 * etiqueta + 9 * semCusto(filme.acesso) + (filme.nota || 0);
  };
  const companhia = catalogo.filter((filme) => combinaFilme(filme, pessoas, dados.familia,
    estado.restringirIdade ?? dados.familia.filtros?.restringirIdade ?? false))
    .sort((a, b) => ordenarFilmes(a, b, estado.ordenacao, (x, y) => pontuar(y) - pontuar(x)));
  const recomendados = companhia;
  return {
    recomendados,
    lista: estado.aba === 'vistos'
      ? dados.filmes.filter((filme) => filme.concluido && achou(filme)).sort((a, b) => b.concluido.localeCompare(a.concluido))
      : estado.aba === 'todos' ? catalogo.sort((a, b) => ordenarFilmes(a, b, estado.ordenacao)) : recomendados,
  };
}

// Metacritic é a nota principal; o OpenCritic (também /100, de crítica) cobre os jogos sem Metascore.
export const notaJogo = (jogo) => jogo.critica?.valor ?? jogo.opencritic?.valor ?? -1;

export function capacidade(modo, plataforma) {
  if (modo.max === null) return Infinity;
  if (modo.multiplayer === 'online' || modo.aparelhos) return modo.max;
  if (modo.controle !== 'individual' || plataforma.controles === null) return modo.max;
  return Math.min(modo.max, plataforma.controles);
}

function encaixe(modo, estado, plataforma) {
  if (modo.aConfirmar || modo.min == null || estado.numero < modo.min) return '';
  if (estado.leo === 'turnos' && !modo.rodadas) return '';
  const limite = capacidade(modo, plataforma);
  if (limite >= estado.numero) return 'todos';
  if (!estado.todos && modo.rodadas && limite >= modo.min) return 'rodizio';
  return '';
}

export function minutosJogo(modo, numero, plataforma, grupo) {
  if (!modo.tempo) return null;
  const limite = capacidade(modo, plataforma);
  return modo.tempo.minutos * (grupo === 'rodizio' ? Math.ceil(numero / limite) : 1);
}

export function separarJogos(dados, estado) {
  const plataformas = dados.familia.plataformas;
  const pontuar = ({ jogo, modo, encaixe: grupo }) => {
    const experiencia = estado.iniciantes && jogo.facil ? 16 : 0;
    const pausa = estado.leo === 'turnos' && modo.turnos ? 12 : 0;
    return 100 * (grupo === 'todos') + 6 * acessoJogo[modo.acesso] + 2 * jogo.curadoria
      + experiencia + pausa + (jogo.desejado ? 2 : 0) + (modo.plataforma === 'switch2' ? 1 : 0);
  };
  const ordenar = (a, b) => pontuar(b) - pontuar(a) || a.jogo.titulo.localeCompare(b.jogo.titulo, 'pt-BR');
  const fichas = dados.jogos.flatMap((jogo) => {
    if (!relevanciaJogo(jogo, estado.busca)) return [];
    if (estado.soCoop && !jogo.coop) return [];
    const selecionadas = estado.plataformas || new Set();
    const modos = jogo.modos.filter((modo) => (!selecionadas.size
      || (modo.aparelhos ? modo.aparelhos.every((id) => selecionadas.has(id)) : selecionadas.has(modo.plataforma)))
      && (!estado.plataformasBusca || estado.plataformasBusca.includes(modo.plataforma))
      && (!estado.multiplayer || modo.multiplayer === estado.multiplayer)
      && (!estado.gameshare || modo.gameshare === true)
      && (!estado.celular || modo.controle === 'celular')
      && (!estado.gratis || (semCusto(modo.acesso) && !modo.custoOnline)));
    if (!modos.length) return [];
    const opcoes = modos.map((modo) => ({
      jogo, modo, modos, encaixe: encaixe(modo, estado, plataformas[modo.plataforma]),
    })).map((opcao) => ({
      ...opcao,
      minutos: minutosJogo(opcao.modo, estado.numero, plataformas[opcao.modo.plataforma], opcao.encaixe),
    })).filter((opcao) => !estado.tempo || (opcao.minutos != null && opcao.minutos <= estado.tempo));
    if (!opcoes.length) return [];
    const melhor = opcoes.sort(ordenar)[0];
    return [{ ...melhor, modos: opcoes.filter((opcao) => !melhor.encaixe || opcao.encaixe).map((opcao) => opcao.modo) }];
  }).sort(ordenar);
  const ordem = estado.ordenacao ?? 'critica';
  const campoNota = { opencritic: 'opencritic', comunidade: 'comunidadeDeku', usuarios: 'usuariosMetacritic' }[ordem];
  const valor = ordem === 'critica' ? ({ jogo }) => notaJogo(jogo)
    : ordem === 'recentes' ? ({ jogo }) => Number(String(jogo.dataLancamento || jogo.ano || '').replace(/\D/g, '').padEnd(8, '0').slice(0, 8)) || (jogo.lancado ? 0 : 99999999)
      : campoNota ? ({ jogo }) => jogo[campoNota]?.valor ?? -1 : null;
  const lista = valor ? [...fichas].sort((a, b) => valor(b) - valor(a)) : fichas;
  const recomendados = lista.filter((ficha) => ficha.encaixe);
  return { recomendados, lista: estado.aba === 'acervo' ? lista : recomendados };
}


export function separarLeitura(dados, estado) {
  const grupo = dados.familia.pessoas.filter((pessoa) => estado.pessoas.has(pessoa.id));
  const autores = grupo.flatMap((pessoa) => pessoa.autores || []);
  const lista = dados.leitura.flatMap((obra) => {
    if (obra.concluido || !relevanciaLeitura(obra, estado.busca)) return [];
    const edicoes = obra.edicoes.filter((edicao) => !estado.formato || edicao.formato === estado.formato);
    if (estado.gratis && !edicoes.some((edicao) => semCusto(edicao.acesso))) return [];
    return edicoes.length || (!obra.edicoes.length && !estado.formato) ? [{ ...obra, edicoes }] : [];
  });
  const encaixa = (obra) => grupo.every(({ id }) => obra.pessoas.includes(id));
  const pontuar = (obra) => 10 * autores.filter((autor) => autor === obra.autor).length
    + 5 * obra.edicoes.some((edicao) => semCusto(edicao.acesso)) + (obra.curadoria || 0);
  const curadoria = [...lista].sort((a, b) => pontuar(b) - pontuar(a));
  const ordenados = estado.ordenacao === 'critica' ? ordenarPorCritica(curadoria)
    : estado.ordenacao === 'leitores' ? [...curadoria].sort((a, b) => (b.leitores?.valor ?? -1) - (a.leitores?.valor ?? -1)) : curadoria;
  const recomendados = ordenados.filter(encaixa);
  return { recomendados, lista: estado.aba === 'todos' ? ordenados : recomendados };
}


function relevanciaJogo(jogo, texto) {
  return pontuarBusca(texto, [jogo.titulo], [...jogo.generos, ...jogo.qualidades]);
}

function relevanciaLeitura(obra, texto) {
  return pontuarBusca(texto, [obra.titulo, obra.autor], obra.edicoes.map((edicao) => edicao.tipo));
}

function buscarFilmes(dados, pedido) {
  const { pessoas, texto, tipo, servico, tempo, gratis } = pedido;
  return dados.filmes.filter((filme) => (!tipo || filme.tipo === tipo)
    && (!servico || normalizar(filme.streaming || '').includes(normalizar(servico)))
    && (!tempo || (filme.minutos && filme.minutos <= tempo))
    && (!gratis || (semCusto(filme.acesso) && (!servico || filme.acesso === 'gratis' || filme.servicos.includes(servico))))
    && (!pessoas.size || (!filme.concluido && combinaFilme(filme, [...pessoas], dados.familia,
      dados.familia.filtros?.restringirIdade ?? false))))
    .map((ficha) => ({ ficha, relevancia: relevanciaFilme(ficha, texto) }))
    .filter(({ relevancia }) => relevancia);
}

function buscarJogos(dados, pedido) {
  const { texto, plataformas, numero, tempo, celular, soCoop, gratis, multiplayer, gameshare } = pedido;
  const plataformasBusca = plataformas || (pedido.servico === 'Netflix' ? ['netflix'] : undefined);
  const estado = { busca: texto, plataformasBusca, numero: numero || 4,
    tempo, celular, soCoop, gratis, multiplayer, gameshare, todos: Boolean(numero), aba: 'acervo', ordenacao: 'critica' };
  return separarJogos(dados, estado).lista
    .filter((item) => !numero || item.encaixe === 'todos')
    .map((item) => ({ ficha: item.jogo, modo: item.modo, jogo: item, relevancia: relevanciaJogo(item.jogo, texto) }));
}

function buscarLeitura(dados, pedido) {
  const estado = { pessoas: pedido.pessoas, formato: pedido.formato, busca: pedido.texto,
    gratis: pedido.gratis, aba: 'companhia' };
  const lidos = pedido.gratis || pedido.formato || pedido.pessoas.size ? []
    : dados.leitura.filter((obra) => obra.concluido && relevanciaLeitura(obra, pedido.texto));
  return [...separarLeitura(dados, estado).lista, ...lidos]
    .map((obra) => ({ ficha: obra, relevancia: relevanciaLeitura(obra, pedido.texto) }));
}

export function buscarNoCatalogo(dados, consulta) {
  const pedido = interpretarBusca(consulta);
  if (!pedido) return [];
  const { secao, plataformas, numero, servico, tempo, celular, soCoop, formato, multiplayer, gameshare } = pedido;
  const secaoImplicita = plataformas || numero || celular || soCoop || multiplayer || gameshare ? 'jogos' : formato ? 'leitura' : '';
  const filtroSecao = secao || secaoImplicita;
  const acoes = {
    filmes: buscarFilmes,
    jogos: buscarJogos,
    leitura: buscarLeitura,
  };
  return Object.entries(acoes)
    .filter(([nome]) => filtroSecao ? nome === filtroSecao
      : !(servico && (nome === 'leitura' || (nome === 'jogos' && servico !== 'Netflix'))) && !(tempo && nome === 'leitura'))
    .map(([sec, buscar]) => ({
      secao: sec,
      resultados: buscar(dados, pedido).sort((a, b) => sec === 'filmes'
        ? b.relevancia - a.relevancia || notaIMDb(b.ficha) - notaIMDb(a.ficha)
        : b.relevancia - a.relevancia || (sec === 'jogos' ? notaJogo(b.ficha) - notaJogo(a.ficha) : 0)),
    }))
    .filter(({ resultados }) => resultados.length);
}
