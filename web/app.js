import { buscarNoCatalogo, capacidade, notaJogo, separarFilmes, separarJogos, separarLeitura, semCusto } from './recomendacao.js';

const paths = {
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4 4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M10 3.6h4l.6 2.2 1.4.8 2.2-.6 2 3.5-1.6 1.6v1.7l1.6 1.6-2 3.5-2.2-.6-1.4.8-.6 2.3h-4l-.6-2.3-1.4-.8-2.2.6-2-3.5 1.6-1.6v-1.7L3.8 9.5l2-3.5 2.2.6 1.4-.8.6-2.2Z"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4"/>',
  game: '<path d="M7.5 7h9a4.2 4.2 0 0 1 4.1 3.4l1 5.5a2.2 2.2 0 0 1-3.6 2l-3-2.4H9l-3 2.4a2.2 2.2 0 0 1-3.6-2l1-5.5A4.2 4.2 0 0 1 7.5 7Z"/><path d="M6 11h5m-2.5-2.5v5m7-1.5h.02m3-1.5h.02"/>',
  book: '<path d="M12 6c-2.8-2-6-2.5-9-1v14c3-1.5 6.2-1 9 1 2.8-2 6-2.5 9-1V5c-3-1.5-6.2-1-9 1Zm0 0v14"/>',
  sliders: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="#1b1b29"/><circle cx="16" cy="12" r="2" fill="#1b1b29"/><circle cx="10" cy="18" r="2" fill="#1b1b29"/>',
  tick: '<path d="m5 12 4 4L19 6"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.500a5.500 5.500 0 0 1 0 11H11"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  play: '<path d="M8 5.5v13l11-6.5-11-6.5Z"/>',
  shuffle: '<path d="M3 7h3c2 0 3.3.9 4.4 2.6l3.2 4.8c1.1 1.7 2.4 2.600 4.400 2.600h3m0 0-2.500-2.500M21 17l-2.500 2.500M3 17h3c1.300 0 2.300-.4 3.100-1.200M21 7h-3c-1.300 0-2.300.4-3.100 1.200M21 7l-2.500-2.500M21 7l-2.500 2.500"/>',
};
const icon = (nome) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[nome]}</svg>`;
const $ = (seletor) => document.querySelector(seletor);
const escapar = (valor = '') => String(valor ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dataBR = (data) => data?.split('-').reverse().join('/');
const link = (url, texto) => url?.startsWith('https://') ? `<a href="${escapar(url)}" target="_blank" rel="noopener noreferrer">${escapar(texto)} ↗</a>` : '';
const pontos = (...valores) => valores.filter(Boolean).map(escapar).join(' · ');
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const decimal = (valor) => valor.toFixed(1).replace('.', ',');
const hoje = () => new Date().toLocaleDateString('sv-SE');
const youtube = (consulta) => `https://www.youtube.com/results?search_query=${encodeURIComponent(consulta)}`;

const tipoNome = { filme: 'Filme', serie: 'Série' };
const acessoNome = { tenho: 'Já temos', incluido: 'Incluído', gratis: 'Grátis', edicao: 'Edição a confirmar', assinatura: 'Requer assinatura', comprar: 'Comprar' };
const controleNome = { celular: 'Celular como controle', compartilhado: 'Controle compartilhado', individual: 'Um controle por pessoa', dispositivos: 'Dispositivos do grupo' };
const formatos = { audible: 'Audible', kindle: 'Kindle' };
const grauCritica = { rave: 'Crítica entusiasmada', positive: 'Crítica positiva', mixed: 'Crítica dividida', pan: 'Crítica negativa' };
const temposFilmes = [[0, 'Qualquer duração'], [30, 'Até 30 min'], [60, 'Até 1 hora'], [90, 'Até 1h30'], [120, 'Até 2 horas'], [180, 'Até 3 horas']];
const temposJogos = [[0, 'Qualquer duração'], [10, 'Até 10 min'], [15, 'Até 15 min'], [30, 'Até 30 min'], [45, 'Até 45 min'], [60, 'Até 1 hora'], [90, 'Até 1h30'], [120, 'Até 2 horas']];
const PASSO = 30;

const elementos = $('#app');
const campoBusca = $('#termo-busca');
const botaoLimpar = $('#limpar-busca');
const aviso = $('#aviso');
const dialogo = $('#configuracoes');
const confirmacao = $('#confirmacao');
let acaoConfirmacao = null;

const padrao = {
  filmes: () => ({ pessoas: new Set(), gratis: false, restringirIdade: false, aba: 'companhia', busca: '', tipo: '', servico: '', tempo: 0, ordenacao: 'imdb', clima: '' }),
  jogos: () => ({ gratis: false, busca: '', numero: 0, leo: '', iniciantes: false, todos: false, soCoop: false, celular: false, plataformas: new Set(), multiplayer: '', gameshare: false, tempo: 0, ordenacao: 'critica' }),
  leitura: () => ({ pessoas: new Set(), gratis: false, formato: '', ordenacao: '', aba: 'companhia', busca: '' }),
};
const estados = Object.fromEntries(Object.entries(padrao).map(([secao, criar]) => [secao, criar()]));
const visao = { filmes: 'ativos', jogos: 'ativos', leitura: 'ativos' };
const limites = { filmes: PASSO, jogos: PASSO, leitura: PASSO };
const abertos = new Set();
const registro = new Map();
let pagina = '';
let dados;
let cacheJogos;
let filtrosAbertos = matchMedia('(min-width: 641px)').matches;

/* ---------- Preferências e marcações salvas no aparelho ---------- */

function lerLocal(chave, reserva) {
  try {
    return JSON.parse(localStorage.getItem(chave)) ?? reserva;
  } catch {
    return reserva;
  }
}
function salvarLocal(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // Sem armazenamento, as escolhas valem só durante a visita.
  }
}
const configuracoes = { idioma: lerLocal('family-fun-configuracoes', {}).idioma === 'en' ? 'en' : 'pt' };
let marcas = lerLocal('family-fun-marcados', {});
if (!marcas || typeof marcas !== 'object' || Array.isArray(marcas)) marcas = {};

