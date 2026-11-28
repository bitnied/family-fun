export const normalizar = (valor = '') => valor.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

const acessoJogo = { tenho: 5, incluido: 4, gratis: 4, edicao: 2, assinatura: 1, comprar: 0 };
export const semCusto = (acesso) => ['tenho', 'incluido', 'gratis'].includes(acesso);

const recepcaoLiteraria = { rave: 4, positive: 3, mixed: 2, pan: 1 };

function valorCritica(ficha) {
  return ficha.critica?.valor ?? recepcaoLiteraria[ficha.critica?.categoria] ?? -1;
}

function ordenarPorCritica(itens, ficha = (item) => item) {
  return [...itens].sort((a, b) => valorCritica(ficha(b)) - valorCritica(ficha(a)));
}


function combinaFilme(filme, pessoas, familia, aceitarIdade) {
  const menor = familia.pessoas.find((pessoa) => pessoas.includes(pessoa.id) && pessoa.id === 'luna');
  if (menor) {
    return pessoas.every((id) => filme.pessoas.includes(id))
      && (aceitarIdade || (filme.idade != null && filme.idade <= menor.idade));
  }
  if (pessoas.length === 0) return true;
  if (pessoas.length === 2) return pessoas.every((id) => filme.pessoas.includes(id));
  if (pessoas[0] === 'elisa') return filme.pessoas.includes('elisa');
  return filme.pessoas.includes('tiago');
}

export function separarFilmes(dados, estado) {
  const grupo = dados.familia.pessoas.filter((pessoa) => estado.pessoas.has(pessoa.id));
  const pessoas = grupo.map((pessoa) => pessoa.id);
  const ordem = dados.ordemFilmes[pessoas.join('-')] || [];
  const gostos = grupo.flatMap((pessoa) => pessoa.filmes);
  const busca = normalizar(estado.busca.trim());
  const achou = (filme) => normalizar([filme.titulo, filme.tituloOriginal, filme.direcao].join(' ')).includes(busca);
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
    const aderencia = gostos.filter((gosto) => filme.climas?.includes(gosto)).length;
    const etiqueta = filme.pessoas.length === pessoas.length && filme.pessoas.every((id) => pessoas.includes(id));
    return curadoria + 4 * aderencia + 5 * etiqueta + 9 * semCusto(filme.acesso) + (filme.nota || 0);
  };
  const companhia = catalogo.filter((filme) => combinaFilme(filme, pessoas, dados.familia, estado.aceitarIdade))
    .sort((a, b) => pontuar(b) - pontuar(a));
  const recomendados = estado.ordenacao === 'critica' ? ordenarPorCritica(companhia) : companhia;
  return {
    recomendados,
    lista: estado.aba === 'vistos'
      ? dados.filmes.filter((filme) => filme.concluido && achou(filme)).sort((a, b) => b.concluido.localeCompare(a.concluido))
      : estado.aba === 'todos' ? (estado.ordenacao === 'critica' ? ordenarPorCritica(catalogo) : catalogo) : recomendados,
  };
}

export function capacidade(modo, plataforma) {
  if (modo.max === null) return Infinity;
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
  const grupoFamilia = dados.familia.pessoas.filter((pessoa) => estado.pessoas.has(pessoa.id));
  const menor = grupoFamilia.find((pessoa) => pessoa.id === 'luna');
  const gostos = grupoFamilia.flatMap((pessoa) => pessoa.jogos);
  const plataformas = dados.familia.plataformas;
  const busca = normalizar(estado.busca.trim());
  const pontuar = ({ jogo, modo, encaixe: grupo }) => {
    const experiencia = estado.iniciantes && jogo.facil ? 16 : 0;
    const pausa = estado.leo === 'turnos' && modo.turnos ? 12 : 0;
    const qualidades = [...jogo.qualidades, ...(jogo.coop ? ['coop'] : [])];
    const preferencias = 4 * gostos.filter((gosto) => qualidades.includes(gosto)).length;
    return 100 * (grupo === 'todos') + 6 * acessoJogo[modo.acesso] + 2 * jogo.curadoria
      + experiencia + pausa + preferencias + (jogo.desejado ? 2 : 0) + (modo.plataforma === 'switch2' ? 1 : 0);
  };
  const ordenar = (a, b) => pontuar(b) - pontuar(a) || a.jogo.titulo.localeCompare(b.jogo.titulo, 'pt-BR');
  const fichas = dados.jogos.flatMap((jogo) => {
    if (!normalizar([jogo.titulo, ...jogo.generos].join(' ')).includes(busca)) return [];
    if (estado.soCoop && !jogo.coop) return [];
    if (menor && !estado.aceitarIdade && (jogo.idade == null || jogo.idade > menor.idade)) return [];
    const modos = jogo.modos.filter((modo) => (!estado.plataforma || modo.plataforma === estado.plataforma)
      && (!estado.celular || modo.controle === 'celular')
      && (!estado.gratis || semCusto(modo.acesso)));
    if (!modos.length) return [];
    const opcoes = modos.map((modo) => ({
      jogo, modo, modos, encaixe: jogo.lancado ? encaixe(modo, estado, plataformas[modo.plataforma]) : '',
    })).map((opcao) => ({
      ...opcao,
      minutos: minutosJogo(opcao.modo, estado.numero, plataformas[opcao.modo.plataforma], opcao.encaixe),
    })).filter((opcao) => !estado.tempo || (opcao.minutos != null && opcao.minutos <= estado.tempo));
    return opcoes.length ? [opcoes.sort(ordenar)[0]] : [];
  }).sort(ordenar);
  const lista = estado.ordenacao === 'critica' ? ordenarPorCritica(fichas, (ficha) => ficha.jogo) : fichas;
  const recomendados = lista.filter((ficha) => ficha.encaixe);
  return { recomendados, lista: estado.aba === 'acervo' ? lista : recomendados };
}


export function separarLeitura(dados, estado) {
  const grupo = dados.familia.pessoas.filter((pessoa) => estado.pessoas.has(pessoa.id));
  const busca = normalizar(estado.busca.trim());
  const autores = grupo.flatMap((pessoa) => pessoa.autores || []);
  const lista = dados.leitura.flatMap((obra) => {
    if (!normalizar(obra.titulo + ' ' + obra.autor).includes(busca)) return [];
    const edicoes = obra.edicoes.filter((edicao) => (!estado.formato || edicao.formato === estado.formato)
      && (!estado.gratis || edicao.formato !== 'audible' || semCusto(edicao.acesso)));
    return edicoes.length ? [{ ...obra, edicoes }] : [];
  });
  const encaixa = (obra) => grupo.every(({ id }) => obra.pessoas.includes(id));
  const pontuar = (obra) => 10 * autores.filter((autor) => autor === obra.autor).length
    + 5 * obra.edicoes.some((edicao) => semCusto(edicao.acesso)) + (obra.curadoria || 0);
  const curadoria = [...lista].sort((a, b) => pontuar(b) - pontuar(a));
  const ordenados = estado.ordenacao === 'critica' ? ordenarPorCritica(curadoria) : curadoria;
  const recomendados = ordenados.filter(encaixa);
  return { recomendados, lista: estado.aba === 'todos' ? ordenados : recomendados };
}