// Uma marcação é a data (texto) ou { data, temporadas } nas séries; { removido } tira do histórico um título já registrado.
function marca(chave) {
  const valor = marcas[chave];
  if (!valor) return null;
  return typeof valor === 'string' ? { data: valor } : valor;
}
const porTemporada = (secao, bruto) => secao === 'filmes' && bruto.tipo === 'serie' && !/Temporada \d/.test(bruto.titulo);
function situacao(secao, bruto) {
  const m = marca(`${secao}:${secoes[secao].id(bruto)}`);
  const total = porTemporada(secao, bruto) ? bruto.temporadas || 0 : 0;
  if (bruto.concluido) {
    if (m?.removido) return { fixo: true, feito: false, removido: true, total };
    return { fixo: true, feito: true, data: bruto.concluido, vistas: m?.temporadas ?? bruto.temporadasVistas ?? 0, total };
  }
  if (!m) return { feito: false, vistas: 0, total };
  const vistas = m.temporadas || 0;
  // Com temporadas ainda por ver, a série continua na lista principal.
  return { feito: !(vistas && total && vistas < total), data: m.data, vistas, total };
}
const faixa = (n) => n === 1 ? '1' : `1–${n}`;
function temporadasVistas({ vistas, total }) {
  return `${vistas === 1 ? 'Vista: temporada' : 'Vistas: temporadas'} ${faixa(vistas)}${total ? ` de ${total}` : ''}`;
}
function blocoTemporadas(secao, bruto) {
  if (!porTemporada(secao, bruto)) return '';
  const { vistas, total, fixo } = situacao(secao, bruto);
  const quantas = total || Math.max(vistas + 1, 3);
  const botoes = Array.from({ length: quantas }, (_, i) => `<button type="button" class="chip season" data-action="temporada" data-value="${i + 1}" aria-pressed="${i < vistas}" aria-label="Vi até a temporada ${i + 1}">${i + 1}</button>`).join('');
  return `<div class="seasons">
    <span class="filter-label">Temporadas vistas${total ? ` · ${vistas} de ${total}` : ''}</span>
    <div class="chips" role="group" aria-label="Temporadas vistas">${botoes}${vistas ? `<button type="button" class="link-button" data-action="temporada" data-value="0">${fixo ? 'Tirar de Vistos' : 'Nenhuma'}</button>` : ''}</div>
    <p class="help">Toque na última temporada que vocês viram.${total ? '' : ' Total de temporadas a confirmar.'}</p>
  </div>`;
}
function detalhesCartao(secao, bruto) {
  const s = situacao(secao, bruto);
  const sair = s.feito && !(porTemporada(secao, bruto) && s.vistas)
    ? `<p><button type="button" class="link-button" data-action="marcar">${icon('undo')}Tirar de ${secoes[secao].abas[1]}</button></p>` : '';
  return blocoTemporadas(secao, bruto) + secoes[secao].detalhes(bruto) + sair;
}

/* ---------- Peças de interface ---------- */

function chip(acao, valor, texto, ativo) {
  return `<button type="button" class="chip" data-action="${acao}" data-value="${escapar(valor)}" aria-pressed="${Boolean(ativo)}">${ativo ? icon('tick') : ''}${escapar(texto)}</button>`;
}
function select(id, label, opcoes, estado) {
  return `<label class="select"><span class="visually-hidden">${escapar(label)}</span><select data-setting="${id}">${opcoes.map(([valor, texto]) => `<option value="${escapar(valor)}" ${String(valor) === String(estado[id]) ? 'selected' : ''}>${escapar(texto)}</option>`).join('')}</select></label>`;
}
function minutosTexto(minutos) {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return horas ? `${horas}h${resto ? String(resto).padStart(2, '0') : ''}` : `${resto} min`;
}
const idade = (valor) => valor === 0 ? 'Livre' : valor == null ? '' : `${valor} anos`;
const nomes = (ids) => dados.familia.pessoas.filter((pessoa) => ids.includes(pessoa.id)).map((pessoa) => pessoa.nome);
const tituloFilme = (filme) => configuracoes.idioma === 'en' ? (filme.tituloIngles || filme.titulo) : filme.titulo;
function notaCritica(critica) {
  if (!critica) return '';
  if (critica.categoria) return `Book Marks · ${grauCritica[critica.categoria]}`;
  return `${critica.nome} ${critica.valor}${critica.nome === 'Rotten Tomatoes' ? '%' : '/100'}`;
}

/* ---------- Filmes e séries ---------- */

function acessoFilme(filme) {
  const texto = filme.streaming || '';
  const primeiro = texto.split(' (')[0];
  if (filme.acesso === 'gratis') return { texto: `Grátis · ${primeiro}`, tom: 'ready' };
  if (filme.acesso === 'incluido') return { texto: `Incluído · ${filme.servicos.join(', ')}`, tom: 'ready' };
  if (/^Disponibilidade/i.test(texto)) return { texto: 'Disponibilidade a conferir', tom: 'quiet' };
  if (/^Cinemas/i.test(texto)) return { texto: 'Nos cinemas', tom: 'caution' };
  if (/Nenhuma oferta/i.test(texto)) return { texto: 'Sem streaming no Brasil', tom: 'quiet' };
  if (/\((?:incluído|assinatura)/i.test(texto)) return { texto: `Outra assinatura · ${primeiro}`, tom: 'caution' };
  if (/canal|canais/i.test(texto)) return { texto: 'Canal adicional pago', tom: 'caution' };
  if (/aluguel/i.test(texto)) return { texto: 'Aluguel ou compra', tom: 'caution' };
  if (/compra/i.test(texto)) return { texto: 'Compra digital', tom: 'caution' };
  return { texto: texto || 'Disponibilidade a conferir', tom: 'quiet' };
}

function resumoFilme(filme) {
  const titulo = tituloFilme(filme);
  const thumb = { imagem: filme.imagem || '', formatoThumb: 'poster', iconeThumb: 'film' };
  if (filme.concluido) {
    return { ...thumb, titulo, nota: { valor: icon('tick'), rotulo: 'Visto' }, meta: pontos(tipoNome[filme.tipo], ...nomes(filme.pessoas)), acesso: { texto: `Visto em ${dataBR(filme.concluido)}`, tom: 'quiet' } };
  }
  const tempo = filme.minutos ? `${minutosTexto(filme.minutos)}${filme.tipo === 'serie' ? `/${filme.duracaoEscopo || 'ep.'}` : ''}` : '';
  return {
    ...thumb,
    titulo, ano: filme.ano,
    nota: { valor: filme.nota == null ? '–' : decimal(filme.nota), rotulo: 'IMDb' },
    meta: pontos(tipoNome[filme.tipo], porTemporada('filmes', filme) && filme.temporadas ? plural(filme.temporadas, 'temporada', 'temporadas') : '', tempo, filme.direcao),
    acesso: acessoFilme(filme),
    etiqueta: filme.favorito ? 'Favorito' : '',
  };
}

function detalhesFilme(filme) {
  if (filme.concluido) return `<p>Da lista de ${escapar(nomes(filme.pessoas).join(', '))}.</p>`;
  const titulo = tituloFilme(filme);
  const alternativo = titulo === filme.titulo ? filme.tituloIngles : filme.titulo;
  return `${filme.motivo ? `<p class="lead">${escapar(filme.motivo)}</p>` : ''}
    <dl>
      <dt>Onde assistir</dt><dd>${escapar(filme.streaming)}${filme.data ? ` <span class="quiet">Consulta em ${dataBR(filme.data)}.</span>` : ''}</dd>
      <dt>Para quem</dt><dd>${escapar(nomes(filme.pessoas).join(', '))}</dd>
      ${filme.direcao ? `<dt>Direção</dt><dd>${escapar(filme.direcao)}</dd>` : ''}
      <dt>Classificação</dt><dd>${filme.idade == null ? 'A confirmar' : idade(filme.idade)}</dd>
      ${filme.critica ? `<dt>Crítica</dt><dd>${escapar(notaCritica(filme.critica))}</dd>` : ''}
      ${alternativo && alternativo !== titulo ? `<dt>Outro título</dt><dd>${escapar(alternativo)}</dd>` : ''}
      ${filme.acessibilidade ? `<dt>Acessibilidade</dt><dd>${escapar(filme.acessibilidade)}</dd>` : ''}
    </dl>
    <p class="links">${link(youtube(`${filme.tituloIngles || filme.titulo} ${filme.ano} trailer`), 'Trailer no YouTube')}${link(filme.fonte, 'Onde assistir')}${link(filme.fonteCredito, 'Créditos')}${link(filme.notaFonte, 'IMDb')}${link(filme.critica?.fonte, filme.critica?.nome || 'Crítica')}${link(filme.idadeFonte, 'Classificação')}</p>`;
}

/* ---------- Videogames ---------- */

function vagas(modo) {
  const q = capacidade(modo, dados.familia.plataformas[modo.plataforma]);
  if (modo.aConfirmar) return q ? `Até ${q} · a confirmar` : 'Jogadores a confirmar';
  if (q === Infinity) return `${modo.min}+ jogadores`;
  return `${modo.min === q ? q : `${modo.min}–${q}`} ${q === 1 ? 'jogador' : 'jogadores'}`;
}
function multiplayerNome(modo) {
  if (modo.gameshare) return 'Local · GameShare (Switch 2 + Switch 1)';
  if (modo.multiplayer === 'online') return 'Online';
  return modo.conexao === 'sem-fio' ? 'Local · entre consoles' : modo.conexao === 'dispositivos' ? 'Local · cada um no seu aparelho' : 'Local · mesmo console';
}
function acessoJogo(jogo, modo) {
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(jogo.dataLancamento || '') ? jogo.dataLancamento : '';
  // Uma data de lançamento que já passou vale mais que o marcador antigo de "não lançado".
  if (!jogo.lancado && !(dia && dia <= hoje())) {
    const data = dia ? dataBR(dia) : jogo.dataLancamento || jogo.ano || 'data a confirmar';
    return { texto: `Em breve · ${data}`, tom: 'soon' };
  }
  const texto = modo.acesso === 'incluido' ? `Incluído · ${modo.servico || 'assinatura'}`
    : modo.acesso === 'assinatura' ? `Requer ${modo.servico || 'assinatura'}` : acessoNome[modo.acesso];
  return { texto, tom: semCusto(modo.acesso) && !modo.custoOnline ? 'ready' : modo.acesso === 'edicao' ? 'quiet' : 'caution' };
}
function descricaoModo(modo) {
  return `${pontos(dados.familia.plataformas[modo.plataforma].nome, multiplayerNome(modo), vagas(modo), modo.aConfirmar ? '' : controleNome[modo.controle], acessoNome[modo.acesso], modo.servico,
    modo.assinaturaOnline ? `${modo.assinaturaOnline} para jogar online` : '')}${modo.setup ? `<br>${escapar(modo.setup)}` : ''} ${link(modo.fonte, 'Fonte')}`;
}

function resumoJogo({ jogo, modo, modos, encaixe, minutos }) {
  const plataformas = [...new Set(modos.flatMap((opcao) => opcao.aparelhos || [opcao.plataforma]))].map((id) => dados.familia.plataformas[id].nome);
  const principal = jogo.critica || jogo.opencritic;
  const rodizio = encaixe === 'rodizio' ? 'revezando' : '';
  return {
    imagem: jogo.imagem || '', formatoThumb: 'capa', iconeThumb: 'game',
    titulo: jogo.titulo, ano: jogo.ano || '',
    nota: { valor: principal ? principal.valor : '–', rotulo: principal ? (principal.nome === 'OpenCritic' ? 'OpenCr.' : 'Metacr.') : 'Crítica' },
    meta: pontos(vagas(modo), rodizio, jogo.coop ? 'Coop' : '', minutos ? `${modo.tempo.estimativa || rodizio ? '≈ ' : ''}${minutosTexto(minutos)}` : '', plataformas.join(', ')),
    acesso: acessoJogo(jogo, modo),
    etiqueta: jogo.desejado ? 'Desejado' : '',
    video: youtube(`${jogo.titulo} gameplay`),
    videoRotulo: `Buscar ${jogo.titulo} no YouTube`,
  };
}

function detalhesJogo({ jogo, modo, modos, encaixe, minutos }) {
  const outros = modos.filter((opcao) => opcao !== modo);
  const consulta = modo.acesso === 'tenho' || modo.acesso === 'edicao' ? dados.deku.consultadoEm : modo.data;
  const notas = [notaCritica(jogo.critica), notaCritica(jogo.opencritic),
    jogo.usuariosMetacritic ? `Jogadores no Metacritic ${jogo.usuariosMetacritic.valor}/10` : '',
    jogo.comunidadeDeku ? `Comunidade Deku ${decimal(jogo.comunidadeDeku.valor)}/5` : ''].filter(Boolean);
  return `${jogo.motivo ? `<p class="lead">${escapar(jogo.motivo)}</p>` : ''}
    <dl>
      <dt>Como jogar</dt><dd>${escapar(modo.setup || 'Consulte a fonte para conferir o modo e os controles.')}${modo.aConfirmar ? ' <span class="quiet">Modo importado, a confirmar na fonte.</span>' : ''}</dd>
      <dt>Modo</dt><dd>${pontos(dados.familia.plataformas[modo.plataforma].nome, multiplayerNome(modo), vagas(modo), modo.aConfirmar ? '' : controleNome[modo.controle])}</dd>
      ${modo.rodadas ? `<dt>Revezamento</dt><dd>${escapar(modo.rodadas)}</dd>` : ''}
      ${minutos ? `<dt>Tempo</dt><dd>${escapar(modo.tempo.contexto)}${encaixe === 'rodizio' ? ' O total conta uma bateria para cada grupo.' : ''}</dd>` : ''}
      ${modo.assinaturaOnline ? `<dt>Online</dt><dd>${escapar(modo.assinaturaOnline)} para jogar online${modo.custoOnline ? ' (assinatura não registrada como ativa)' : ''}.</dd>` : ''}
      ${modo.controle === 'individual' && dados.familia.plataformas[modo.plataforma].controles == null ? '<dt>Controles</dt><dd>Confiram quantos controles compatíveis estão disponíveis.</dd>' : ''}
      <dt>Avaliações</dt><dd>${notas.length ? pontos(...notas) : 'Sem nota de crítica publicada.'}</dd>
      ${jogo.acessibilidade ? `<dt>Acessibilidade</dt><dd>${escapar(jogo.acessibilidade)}</dd>` : ''}
    </dl>
    ${outros.length ? `<p class="subhead">Outros modos e plataformas</p><ul>${outros.map((outro) => `<li>${descricaoModo(outro)}</li>`).join('')}</ul>` : ''}
    <p class="links">${link(modo.fonte, 'Loja ou fonte')}${link(jogo.deku, 'Deku Deals')}${link((jogo.critica || jogo.opencritic)?.fonte, 'Crítica')}${link(modo.tempo?.fonte, 'Duração')}</p>
    ${consulta ? `<p class="quiet">Dados consultados em ${dataBR(consulta)}.</p>` : ''}`;
}

function todosJogos() {
  cacheJogos ||= new Map(separarJogos(dados, { ...padrao.jogos(), aba: 'acervo' }).lista.map((item) => [item.jogo.id, item]));
  return cacheJogos;
}

/* ---------- Leitura ---------- */

function acessoLeitura(obra) {
  const incluida = obra.edicoes.find((edicao) => semCusto(edicao.acesso));
  if (incluida) return { texto: `Incluído · ${formatos[incluida.formato]}${incluida.idioma && !/portugu/i.test(incluida.idioma) ? ` (${incluida.idioma.toLowerCase()})` : ''}`, tom: 'ready' };
  const lista = [...new Set(obra.edicoes.map((edicao) => formatos[edicao.formato]))];
  return lista.length ? { texto: `Compra · ${lista.join(' e ')}`, tom: 'caution' } : { texto: 'Edição a conferir', tom: 'quiet' };
}

function resumoLeitura(obra) {
  if (obra.concluido) {
    return { titulo: obra.titulo, nota: { valor: icon('tick'), rotulo: 'Lido' }, meta: escapar(obra.autor), acesso: { texto: `Lido em ${obra.concluido}`, tom: 'quiet' } };
  }
  return {
    titulo: obra.titulo,
    nota: { valor: obra.leitores ? decimal(obra.leitores.valor) : '–', rotulo: obra.leitores ? 'Goodr.' : 'Leitores' },
    meta: pontos(obra.autor, obra.critica ? grauCritica[obra.critica.categoria] : ''),
    acesso: acessoLeitura(obra),
    etiqueta: obra.estadoLeitura === 'Em leitura' ? 'Lendo' : obra.estadoLeitura ? 'Na fila' : '',
  };
}

function detalhesLeitura(obra) {
  if (obra.concluido) return `<p>${escapar(obra.nota || 'Do histórico de leitura.')}</p>`;
  return `${obra.motivo ? `<p class="lead">${escapar(obra.motivo)}</p>` : ''}
    ${obra.historico ? `<p>${escapar(obra.historico)}</p>` : ''}
    <dl>
      ${obra.pessoas.length ? `<dt>Para quem</dt><dd>${escapar(nomes(obra.pessoas).join(', '))}</dd>` : ''}
      ${obra.critica ? `<dt>Crítica</dt><dd>${escapar(notaCritica(obra.critica))}. <span class="quiet">${escapar(obra.critica.contexto || '')}</span></dd>` : ''}
      ${obra.leitores ? `<dt>Leitores</dt><dd>${escapar(obra.leitores.nome)} ${decimal(obra.leitores.valor)}/5</dd>` : ''}
    </dl>
    ${obra.edicoes.length ? `<ul class="editions">${obra.edicoes.map((edicao) => `<li>
      <span>${link(edicao.fonte, edicao.formato === 'audible' ? 'Abrir no Audible' : 'Abrir na Amazon')}<em class="${semCusto(edicao.acesso) ? 'ready' : 'caution'}">${escapar(edicao.rotulo)}</em></span>
      <span class="quiet">${pontos(edicao.tipo, edicao.narracao, edicao.minutos ? minutosTexto(edicao.minutos) : '', edicao.idioma, `consulta em ${dataBR(edicao.data)}`)}</span>
    </li>`).join('')}</ul>` : `<p class="quiet">Nenhuma edição conferida ainda.</p>
      <p class="links">${link(`https://www.audible.com.br/search?keywords=${encodeURIComponent(obra.titulo)}`, 'Procurar no Audible')}${link(`https://www.amazon.com.br/s?k=${encodeURIComponent(`${obra.titulo} ${obra.autor}`)}&i=digital-text`, 'Procurar no Kindle')}</p>`}
    <p class="links">${link(obra.critica?.fonte, 'Book Marks')}${link(obra.leitores?.fonte, obra.leitores?.nome)}${obra.edicoes.map((edicao) => link(edicao.evidencia, 'Inclusão no Audible')).join('')}</p>`;
}

/* ---------- Seções ---------- */

const secoes = {
  filmes: {
    nome: 'Filmes e séries', pergunta: 'O que vamos assistir?', abas: ['Para assistir', 'Vistos'], feito: 'visto', vazioFeitos: 'Nada marcado como visto ainda.',
    id: (filme) => filme.id, resumo: resumoFilme, detalhes: detalhesFilme,
    ativos: (estado) => separarFilmes(dados, estado).lista,
    todos: () => new Map(dados.filmes.filter((filme) => !filme.concluido).map((filme) => [filme.id, filme])),
    concluidos: () => dados.filmes.filter((filme) => filme.concluido).sort((a, b) => b.concluido.localeCompare(a.concluido)),
    fora: (termo) => link(`https://www.justwatch.com/br/busca?q=${encodeURIComponent(termo)}`, `Procurar “${termo}” no JustWatch Brasil`),
  },
  jogos: {
    nome: 'Videogames', pergunta: 'O que vamos jogar?', abas: ['Para jogar', 'Jogados'], feito: 'jogado', vazioFeitos: 'Nada marcado como jogado ainda.',
    id: (item) => item.jogo.id, resumo: resumoJogo, detalhes: detalhesJogo,
    ativos: (estado) => {
      const lista = separarJogos(dados, { ...estado, aba: 'acervo' }).lista;
      if (!estado.numero) return lista;
      // Depois dos modos conferidos, entram os importados cujo limite ainda precisa de confirmação.
      const talvez = estado.todos || estado.leo ? [] : lista.filter((item) => !item.encaixe && item.modo.aConfirmar && item.modo.max >= estado.numero);
      return [...lista.filter((item) => item.encaixe), ...talvez];
    },
    todos: todosJogos,
    concluidos: () => [],
    fora: (termo) => link(`https://www.dekudeals.com/search?q=${encodeURIComponent(termo)}`, `Procurar “${termo}” no Deku Deals`),
  },
  leitura: {
    nome: 'Leitura', pergunta: 'O que vamos ler ou ouvir?', abas: ['Para ler', 'Lidos'], feito: 'lido', vazioFeitos: 'Nada marcado como lido ainda.',
    id: (obra) => obra.id, resumo: resumoLeitura, detalhes: detalhesLeitura,
    ativos: (estado) => separarLeitura(dados, estado).lista,
    todos: () => new Map(dados.leitura.filter((obra) => !obra.concluido).map((obra) => [obra.id, obra])),
    concluidos: () => dados.leitura.filter((obra) => obra.concluido).sort((a, b) => b.concluido.localeCompare(a.concluido)),
    fora: (termo) => link(`https://www.audible.com.br/search?keywords=${encodeURIComponent(termo)}`, `Procurar “${termo}” no Audible`)
      + link(`https://www.amazon.com.br/s?k=${encodeURIComponent(termo)}&i=digital-text`, 'no Kindle'),
  },
};

function cartao(secao, bruto) {
  const { id, resumo, feito, abas } = secoes[secao];
  const chave = `${secao}:${id(bruto)}`;
  registro.set(chave, { secao, bruto });
  const r = resumo(bruto);
  const s = situacao(secao, bruto);
  const serie = porTemporada(secao, bruto);
  const aberto = abertos.has(chave);
  const quando = /^\d{4}-\d{2}-\d{2}$/.test(s.data || '') ? dataBR(s.data) : s.data;
  const acesso = !s.feito ? r.acesso
    : { texto: s.vistas ? `${s.vistas === 1 ? 'Temporada' : 'Temporadas'} ${faixa(s.vistas)}${s.total ? ` de ${s.total}` : ''} · ${quando}` : `${feito[0].toUpperCase()}${feito.slice(1)} em ${quando}`, tom: 'quiet' };
  const etiqueta = !s.feito && s.vistas ? `${s.vistas === 1 ? 'Vista' : 'Vistas'} T${faixa(s.vistas)}` : r.etiqueta;
  const rotulo = s.feito ? `Tirar de ${abas[1]}` : serie ? 'Marcar temporadas vistas' : `Marcar como ${feito}`;
  const visual = r.formatoThumb
    ? `<span class="thumb thumb--${r.formatoThumb}${r.imagem ? '' : ' is-empty'}">${r.imagem ? `<img src="${escapar(r.imagem)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}<span class="thumb-fallback" aria-hidden="true">${icon(r.iconeThumb)}</span><span class="thumb-score" title="${escapar(r.nota.rotulo)}"><b>${r.nota.valor}</b></span></span>`
    : `<span class="score"><b>${r.nota.valor}</b><small>${escapar(r.nota.rotulo)}</small></span>`;
  return `<article class="item${s.feito ? ' done' : ''}" data-key="${escapar(chave)}">
    <div class="item-row">
      <button type="button" class="item-main" data-action="abrir" aria-expanded="${aberto}">
        ${visual}
        <span class="item-text">
          <span class="item-title">${escapar(r.titulo)}${r.ano ? ` <span class="year">${escapar(r.ano)}</span>` : ''}${etiqueta ? ` <span class="tag">${escapar(etiqueta)}</span>` : ''}</span>
          ${r.meta ? `<span class="item-meta">${r.meta}</span>` : ''}
          <span class="item-access ${acesso.tom}">${escapar(acesso.texto)}</span>
        </span>
        <span class="item-chevron">${icon('chevron')}</span>
      </button>
      ${r.video ? `<a class="item-action" href="${escapar(r.video)}" target="_blank" rel="noopener noreferrer" aria-label="${escapar(r.videoRotulo)}" title="${escapar(r.videoRotulo)}">${icon('play')}</a>` : ''}
      <button type="button" class="item-action mark${s.feito ? ' undo' : ''}" data-action="${s.feito || !serie ? 'marcar' : 'temporadas'}" aria-label="${rotulo}: ${escapar(r.titulo)}" title="${rotulo}">${icon(s.feito ? 'undo' : 'tick')}</button>
    </div>
    <div class="item-details" ${aberto ? '' : 'hidden'}>${aberto ? detalhesCartao(secao, bruto) : ''}</div>
  </article>`;
}

/* ---------- Filtros ---------- */

function pessoasChips(estado) {
  return dados.familia.pessoas.map(({ id, nome }) => chip('pessoa', id, nome, estado.pessoas.has(id))).join('');
}

const filtros = {
  filmes: (estado) => `
    <div class="filter-group"><span class="filter-label" id="rotulo-quem">Quem assiste</span><div class="chips" role="group" aria-labelledby="rotulo-quem">${pessoasChips(estado)}</div></div>
    <div class="filter-line">
      ${chip('alternar', 'gratis', 'Sem custo extra', estado.gratis)}
      ${select('tipo', 'Tipo', [['', 'Filmes e séries'], ['filme', 'Só filmes'], ['serie', 'Só séries']], estado)}
      ${select('tempo', 'Duração', temposFilmes, estado)}
      ${select('ordenacao', 'Ordem', [['imdb', 'Ordem: nota IMDb'], ['', 'Ordem: mais a ver com quem assiste'], ['ano', 'Ordem: mais recentes'], ['tempo', 'Ordem: mais curtos']], estado)}
    </div>
    <details class="more"><summary>${icon('sliders')}Mais filtros</summary><div class="filter-line">
      ${select('servico', 'Serviço', [['', 'Qualquer serviço'], ...dados.familia.assinaturasVideo.map((nome) => [nome, `Só ${nome}`])], estado)}
      ${select('clima', 'Clima', [['', 'Qualquer clima'], ['leve', 'Leve'], ['ação', 'Ação'], ['inventivo', 'Inventivo'], ['emocionante', 'Emocionante'], ['aventura', 'Aventura'], ['humor absurdo', 'Humor absurdo']], estado)}
      ${chip('alternar', 'restringirIdade', `Classificação até ${dados.familia.pessoas.find((pessoa) => pessoa.id === 'luna').idade} anos (com a Luna)`, estado.restringirIdade)}
    </div></details>`,
  jogos: (estado) => `
    <div class="filter-group"><span class="filter-label" id="rotulo-jogadores">Jogadores</span>
      <div class="steppers" role="group" aria-labelledby="rotulo-jogadores">
        <button type="button" data-action="numero" data-value="-1" aria-label="Menos jogadores">−</button>
        <output id="numero-jogadores">${estado.numero || 'Qualquer'}</output>
        <button type="button" data-action="numero" data-value="1" aria-label="Mais jogadores">+</button>
      </div>
    </div>
    <div class="filter-group"><span class="filter-label" id="rotulo-plataformas">Onde</span><div class="chips" role="group" aria-labelledby="rotulo-plataformas">
      ${Object.entries(dados.familia.plataformas).map(([id, info]) => chip('plataforma', id, info.nome, estado.plataformas.has(id))).join('')}</div></div>
    <div class="filter-line">
      ${chip('alternar', 'gratis', 'Sem custo extra', estado.gratis)}
      ${chip('alternar', 'soCoop', 'Só cooperativos', estado.soCoop)}
      ${select('multiplayer', 'Multiplayer', [['', 'Local e online'], ['local', 'Só local'], ['online', 'Só online']], estado)}
      ${select('tempo', 'Duração', temposJogos, estado)}
      ${select('ordenacao', 'Ordem', [['critica', 'Ordem: crítica (Metacritic)'], ['recentes', 'Ordem: lançamentos'], ['opencritic', 'Ordem: OpenCritic'], ['usuarios', 'Ordem: jogadores (Metacritic)'], ['comunidade', 'Ordem: comunidade Deku'], ['', 'Ordem: melhor para o grupo']], estado)}
    </div>
    <details class="more"><summary>${icon('sliders')}Mais filtros</summary><div class="filter-line">
      ${chip('alternar', 'iniciantes', 'Tem iniciantes', estado.iniciantes)}
      ${chip('alternar', 'todos', 'Todos jogam ao mesmo tempo', estado.todos)}
      ${chip('alternar', 'celular', 'Celular como controle', estado.celular)}
      ${chip('alternar', 'gameshare', 'GameShare local (Switch 2 + Switch 1)', estado.gameshare)}
      ${chip('leo', 'turnos', 'Revezando o cuidado do Leo', estado.leo === 'turnos')}
    </div><p class="help">Escolha o número de jogadores para ver só o que comporta o grupo. GameShare usa os dois consoles lado a lado, com uma cópia no Switch 2.</p></details>`,
  leitura: (estado) => `
    <div class="filter-group"><span class="filter-label" id="rotulo-quem">Para quem</span><div class="chips" role="group" aria-labelledby="rotulo-quem">${pessoasChips(estado)}</div></div>
    <div class="filter-line">
      ${chip('alternar', 'gratis', 'Sem custo extra', estado.gratis)}
      ${select('formato', 'Formato', [['', 'Audible e Kindle'], ['audible', 'Só Audible'], ['kindle', 'Só Kindle']], estado)}
      ${select('ordenacao', 'Ordem', [['', 'Ordem: recomendação'], ['critica', 'Ordem: crítica (Book Marks)'], ['leitores', 'Ordem: leitores (Goodreads)']], estado)}
    </div>`,
};

function filtrosAtivos(secao) {
  const estado = estados[secao];
  const base = padrao[secao]();
  return Object.keys(base).filter((chave) => chave !== 'ordenacao' && chave !== 'aba' && chave !== 'busca'
    && (base[chave] instanceof Set ? estado[chave].size : estado[chave] !== base[chave])).length;
}

/* ---------- Telas ---------- */

function listas(secao) {
  const config = secoes[secao];
  const ativos = config.ativos(estados[secao]).filter((bruto) => !situacao(secao, bruto).feito);
  const todos = config.todos();
  const marcados = Object.keys(marcas).filter((chave) => chave.startsWith(`${secao}:`))
    .map((chave) => todos.get(chave.slice(secao.length + 1))).filter((bruto) => bruto && situacao(secao, bruto).feito)
    .sort((a, b) => situacao(secao, b).data.localeCompare(situacao(secao, a).data));
  return { ativos, feitos: [...marcados, ...config.concluidos().filter((bruto) => situacao(secao, bruto).feito)] };
}

function mostrarSecao() {
  const config = secoes[pagina];
  registro.clear();
  elementos.innerHTML = `
    <h1 class="page-title">${config.pergunta}</h1>
    <details class="filters" ${filtrosAbertos ? 'open' : ''}>
      <summary>${icon('sliders')}<span id="resumo-filtros">Filtros</span>${icon('chevron')}</summary>
      <div class="filters-body">${filtros[pagina](estados[pagina])}
        <button type="button" class="link-button" data-action="limpar" hidden>Limpar filtros</button>
      </div>
    </details>
    <div class="list-head">
      <div class="tabs" role="group" aria-label="Lista">
        <button type="button" data-action="visao" data-value="ativos"></button>
        <button type="button" data-action="visao" data-value="feitos"></button>
      </div>
      <button type="button" class="button" data-action="sortear" title="Escolhe um título ao acaso entre os listados">${icon('shuffle')}Sortear</button>
    </div>
    <p id="contagem" class="count" role="status"></p>
    <div id="lista" class="list"></div>
    <div class="list-more"><button type="button" class="button" data-action="mais"></button></div>
    ${pagina === 'jogos' ? `<p class="help">Coleção e lista de desejos do Deku Deals consultadas em ${dataBR(dados.deku.consultadoEm)}.</p>` : ''}`;
  atualizarLista();
}

function atualizarLista() {
  const config = secoes[pagina];
  const { ativos, feitos } = listas(pagina);
  const lista = visao[pagina] === 'feitos' ? feitos : ativos;
  const quantidadeFiltros = filtrosAtivos(pagina);
  document.querySelectorAll('[data-action="visao"]').forEach((botao, indice) => {
    botao.setAttribute('aria-pressed', String(botao.dataset.value === visao[pagina]));
    botao.innerHTML = `${config.abas[indice]} <span>${indice ? feitos.length : ativos.length}</span>`;
  });
  $('[data-action="limpar"]').hidden = !quantidadeFiltros;
  $('#resumo-filtros').textContent = quantidadeFiltros ? `Filtros · ${plural(quantidadeFiltros, 'ativo', 'ativos')}` : 'Filtros';
  $('[data-action="sortear"]').hidden = visao[pagina] === 'feitos' || ativos.length < 2;
  $('#contagem').textContent = visao[pagina] === 'feitos' ? ''
    : quantidadeFiltros ? `${plural(ativos.length, 'título combina', 'títulos combinam')} com ${plural(quantidadeFiltros, 'filtro', 'filtros')}.` : '';
  registro.clear();
  const visiveis = lista.slice(0, limites[pagina]);
  $('#lista').innerHTML = visiveis.length ? visiveis.map((bruto) => cartao(pagina, bruto)).join('')
    : `<p class="status">${visao[pagina] === 'feitos' ? `${config.vazioFeitos} Toque em ${icon('tick')} em qualquer título para marcar.`
      : 'Nenhum título combina com esses filtros. <button type="button" class="link-button" data-action="limpar">Limpar filtros</button>'}</p>`;
  const restantes = lista.length - visiveis.length;
  const mais = $('[data-action="mais"]');
  mais.hidden = restantes <= 0;
  mais.textContent = `Mostrar mais ${Math.min(PASSO, restantes)} de ${restantes}`;
}

function mostrarBusca(termo) {
  registro.clear();
  const grupos = buscarNoCatalogo(dados, termo);
  const total = grupos.reduce((soma, grupo) => soma + grupo.resultados.length, 0);
  const bloco = (secao) => {
    const grupo = grupos.find((item) => item.secao === secao);
    const itens = (grupo?.resultados || []).slice(0, 12).map((resultado) => cartao(secao, resultado.jogo || resultado.ficha)).join('');
    return `<section class="search-group"><h2>${secoes[secao].nome} <span>${grupo?.resultados.length || 0}</span></h2>
      ${itens ? `<div class="list">${itens}</div>` : ''}
      ${grupo?.resultados.length > 12 ? `<p class="quiet">Mostrando os 12 mais próximos. Refine a busca para ver outros.</p>` : ''}
      <p class="links outside">${grupo ? 'Não é esse? ' : 'Fora do catálogo. '}${secoes[secao].fora(termo)}</p></section>`;
  };
  elementos.innerHTML = `<div class="search-head">
      <h1 class="page-title">Busca por “${escapar(termo)}”</h1>
      <p class="count" role="status">${total ? `${plural(total, 'título encontrado', 'títulos encontrados')} no Family Fun. O selo colorido mostra se já está incluído.` : 'Nada no catálogo do Family Fun com esse nome.'}</p>
    </div>
    ${Object.keys(secoes).sort((a, b) => Boolean(grupos.find((g) => g.secao === b)) - Boolean(grupos.find((g) => g.secao === a))).map(bloco).join('')}
    <p class="help">Dica: a busca entende pedidos como “filmes da Netflix até 90 min”, “jogos para 4 no Switch” ou “Kafka no Audible”.</p>`;
}

function desenhar() {
  const termo = campoBusca.value.trim();
  botaoLimpar.hidden = !campoBusca.value;
  document.querySelectorAll('[data-page]').forEach((el) => {
    if (el.dataset.page === pagina && termo.length < 2) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
  if (termo.length >= 2) mostrarBusca(termo);
  else mostrarSecao();
}

function mudarPagina() {
  const rota = location.hash.slice(1).split('/')[0];
  if (rota === 'conteudo') return;
  const nova = Object.hasOwn(secoes, rota) ? rota : 'filmes';
  const mudou = nova !== pagina;
  pagina = nova;
  if (mudou && campoBusca.value) campoBusca.value = '';
  desenhar();
  if (mudou) scrollTo(0, 0);
}

/* ---------- Ações ---------- */

let avisoTimer;
function avisar(texto, desfazer) {
  clearTimeout(avisoTimer);
  aviso.innerHTML = `<span>${escapar(texto)}</span>${desfazer ? '<button type="button" class="link-button">Desfazer</button>' : ''}`;
  aviso.hidden = false;
  aviso.querySelector('button')?.addEventListener('click', () => {
    desfazer();
    aviso.hidden = true;
  });
  avisoTimer = setTimeout(() => { aviso.hidden = true; }, 6000);
}

function textoConfirmacao(secao, bruto) {
  if (secao === 'filmes' && bruto.tipo === 'serie') {
    return { titulo: 'Marcar série como vista?', subtitulo: 'A série será retirada da lista.', botao: 'Marcar como vista' };
  }
  if (secao === 'filmes') {
    return { titulo: 'Marcar filme como visto?', subtitulo: 'O filme será retirado da lista.', botao: 'Marcar como visto' };
  }
  if (secao === 'jogos') {
    return { titulo: 'Marcar jogo como jogado?', subtitulo: 'O jogo será retirado da lista.', botao: 'Marcar como jogado' };
  }
  return { titulo: 'Marcar livro como lido?', subtitulo: 'O livro será retirado da lista.', botao: 'Marcar como lido' };
}

function pedirConfirmacao(secao, bruto, aoConfirmar) {
  const { titulo, subtitulo, botao } = textoConfirmacao(secao, bruto);
  const resumo = secoes[secao].resumo(bruto);
  $('#titulo-confirmacao').textContent = titulo;
  $('#subtitulo-confirmacao').textContent = subtitulo;
  $('#item-confirmacao').textContent = resumo.ano ? `${resumo.titulo} (${resumo.ano})` : resumo.titulo;
  $('#aceitar-confirmacao').textContent = botao;
  acaoConfirmacao = aoConfirmar;
  confirmacao.showModal();
  $('#cancelar-confirmacao').focus();
}

function gravarMarca(chave, valor) {
  if (valor) marcas[chave] = valor;
  else delete marcas[chave];
  salvarLocal('family-fun-marcados', marcas);
  desenhar();
}

function marcar(chave) {
  const { secao, bruto } = registro.get(chave);
  const { feito, abas, resumo } = secoes[secao];
  const titulo = resumo(bruto).titulo;
  const anterior = marcas[chave];
  const s = situacao(secao, bruto);
  gravarMarca(chave, s.feito ? (s.fixo ? { removido: hoje() } : null) : hoje());
  avisar(s.feito ? `“${titulo}” saiu de ${abas[1]}.` : `“${titulo}” marcado como ${feito}.`, () => gravarMarca(chave, anterior));
}

function solicitarMarcacao(chave) {
  const item = registro.get(chave);
  if (!item) return;
  if (situacao(item.secao, item.bruto).feito) return marcar(chave);
  pedirConfirmacao(item.secao, item.bruto, () => {
    if (registro.has(chave)) marcar(chave);
  });
}

function marcarTemporadas(chave, vistas) {
  const { secao, bruto } = registro.get(chave);
  const titulo = secoes[secao].resumo(bruto).titulo;
  const anterior = marcas[chave];
  const antes = situacao(secao, bruto);
  gravarMarca(chave, vistas ? { data: antes.fixo ? bruto.concluido : hoje(), temporadas: vistas } : antes.fixo ? { removido: hoje() } : null);
  const depois = situacao(secao, bruto);
  const texto = !vistas ? (antes.fixo ? `“${titulo}” saiu de Vistos.` : `“${titulo}”: nenhuma temporada vista.`)
    : `“${titulo}”: ${vistas === 1 ? 'temporada 1 vista' : `temporadas ${faixa(vistas)} vistas`}${depois.total ? ` (de ${depois.total})` : ''}.${depois.feito ? '' : ' Continua em Para assistir.'}`;
  avisar(texto, () => gravarMarca(chave, anterior));
}

function solicitarTemporadas(chave, vistas) {
  const item = registro.get(chave);
  if (!item) return;
  const antes = situacao(item.secao, item.bruto);
  const vaiConcluir = Boolean(vistas && !(antes.total && vistas < antes.total));
  if (!antes.feito && vaiConcluir) {
    return pedirConfirmacao(item.secao, item.bruto, () => {
      if (registro.has(chave)) marcarTemporadas(chave, vistas);
    });
  }
  marcarTemporadas(chave, vistas);
}

function abrirTemporadas(artigo) {
  if (artigo.querySelector('.item-details').hidden) alternarDetalhes(artigo);
  const primeiro = artigo.querySelector('.seasons button');
  primeiro?.focus({ preventScroll: true });
  artigo.querySelector('.seasons')?.scrollIntoView({ block: 'nearest' });
}

function alternarDetalhes(artigo) {
  const chave = artigo.dataset.key;
  const { secao, bruto } = registro.get(chave);
  const painel = artigo.querySelector('.item-details');
  const abrir = painel.hidden;
  if (abrir) {
    abertos.add(chave);
    painel.innerHTML = detalhesCartao(secao, bruto);
  } else abertos.delete(chave);
  painel.hidden = !abrir;
  artigo.querySelector('.item-main').setAttribute('aria-expanded', String(abrir));
}

function sortear() {
  const { ativos } = listas(pagina);
  const indice = Math.floor(Math.random() * ativos.length);
  const chave = `${pagina}:${secoes[pagina].id(ativos[indice])}`;
  limites[pagina] = Math.max(limites[pagina], Math.ceil((indice + 1) / PASSO) * PASSO);
  abertos.add(chave);
  atualizarLista();
  const artigo = document.querySelector(`[data-key="${CSS.escape(chave)}"]`);
  artigo.classList.add('picked');
  artigo.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  artigo.querySelector('.item-main').focus({ preventScroll: true });
}

function trocarPressionado(botao, ativo) {
  botao.setAttribute('aria-pressed', String(ativo));
  botao.querySelector('svg')?.remove();
  if (ativo) botao.insertAdjacentHTML('afterbegin', icon('tick'));
}

elementos.addEventListener('click', (event) => {
  const botao = event.target.closest('button[data-action]');
  if (!botao) return;
  const { action, value } = botao.dataset;
  const artigo = botao.closest('.item');
  if (action === 'abrir') return alternarDetalhes(artigo);
  if (action === 'marcar') return solicitarMarcacao(artigo.dataset.key);
  if (action === 'temporadas') return abrirTemporadas(artigo);
  if (action === 'temporada') return solicitarTemporadas(artigo.dataset.key, Number(value));
  const estado = estados[pagina];
  if (action === 'sortear') return sortear();
  if (action === 'mais') {
    limites[pagina] += PASSO;
    return atualizarLista();
  }
  limites[pagina] = PASSO;
  if (action === 'limpar') {
    estados[pagina] = padrao[pagina]();
    return mostrarSecao();
  }
  if (action === 'visao') visao[pagina] = value;
  else if (action === 'pessoa' || action === 'plataforma') {
    const conjunto = action === 'pessoa' ? estado.pessoas : estado.plataformas;
    if (conjunto.has(value)) conjunto.delete(value);
    else conjunto.add(value);
    trocarPressionado(botao, conjunto.has(value));
  } else if (action === 'alternar') {
    estado[value] = !estado[value];
    trocarPressionado(botao, estado[value]);
    if (value === 'gameshare' && estado.gameshare) estado.multiplayer = 'local';
    if (value === 'gameshare') $('[data-setting="multiplayer"]').value = estado.multiplayer;
  } else if (action === 'leo') {
    estado.leo = estado.leo === value ? '' : value;
    trocarPressionado(botao, estado.leo === value);
  } else if (action === 'numero') {
    estado.numero = Math.max(0, Math.min(100, estado.numero + Number(value)));
    $('#numero-jogadores').textContent = estado.numero || 'Qualquer';
  }
  atualizarLista();
});

elementos.addEventListener('toggle', ({ target }) => {
  if (target.matches?.('details.filters')) filtrosAbertos = target.open;
}, true);

elementos.addEventListener('error', ({ target }) => {
  if (target.matches?.('.thumb img')) {
    target.closest('.thumb')?.classList.add('is-empty');
    target.remove();
  }
}, true);

elementos.addEventListener('change', ({ target }) => {
  const chave = target.dataset.setting;
  const estado = estados[pagina];
  if (!chave || !estado) return;
  estado[chave] = chave === 'tempo' ? Number(target.value) : target.value;
  if (chave === 'multiplayer' && estado.multiplayer === 'online' && estado.gameshare) {
    estado.gameshare = false;
    trocarPressionado($('[data-action="alternar"][data-value="gameshare"]'), false);
  }
  limites[pagina] = PASSO;
  atualizarLista();
});

campoBusca.addEventListener('input', desenhar);
$('#form-busca').addEventListener('submit', (event) => {
  event.preventDefault();
  campoBusca.blur();
});
botaoLimpar.addEventListener('click', () => {
  campoBusca.value = '';
  campoBusca.focus();
  desenhar();
});
campoBusca.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && campoBusca.value) {
    event.preventDefault();
    campoBusca.value = '';
    desenhar();
  }
});
document.querySelectorAll('[data-page]').forEach((el) => el.addEventListener('click', () => {
  if (el.dataset.page === pagina && campoBusca.value) {
    campoBusca.value = '';
    desenhar();
  }
}));

/* ---------- Configurações ---------- */

function textoMarcacoes() {
  return Object.entries(secoes).map(([secao, config]) => {
    const todos = new Map([...config.todos(), ...config.concluidos().map((bruto) => [config.id(bruto), bruto])]);
    const linhas = Object.keys(marcas).filter((chave) => chave.startsWith(`${secao}:`)).map((chave) => {
      const bruto = todos.get(chave.slice(secao.length + 1));
      if (!bruto) return '';
      const resumo = config.resumo(bruto);
      const s = situacao(secao, bruto);
      const nome = `- ${resumo.titulo}${resumo.ano ? ` (${resumo.ano})` : ''}`;
      if (s.removido) return `${nome} · tirar de ${config.abas[1]}`;
      return s.vistas ? `${nome} · ${temporadasVistas(s).toLowerCase()} · ${marca(chave).data}` : `${nome} · ${config.feito} em ${s.data}`;
    }).filter(Boolean);
    return linhas.length ? `${config.nome}\n${linhas.join('\n')}` : '';
  }).filter(Boolean).join('\n\n');
}

function mostrarConfiguracoes() {
  const total = Object.keys(marcas).length;
  $('#opcoes-configuracoes').innerHTML = `
    <label class="field">Idioma dos títulos de filmes e séries
      <select id="config-idioma"><option value="pt" ${configuracoes.idioma === 'pt' ? 'selected' : ''}>Português (Brasil)</option><option value="en" ${configuracoes.idioma === 'en' ? 'selected' : ''}>Inglês</option></select>
    </label>
    <h3>Vistos, jogados e lidos</h3>
    <p class="help">${total ? `${plural(total, 'marcação salva', 'marcações salvas')} neste aparelho.` : 'Nenhuma marcação neste aparelho ainda.'} Elas não passam sozinhas para outros aparelhos. Para registrar no catálogo da família, copie a lista e cole na conversa com a IA do projeto.</p>
    <div class="settings-actions">
      <button type="button" class="button" id="copiar-marcas" ${total ? '' : 'disabled'}>Copiar lista</button>
      <button type="button" class="button" id="limpar-marcas" ${total ? '' : 'disabled'}>Apagar marcações</button>
    </div>`;
}
$('#cancelar-confirmacao').addEventListener('click', () => confirmacao.close());
$('#aceitar-confirmacao').addEventListener('click', () => {
  const acao = acaoConfirmacao;
  acaoConfirmacao = null;
  confirmacao.close();
  acao?.();
});
confirmacao.addEventListener('click', (event) => {
  if (event.target === confirmacao) confirmacao.close();
});
confirmacao.addEventListener('close', () => { acaoConfirmacao = null; });

$('#abrir-configuracoes').addEventListener('click', () => {
  mostrarConfiguracoes();
  dialogo.showModal();
});
$('#opcoes-configuracoes').addEventListener('change', ({ target }) => {
  if (target.id !== 'config-idioma') return;
  configuracoes.idioma = target.value;
  salvarLocal('family-fun-configuracoes', configuracoes);
  desenhar();
});
$('#opcoes-configuracoes').addEventListener('click', async ({ target }) => {
  if (target.id === 'copiar-marcas') {
    try {
      await navigator.clipboard.writeText(textoMarcacoes());
      target.textContent = 'Lista copiada';
    } catch {
      target.textContent = 'Não foi possível copiar';
    }
  } else if (target.id === 'limpar-marcas' && confirm('Apagar todas as marcações deste aparelho?')) {
    marcas = {};
    salvarLocal('family-fun-marcados', marcas);
    mostrarConfiguracoes();
    desenhar();
  }
});

document.querySelectorAll('[data-icon]').forEach((no) => { no.innerHTML = icon(no.dataset.icon); });

try {
  const resposta = await fetch('catalogo.json', { cache: 'no-cache' });
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
  dados = await resposta.json();
  if (dados.atualizadoEm) $('#rodape-data').textContent = `Disponibilidade no Brasil · atualizado em ${dataBR(dados.atualizadoEm)}`;
  mudarPagina();
  addEventListener('hashchange', mudarPagina);
} catch (erro) {
  console.error(erro);
  elementos.innerHTML = '<p class="status" role="alert">O catálogo não carregou. <a href="./">Tentar de novo</a></p>';
}
