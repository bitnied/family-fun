import { buscarNoCatalogo, capacidade, separarFilmes, separarJogos, separarLeitura, semCusto } from './recomendacao.js';

const paths = {
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4 4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M10 3.6h4l.6 2.2 1.4.8 2.2-.6 2 3.5-1.6 1.6v1.7l1.6 1.6-2 3.5-2.2-.6-1.4.8-.6 2.3h-4l-.6-2.3-1.4-.8-2.2.6-2-3.5 1.6-1.6v-1.7L3.8 9.5l2-3.5 2.2.6 1.4-.8.6-2.2Z"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4"/>',
  game: '<path d="M7.5 7h9a4.2 4.2 0 0 1 4.1 3.4l1 5.5a2.2 2.2 0 0 1-3.6 2l-3-2.4H9l-3 2.4a2.2 2.2 0 0 1-3.6-2l1-5.5A4.2 4.2 0 0 1 7.5 7Z"/><path d="M6 11h5m-2.5-2.5v5m7-1.5h.02m3-1.5h.02"/>',
  book: '<path d="M12 6c-2.8-2-6-2.5-9-1v14c3-1.5 6.2-1 9 1 2.8-2 6-2.5 9-1V5c-3-1.5-6.2-1-9 1Zm0 0v14"/>',
  star: '<path d="M12 2c.9 6.4 3.6 9.1 10 10-6.4.9-9.1 3.6-10 10-.9-6.4-3.6-9.1-10-10 6.4-.9 9.1-3.6 10-10Z"/>',
  sliders: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="#1b1b29"/><circle cx="16" cy="12" r="2" fill="#1b1b29"/><circle cx="10" cy="18" r="2" fill="#1b1b29"/>',
  tick: '<path d="m5 12 4 4L19 6"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
};
const icon = (nome) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[nome]}</svg>`;
const $ = (seletor) => document.querySelector(seletor);
const escapar = (valor = '') => String(valor ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dataBR = (data) => data?.split('-').reverse().join('/');
const link = (url, texto) => url?.startsWith('https://') ? `<a href="${escapar(url)}" target="_blank" rel="noopener noreferrer">${escapar(texto)}</a>` : '';
const pontos = (...valores) => valores.filter(Boolean).map(escapar).join(' · ');
const tipoNome = { filme: 'Filme', serie: 'Série' };
const acessoNome = { tenho: 'Já temos', incluido: 'Incluído na assinatura', gratis: 'Grátis', edicao: 'Edição a confirmar', assinatura: 'Requer assinatura', comprar: 'Consultar preço e assinatura' };
const controleNome = { celular: 'Celular como controle', compartilhado: 'Controle compartilhado', individual: 'Um controle por pessoa', dispositivos: 'Dispositivos do grupo' };
const titulos = {
  filmes: ['Filmes e séries', 'O que vamos<br>assistir?', 'Combine companhia e tempo.'],
  jogos: ['Videogames', 'O que vamos<br>jogar?', 'Encontre um jogo que comporte a turma, com espaço para revezar.'],
  leitura: ['Leitura', 'O que vamos<br>ler ou ouvir?', 'Escolha um audiolivro, uma série em áudio ou um livro para o Kindle.'],
};
const elementos = $('#app');
const estados = {
  filmes: { pessoas: new Set(['tiago', 'elisa', 'luna']), gratis: true, restringirIdade: false, aba: 'companhia', busca: '', tipo: '', servico: '', tempo: 0, ordenacao: 'imdb', clima: '', offset: 0, limite: 12 },
  jogos: { gratis: false, aba: 'encaixe', busca: '', numero: 4, leo: '', iniciantes: false, todos: false, soCoop: false, celular: false, plataformas: new Set(), multiplayer: '', gameshare: false, tempo: 0, ordenacao: 'critica', offset: 0, limite: 12 },
  leitura: { pessoas: new Set(), gratis: true, formato: '', ordenacao: '', aba: 'companhia', busca: '', offset: 0, limite: 12 },
};
let pagina = '';
let tituloSelecionado = '';
let gruposBusca = [];
let dados;

const camposFilme = {
  ano: 'Ano',
  nota: 'Nota do IMDb',
  minutos: 'Duração',
  idade: 'Classificação indicativa',
  streaming: 'Onde assistir e custo',
  direcao: 'Direção',
  motivo: 'Por que assistir',
};
const padraoConfiguracoes = {
  idioma: 'pt', ano: true, nota: true, minutos: true, idade: true,
  streaming: true, direcao: false, motivo: true,
};
const chaveConfiguracoes = 'family-fun-configuracoes';
const dialogo = $('#configuracoes');
let configuracoes = lerConfiguracoes();

function lerConfiguracoes() {
  try {
    const salvas = JSON.parse(localStorage.getItem(chaveConfiguracoes)) || {};
    return Object.fromEntries(Object.entries(padraoConfiguracoes).map(([chave, valor]) => [
      chave, (chave === 'idioma' ? salvas[chave] === 'en' : typeof salvas[chave] === 'boolean') ? salvas[chave] : valor,
    ]));
  } catch {
    return { ...padraoConfiguracoes };
  }
}

function salvarConfiguracoes() {
  try {
    localStorage.setItem(chaveConfiguracoes, JSON.stringify(configuracoes));
  } catch {
    // As configurações continuam válidas durante a sessão.
  }
  if (dados) {
    atualizarResultados();
    exibirSelecao();
    if (!$('#painel-busca').hidden) mostrarBusca();
  }
}

function mostrarConfiguracoes() {
  $('#opcoes-configuracoes').innerHTML = `
    ${select('idioma', 'Idioma dos títulos', [['pt', 'Português (Brasil)'], ['en', 'Inglês']], configuracoes)}
    <fieldset class="settings-fields">
      <legend>Nos cards de filmes e séries</legend>
      ${Object.entries(camposFilme).map(([chave, label]) => toggle(chave, label, configuracoes)).join('')}
    </fieldset>
    <p class="help">Os detalhes completos continuam disponíveis em cada ficha.</p>`;
}

$('#abrir-configuracoes').addEventListener('click', () => {
  mostrarConfiguracoes();
  dialogo.showModal();
});
$('#opcoes-configuracoes').addEventListener('change', ({ target }) => {
  const campo = target.dataset.setting;
  if (!Object.hasOwn(padraoConfiguracoes, campo)) return;
  configuracoes[campo] = target.type === 'checkbox' ? target.checked : target.value;
  salvarConfiguracoes();
});
$('#restaurar-configuracoes').addEventListener('click', () => {
  configuracoes = { ...padraoConfiguracoes };
  mostrarConfiguracoes();
  salvarConfiguracoes();
});

function tituloFilme(filme) {
  return configuracoes.idioma === 'en' ? (filme.tituloIngles || filme.titulo) : filme.titulo;
}

document.querySelectorAll('[data-icon]').forEach((no) => { no.innerHTML = icon(no.dataset.icon); });

function chip(acao, valor, texto, ativo) {
  return `<button type="button" class="chip" data-action="${acao}" data-value="${escapar(valor)}" aria-pressed="${Boolean(ativo)}">${ativo ? icon('tick') : ''}${escapar(texto)}</button>`;
}

function toggle(id, texto, estado) {
  return `<label class="toggle"><input type="checkbox" data-setting="${id}" ${estado[id] ? 'checked' : ''}>${escapar(texto)}</label>`;
}

function select(id, label, opcoes, estado) {
  return `<label class="field">${escapar(label)}<select data-setting="${id}">${opcoes.map(([valor, texto]) => `<option value="${escapar(valor)}" ${String(valor) === String(estado[id]) ? 'selected' : ''}>${escapar(texto)}</option>`).join('')}</select></label>`;
}

const formatos = { audible: 'Audible', kindle: 'Kindle' };
const grauCritica = { rave: 'Entusiasmada', positive: 'Positiva', mixed: 'Dividida', pan: 'Negativa' };
const temposFilmes = [[0, 'Sem limite'], [30, 'Até 30 min'], [60, 'Até 1 hora'], [90, 'Até 1h30'], [120, 'Até 2 horas'], [180, 'Até 3 horas']];
const temposJogos = [[0, 'Sem limite'], [10, 'Até 10 min'], [15, 'Até 15 min'], [30, 'Até 30 min'], [45, 'Até 45 min'], [60, 'Até 1 hora'], [90, 'Até 1h30'], [120, 'Até 2 horas']];

function filtrosRapidos(estado, opcoesTempo, ordem) {
  return `<div class="quick-controls">
    ${opcoesTempo ? select('tempo', 'Quanto tempo temos?', opcoesTempo, estado) : ''}
    ${select('ordenacao', 'Ordenar por', ordem, estado)}
  </div>`;
}

function minutosTexto(minutos) {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return horas ? `${horas} h${resto ? ` ${resto} min` : ''}` : `${resto} min`;
}

function notaCritica(critica) {
  if (!critica) return '';
  if (critica.categoria) return `Book Marks · ${grauCritica[critica.categoria]}`;
  return `${critica.nome} ${critica.valor}${critica.nome === 'Rotten Tomatoes' ? '%' : '/100'}`;
}

function fonteCritica(critica) {
  return critica ? link(critica.fonte, `Crítica no ${critica.nome || 'Book Marks'}`) : '';
}

function pessoas(estado) {
  return dados.familia.pessoas.map(({ id, nome }) => chip('pessoa', id, nome, estado.pessoas.has(id))).join('');
}

function filtroIdade(estado) {
  const luna = dados.familia.pessoas.find((pessoa) => pessoa.id === 'luna');
  return toggle('restringirIdade', `Restringir à idade da Luna (${luna.idade} anos)`, estado);
}

function badge(texto, classe = '') {
  return texto ? `<span class="badge ${classe}">${escapar(texto)}</span>` : '';
}

function filtrosFilmes(estado) {
  return `<section class="controls" aria-label="Filtros para assistir">
    <div class="controls-head">
      <fieldset><legend>Quem vai assistir?</legend><div class="chips">${pessoas(estado)}</div></fieldset>
      ${toggle('gratis', 'Sem custo extra', estado)}
    </div>
    ${filtrosRapidos(estado, temposFilmes, [['imdb', 'IMDb'], ['', 'Para a companhia']])}
    <details class="more">
      <summary>${icon('sliders')} Mais filtros</summary>
      <div class="advanced">
        ${select('tipo', 'Tipo', [['', 'Filmes e séries'], ['filme', 'Somente filmes'], ['serie', 'Somente séries']], estado)}
        ${select('servico', 'Minhas assinaturas', [['', 'Todos os serviços'], ...dados.familia.assinaturasVideo.map((nome) => [nome, nome])], estado)}
        ${select('clima', 'Clima', [['', 'Qualquer clima'], ['leve', 'Leve'], ['ação', 'Ação'], ['inventivo', 'Inventivo'], ['emocionante', 'Emocionante'], ['aventura', 'Aventura'], ['humor absurdo', 'Humor absurdo']], estado)}
        ${filtroIdade(estado)}
      </div>
    </details>
  </section>`;
}

function filtrosJogos(estado) {
  return `<section class="controls" aria-label="Filtros para jogar">
    <div class="game-controls">
      <fieldset><legend>Quantas pessoas jogam?</legend>
        <div class="steppers">
          <button type="button" data-action="numero" data-value="-1" aria-label="Diminuir jogadores">−</button>
          <input data-setting="numero" type="number" min="1" max="100" inputmode="numeric" aria-label="Número de jogadores" value="${estado.numero}">
          <button type="button" data-action="numero" data-value="1" aria-label="Aumentar jogadores">+</button>
        </div>
      </fieldset>
    </div>
    <div class="game-toggles">
      ${toggle('iniciantes', 'Tem iniciantes', estado)}
      ${toggle('todos', 'Todos na partida', estado)}
    </div>
    ${filtrosRapidos(estado, temposJogos, [['critica', 'Metacritic · crítica'], ['opencritic', 'OpenCritic · crítica'], ['comunidade', 'Deku Deals · comunidade'], ['usuarios', 'Metacritic · jogadores'], ['', 'Para o grupo']])}
    <fieldset class="platform-filters"><legend>Plataformas</legend>
      <div class="chips">
        ${chip('plataforma', '', 'Todos os aparelhos', !estado.plataformas.size)}
        ${Object.entries(dados.familia.plataformas).map(([id, info]) => chip('plataforma', id, info.nome, estado.plataformas.has(id))).join('')}
      </div>
      <p class="help">Selecione uma ou mais plataformas. Sem seleção, entram todos os aparelhos.</p>
    </fieldset>
    <div class="multiplayer-filters">
      ${select('multiplayer', 'Multiplayer', [['', 'Local e online'], ['local', 'Local'], ['online', 'Online']], estado)}
      ${toggle('gameshare', 'GameShare local · Switch 2 + Switch 1', estado)}
    </div>
    <p class="help">GameShare usa os dois consoles próximos, com uma cópia no Switch 2. Inclua os dois aparelhos ou selecione todos.</p>
    <details class="more">
      <summary>${icon('sliders')} Mais filtros</summary>
      <div class="advanced">
        <fieldset><legend>Alguém cuida do Leo?</legend>
          <div class="chips">
            ${chip('leo', 'livre', 'Sim', estado.leo === 'livre')}
            ${chip('leo', 'turnos', 'Vamos revezar', estado.leo === 'turnos')}
          </div>
        </fieldset>
        ${toggle('celular', 'Celular como controle', estado)}
        ${toggle('soCoop', 'Só cooperativos', estado)}
        ${toggle('gratis', 'Sem custo extra', estado)}
      </div>
    </details>
  </section>`;
}

function filtrosLeitura(estado) {
  return `<section class="controls" aria-label="Filtros de leitura">
    <div class="controls-head">
      <fieldset><legend>Para quem?</legend><div class="chips">${pessoas(estado)}</div></fieldset>
      ${toggle('gratis', 'Audible sem custo extra', estado)}
    </div>
    <div class="quick-controls">
      ${select('formato', 'Onde ler ou ouvir?', [['', 'Ambos'], ...Object.entries(formatos)], estado)}
      ${select('ordenacao', 'Ordenar por', [['', 'Recomendação'], ['critica', 'Crítica']], estado)}
    </div>
  </section>`;
}

function cartaz(rotulo, figura) {
  return `<div class="poster"><span>${escapar(rotulo)}</span>${icon(figura)}</div>`;
}

function idade(valor) {
  return valor === 0 ? 'Livre' : valor == null ? '' : `${valor}+`;
}

function filmeCard(filme, destaque, index) {
  const titulo = tituloFilme(filme);
  const origem = filme.extra ? 'Sugestão extra' : tipoNome[filme.tipo];
  if (filme.concluido) {
    return `<article class="card" data-id="${escapar(filme.id)}"><h3>${escapar(titulo)}</h3><p class="availability">Visto em ${dataBR(filme.concluido)}</p>
      <p class="reason">${pontos(...dados.familia.pessoas.filter((pessoa) => filme.pessoas.includes(pessoa.id)).map((pessoa) => pessoa.nome))}</p></article>`;
  }
  const nota = filme.nota == null ? '' : `IMDb ${filme.nota.toFixed(1).replace('.', ',')}`;
  const tempo = filme.minutos ? `${filme.minutos} min${filme.tipo === 'serie' ? `/${filme.duracaoEscopo || 'ep.'}` : ''}` : '';
  const motivo = filme.motivo || `Da lista de ${dados.familia.pessoas.filter((pessoa) => filme.pessoas.includes(pessoa.id)).map((pessoa) => pessoa.nome).join(', ')}.`;
  const temBadges = (configuracoes.nota && nota) || (configuracoes.idade && idade(filme.idade))
    || (configuracoes.minutos && tempo) || (configuracoes.streaming && semCusto(filme.acesso));
  const alternativo = titulo === filme.titulo ? filme.tituloIngles : filme.titulo;
  return `<article class="card" data-id="${escapar(filme.id)}" data-rank="${index}" data-extra="${Boolean(filme.extra)}">
    ${destaque ? cartaz(origem, 'film') : ''}
    <div class="card-body">
      ${destaque ? '' : `<p class="eyebrow">${escapar(origem)}</p>`}
      <h3>${escapar(titulo)}${configuracoes.ano ? ` <span class="year">${escapar(filme.ano)}</span>` : ''}</h3>
      ${temBadges ? `<div class="badges">${badge(configuracoes.nota && nota)}${badge(configuracoes.idade && idade(filme.idade))}${badge(configuracoes.minutos && tempo)}${badge(configuracoes.streaming && semCusto(filme.acesso) ? 'Sem custo extra' : '', 'ready')}</div>` : ''}
      ${configuracoes.streaming ? `<p class="availability">${escapar(filme.streaming)}</p>` : ''}
      ${configuracoes.direcao && filme.direcao ? `<p class="reason">Direção · ${escapar(filme.direcao)}</p>` : ''}
      ${configuracoes.motivo && (destaque || filme.motivo) ? `<p class="reason">${escapar(motivo)}</p>` : ''}
      <details>
        <summary>Detalhes</summary>
        <p>${pontos(alternativo && alternativo !== titulo ? alternativo : '', filme.ano, nota, tempo)}</p>
        ${filme.direcao ? `<p>Direção · ${escapar(filme.direcao)}</p>` : ''}
        <p>${escapar(motivo)}</p>
        ${filme.acessibilidade ? `<p>${escapar(filme.acessibilidade)}</p>` : ''}
        <p>${filme.idade == null ? 'Classificação indicativa a confirmar.' : `Classificação · ${idade(filme.idade)}`}</p>
        <p>${escapar(filme.streaming)}</p>
        ${filme.data ? `<p>Streaming consultado em ${dataBR(filme.data)}.</p>` : ''}
        <div class="card-links">
          ${link(filme.fonte, 'Onde assistir')}
          ${link(filme.notaFonte, 'Conferir no IMDb')}
          ${link(filme.idadeFonte, 'Fonte da classificação')}
          ${link(filme.duracaoFonte, 'Fonte de duração')}
          ${fonteCritica(filme.critica)}
        </div>
      </details>
    </div>
  </article>`;
}

function vagas(modo) {
  const q = capacidade(modo, dados.familia.plataformas[modo.plataforma]);
  if (modo.aConfirmar) return q ? `Até ${q} · a confirmar` : 'Participantes a confirmar';
  if (q === Infinity) return 'Equipe sem limite fixo';
  return `${modo.min === q ? q : `${modo.min}–${q}`} ${q === 1 ? 'jogador' : 'jogadores'}`;
}

function multiplayerNome(modo) {
  if (modo.gameshare) return 'Local · GameShare · Switch 2 + Switch 1';
  if (modo.multiplayer === 'online') return 'Online · pela internet';
  return modo.conexao === 'sem-fio' ? 'Local · entre consoles' : modo.conexao === 'dispositivos' ? 'Local · dispositivos do grupo' : 'Local · mesmo console';
}

function descricaoModo(modo) {
  const dispositivo = dados.familia.plataformas[modo.plataforma].nome;
  return `${pontos(dispositivo, multiplayerNome(modo), vagas(modo), modo.aConfirmar ? '' : controleNome[modo.controle], acessoNome[modo.acesso], modo.servico,
    modo.assinaturaOnline ? `${modo.assinaturaOnline} para jogar online` : '')}${modo.setup ? `<br>${escapar(modo.setup)}` : ''} ${link(modo.fonte, 'Fonte')}${modo.data ? ` · ${escapar(dataBR(modo.data))}` : ''}`;
}

function jogoCard({ jogo, modo, modos, encaixe, minutos }, destaque, index) {
  const rotulo = encaixe === 'todos' ? (modo.turnos ? 'Todos, por turnos' : 'Todos na partida') : encaixe === 'rodizio' ? 'Dá para revezar' : 'Confira o modo';
  const acesso = modo.acesso === 'incluido' ? `Incluído · ${modo.servico}` : modo.acesso === 'assinatura' ? `Requer ${modo.servico || 'assinatura'}` : acessoNome[modo.acesso];
  const consulta = modo.acesso === 'tenho' || modo.acesso === 'edicao' ? dados.deku.consultadoEm : modo.data;
  const outros = modos.filter((opcao) => opcao !== modo);
  const plataformas = [...new Set(modos.flatMap((opcao) => opcao.aparelhos || [opcao.plataforma]))];
  const nomesPlataformas = plataformas.map((id) => dados.familia.plataformas[id].nome);
  const acessoRotulo = plataformas.length > 1 ? `${dados.familia.plataformas[modo.plataforma].nome} · ${acesso}` : acesso;
  const critica = notaCritica(jogo.critica);
  const opencritic = notaCritica(jogo.opencritic);
  const comunidade = jogo.comunidadeDeku ? `Deku ${jogo.comunidadeDeku.valor.toFixed(1).replace('.', ',')}/5` : '';
  return `<article class="card" data-id="${jogo.id}" data-rank="${index}" data-fit="${encaixe}">
    ${destaque ? cartaz(rotulo, modo.controle === 'celular' ? 'phone' : 'game') : ''}
    <div class="card-body">
      <h3>${escapar(jogo.titulo)} <span class="year">${escapar(jogo.ano || 'Ano a confirmar')}</span></h3>
      <div class="badges game-rating">${badge(critica)}${badge(opencritic)}${badge(comunidade)}${!critica && !opencritic && !comunidade ? badge(jogo.avaliacoesConsultadas ? 'Sem avaliação no Deku' : 'Sem avaliação cadastrada') : ''}</div>
      <p class="availability game-platforms">${pontos(...nomesPlataformas)}</p>
      <div class="badges">${badge(vagas(modo))}${badge(minutos ? `${modo.tempo.estimativa || encaixe === 'rodizio' ? '≈ ' : ''}${minutosTexto(minutos)}` : '')}${badge(acessoRotulo, semCusto(modo.acesso) && !modo.custoOnline ? 'ready' : 'caution')}${badge(jogo.desejado ? 'Na lista de desejos' : '')}</div>
      <p class="reason">${pontos(jogo.lancado ? rotulo : 'Lançamento a confirmar', multiplayerNome(modo), modo.aConfirmar ? '' : controleNome[modo.controle])}</p>
      ${modo.assinaturaOnline ? `<p class="reason">${escapar(modo.assinaturaOnline)} para jogar online${modo.custoOnline ? ' · assinatura não registrada como ativa' : ''}.</p>` : ''}
      ${jogo.motivo ? `<p class="reason">${escapar(jogo.motivo)}</p>` : ''}
      ${encaixe === 'rodizio' || estados.jogos.leo === 'turnos' ? `<p class="reason">${escapar(modo.rodadas || '')}</p>` : ''}
      <div class="card-links game-links"><a class="secondary" href="https://www.youtube.com/results?search_query=${encodeURIComponent(jogo.titulo)}" target="_blank" rel="noopener noreferrer" aria-label="${escapar(`Buscar ${jogo.titulo} no YouTube`)}">Buscar no YouTube ↗</a>${link(jogo.deku, 'Deku Deals ↗')}</div>
      <details>
        <summary>Como jogar</summary>
        <p>${escapar(modo.setup || 'Consulte a fonte para conferir o modo e os controles.')}</p>
        ${modo.aConfirmar ? '<p>Modo importado, a confirmar. Confira os participantes, os aparelhos e a disponibilidade na fonte.</p>' : ''}
        ${modo.controle === 'individual' && dados.familia.plataformas[modo.plataforma].controles == null ? '<p>Confiram quantos controles compatíveis estão disponíveis.</p>' : ''}
        ${modo.rodadas && encaixe !== 'rodizio' && estados.jogos.leo !== 'turnos' ? `<p>${escapar(modo.rodadas)}</p>` : ''}
        ${jogo.acessibilidade ? `<p>${escapar(jogo.acessibilidade)}</p>` : ''}
        ${minutos ? `<p>${escapar(modo.tempo.contexto)}${encaixe === 'rodizio' ? ' O tempo exibido inclui uma bateria para cada grupo.' : ''}</p>` : ''}
        ${link(modo.tempo?.fonte, 'Fonte de duração')}
        ${fonteCritica(jogo.critica)}
        ${fonteCritica(jogo.opencritic)}
        ${jogo.usuariosMetacritic ? `<p>Metacritic · jogadores: ${escapar(jogo.usuariosMetacritic.valor)}/10.</p>` : ''}
        ${jogo.comunidadeDeku ? `<p>Deku Deals · comunidade: ${escapar(jogo.comunidadeDeku.valor)}/5${jogo.comunidadeDeku.votos ? ` · ${jogo.comunidadeDeku.votos} avaliações` : ''}. Consulta em ${dataBR(jogo.comunidadeDeku.data)}.</p>` : ''}
        ${link(jogo.anoFonte, 'Fonte do ano de lançamento')}
        ${outros.length ? `<p>Outros modos e plataformas</p><ul>${outros.map((outro) => `<li>${descricaoModo(outro)}</li>`).join('')}</ul>` : ''}
        ${consulta ? `<p>Dados consultados em ${dataBR(consulta)}.</p>` : ''}${link(modo.fonte, 'Conferir fonte')}
      </details>
    </div>
  </article>`;
}

function leituraCard(obra, destaque, index) {
  const rotulo = [...new Set(obra.edicoes.map((edicao) => formatos[edicao.formato]))].join(' · ') || 'Leitura';
  return `<article class="card" data-id="${escapar(obra.id)}" data-rank="${index}">
    ${destaque ? cartaz(rotulo, 'book') : ''}
    <div class="card-body">
      ${destaque ? '' : `<p class="eyebrow">${escapar(rotulo)}</p>`}
      <h3>${escapar(obra.titulo)}</h3>
      <p class="availability">${escapar(obra.autor)}</p>
      <div class="badges">${badge(notaCritica(obra.critica))}${badge(obra.estadoLeitura)}</div>
      ${obra.motivo ? `<p class="reason">${escapar(obra.motivo)}</p>` : ''}
      ${obra.historico ? `<p>${escapar(obra.historico)}</p>` : ''}
      ${obra.edicoes.length ? '' : '<p>Edição e disponibilidade a conferir.</p>'}
      <ul class="edition-list">
        ${obra.edicoes.map((edicao) => `<li>
          <div>${link(edicao.fonte, edicao.formato === 'audible' ? 'Abrir no Audible' : 'Abrir na Amazon')}${badge(edicao.rotulo, semCusto(edicao.acesso) ? 'ready' : '')}</div>
          <p>${pontos(edicao.tipo, edicao.narracao, edicao.minutos ? minutosTexto(edicao.minutos) : '', edicao.idioma)}</p>
          <p>${edicao.formato === 'audible' ? 'Oferta consultada' : 'Edição consultada'} em ${dataBR(edicao.data)}.</p>
        </li>`).join('')}
      </ul>
      ${obra.critica || obra.edicoes.some((edicao) => edicao.evidencia) ? `<details><summary>Fontes</summary>
        ${obra.critica ? `<p>${escapar(obra.critica.contexto)}</p>${fonteCritica(obra.critica)}` : ''}
        ${obra.edicoes.map((edicao) => link(edicao.evidencia, 'Conferir inclusão no Audible')).join('')}
      </details>` : ''}
    </div>
  </article>`;
}

const secoes = {
  filmes: { filtros: filtrosFilmes, separar: separarFilmes, card: filmeCard, exemplo: 'Ex. Amnésia', abas: [['companhia', 'Para esta companhia'], ['todos', 'Todo o catálogo'], ['vistos', 'Já vistos']] },
  jogos: { filtros: filtrosJogos, separar: separarJogos, card: jogoCard, exemplo: 'Ex. Mario Kart', abas: [['encaixe', 'Para este grupo'], ['acervo', 'Todo o catálogo']] },
  leitura: { filtros: filtrosLeitura, separar: separarLeitura, card: leituraCard, exemplo: 'Ex. Machado de Assis', abas: [['companhia', 'Para esta companhia'], ['todos', 'Todo o catálogo']] },
};

function catalogoTemplate(secao, estado) {
  const { abas, exemplo } = secao;
  return `<section class="section" aria-labelledby="sugestoes">
    <div class="section-head">
      <div><h2 id="sugestoes">${icon('star')} Para hoje</h2><p id="contexto"></p></div>
      <button type="button" class="secondary" data-action="variar">Outras ideias</button>
    </div>
    <div id="destaques" class="${pagina === 'filmes' ? 'film-highlights' : 'spotlights'}"></div>
  </section>
  <section class="section" aria-labelledby="catalogo">
    <div class="section-head">
      <div><h2 id="catalogo">Catálogo</h2><p id="contagem" role="status"></p></div>
      <label class="field"><span>Filtrar este catálogo</span><input class="search" data-setting="busca" type="search" placeholder="${exemplo}" value="${escapar(estado.busca)}"></label>
    </div>
    <div class="chips catalog-tabs" aria-label="Visualização do catálogo">${abas.map(([id, titulo]) => chip('aba', id, titulo, id === estado.aba)).join('')}</div>
    <div id="resultados" class="catalog-grid"></div><div id="resultados-extras"></div>
    <div class="catalog-more"><button type="button" class="secondary" data-action="mostrar">Ver mais</button></div>
    ${pagina === 'jogos' ? `<p class="help">Deku Deals · ${dados.deku.colecao} na coleção e ${dados.deku.desejos} na lista de desejos · consulta em ${dataBR(dados.deku.consultadoEm)}.</p>` : ''}
  </section>`;
}

function atualizarResultados() {
  const estado = estados[pagina];
  const jogos = pagina === 'jogos';
  const { separar, card } = secoes[pagina];
  const { recomendados, lista } = separar(dados, estado);
  const nomes = dados.familia.pessoas.filter((pessoa) => estado.pessoas?.has(pessoa.id)).map((pessoa) => pessoa.nome);
  const filmes = pagina === 'filmes';
  const principais = filmes ? recomendados.filter((item) => !item.extra) : recomendados;
  const extras = filmes ? recomendados.filter((item) => item.extra) : [];
  const min = Math.min(3, principais.length);
  const inicio = estado.offset % (principais.length || 1);
  const destaques = Array.from({ length: min }, (_, index) => principais[(inicio + index) % principais.length]);
  const contexto = jogos ? `${estado.numero} ${estado.numero === 1 ? 'jogador' : 'jogadores'}${estado.leo === 'turnos' ? ' · com pausas ou turnos' : ''}${estado.iniciantes ? ' · com iniciantes' : ''}`
    : nomes.length ? nomes.join(' + ') : 'Qualquer companhia';
  $('#contexto').textContent = [contexto, estado.tempo ? `até ${minutosTexto(estado.tempo)}` : ''].filter(Boolean).join(' · ');
  $('[data-action="variar"]').hidden = principais.length <= 3;
  const desenhar = (itens, destaque) => itens.map((item, index) => card(item, destaque, index)).join('');
  const vazio = '<p class="status">Nenhuma sugestão para esta combinação. Experimente ajustar os filtros.</p>';
  if (filmes) {
    $('#destaques').innerHTML = `<section class="movie-group"><h3>Do catálogo</h3>
      ${destaques.length ? `<div class="spotlights">${desenhar(destaques, true)}</div>`
        : '<p class="status">Nenhum título do catálogo combina com os filtros atuais.</p>'}</section>
      ${extras.length ? `<section class="movie-group"><h3>Sugestões extras</h3><div class="spotlights">${desenhar(extras.slice(0, 3), true)}</div></section>` : ''}`;
  } else {
    $('#destaques').innerHTML = destaques.length ? desenhar(destaques, true) : vazio;
  }
  $('#contagem').textContent = `${lista.length} ${lista.length === 1 ? 'resultado' : 'resultados'}`;
  const visiveis = lista.slice(0, estado.limite);
  const regulares = filmes ? visiveis.filter((item) => !item.extra) : visiveis;
  const adicionais = filmes ? visiveis.filter((item) => item.extra) : [];
  $('#resultados').innerHTML = regulares.length ? desenhar(regulares, false)
    : !lista.length ? '<p class="status">Nenhum resultado com os filtros atuais.</p>' : '';
  $('#resultados-extras').innerHTML = adicionais.length
    ? `<section class="movie-group"><h3>Sugestões extras</h3><div class="catalog-grid">${desenhar(adicionais, false)}</div></section>` : '';
  $('[data-action="mostrar"]').hidden = lista.length <= estado.limite;
}

function resultadoSelecionado() {
  const daBusca = gruposBusca.find((grupo) => grupo.secao === pagina)?.resultados
    .find((resultado) => resultado.ficha.id === tituloSelecionado);
  if (daBusca) return daBusca.jogo || daBusca.ficha;
  if (pagina === 'filmes' || pagina === 'leitura') {
    return dados[pagina].find((ficha) => ficha.id === tituloSelecionado);
  }
  return separarJogos(dados, { ...estados.jogos, busca: '', plataformas: new Set(), multiplayer: '', gameshare: false, gratis: false,
    tempo: 0, celular: false, soCoop: false, aba: 'acervo' }).lista.find(({ jogo }) => jogo.id === tituloSelecionado);
}

function exibirSelecao() {
  const destino = $('#ficha-selecionada');
  if (!destino) return;
  const ficha = tituloSelecionado && resultadoSelecionado();
  destino.hidden = !ficha;
  destino.innerHTML = ficha ? `<div class="section-head"><h2 tabindex="-1">Resultado da busca</h2>
    <a class="secondary close-selection" href="#${pagina}">Fechar ficha</a></div>
    ${secoes[pagina].card(ficha, false, 0)}` : '';
  destino.querySelector('details')?.setAttribute('open', '');
}

function mudarPagina() {
  const [rota, id = ''] = location.hash.slice(1).split('/');
  if (rota === 'conteudo') return;
  const nova = rota === 'tabuleiro' ? 'leitura' : Object.hasOwn(titulos, rota) ? rota : 'filmes';
  if (nova === pagina && id === tituloSelecionado) return;
  pagina = nova;
  tituloSelecionado = id;
  const [label, titulo, texto] = titulos[pagina];
  $('.hero').dataset.section = pagina;
  $('#hero-label').textContent = label;
  $('#hero-title').innerHTML = titulo;
  $('#hero-copy').textContent = texto;
  document.querySelectorAll('[data-page]').forEach((el) => {
    if (el.dataset.page === pagina) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
  const estado = estados[pagina];
  const secao = secoes[pagina];
  elementos.innerHTML = '<section id="ficha-selecionada" class="section" hidden></section>'
    + secao.filtros(estado) + catalogoTemplate(secao, estado);
  exibirSelecao();
  atualizarResultados();
  if (id && !$('#ficha-selecionada').hidden) {
    $('#ficha-selecionada h2').focus({ preventScroll: true });
    $('#ficha-selecionada').scrollIntoView();
  } else window.scrollTo(0, 0);
}

function trocarPressionado(botao, ativo) {
  botao.setAttribute('aria-pressed', String(ativo));
  botao.querySelector('svg')?.remove();
  if (ativo) botao.insertAdjacentHTML('afterbegin', icon('tick'));
}

function novoTamanho(estado, numero) {
  estado.numero = Math.max(1, Math.min(100, Math.round(numero)));
  $('[data-setting="numero"]').value = estado.numero;
}

elementos.addEventListener('click', (event) => {
  const botao = event.target.closest('button[data-action]');
  const estado = estados[pagina];
  if (!botao || !estado) return;
  const { action, value } = botao.dataset;
  if (action === 'variar') {
    estado.offset += 3;
  } else if (action === 'mostrar') {
    estado.limite += 12;
  } else {
    estado.offset = 0;
    estado.limite = 12;
    if (action === 'pessoa') {
      if (estado.pessoas.has(value)) estado.pessoas.delete(value);
      else estado.pessoas.add(value);
      trocarPressionado(botao, estado.pessoas.has(value));
    } else if (action === 'plataforma') {
      if (!value) estado.plataformas.clear();
      else if (estado.plataformas.has(value)) estado.plataformas.delete(value);
      else estado.plataformas.add(value);
      document.querySelectorAll('[data-action="plataforma"]').forEach((no) => trocarPressionado(no,
        no.dataset.value ? estado.plataformas.has(no.dataset.value) : !estado.plataformas.size));
    } else if (action === 'aba' || action === 'leo') {
      estado[action] = action === 'leo' && estado[action] === value ? '' : value;
      document.querySelectorAll(`[data-action="${action}"]`).forEach((no) => trocarPressionado(no, no.dataset.value === estado[action]));
    } else if (action === 'numero') {
      novoTamanho(estado, estado.numero + Number(value));
    }
  }
  atualizarResultados();
});

function ajustarFiltro(event) {
  const campo = event.target;
  const estado = estados[pagina];
  const chave = campo.dataset.setting;
  if (!estado || !chave || (event.type === 'input' && chave !== 'busca') || (event.type === 'change' && chave === 'busca')) return;
  if (chave === 'numero') novoTamanho(estado, Number(campo.value) || estado.numero);
  else if (campo.type === 'checkbox') estado[chave] = campo.checked;
  else estado[chave] = chave === 'tempo' ? Number(campo.value) : campo.value;
  if (chave === 'gameshare' && estado.gameshare) {
    estado.multiplayer = 'local';
    $('[data-setting="multiplayer"]').value = 'local';
  } else if (chave === 'multiplayer' && estado.multiplayer === 'online') {
    estado.gameshare = false;
    $('[data-setting="gameshare"]').checked = false;
  }
  estado.offset = 0;
  estado.limite = 12;
  atualizarResultados();
}
elementos.addEventListener('change', ajustarFiltro);
elementos.addEventListener('input', ajustarFiltro);

const campoBusca = $('#termo-busca');
const painelBusca = $('#painel-busca');
const botaoLimpar = $('#limpar-busca');

function fecharBusca() {
  painelBusca.hidden = true;
  $('#contagem-busca').textContent = '';
}

function mostrarBusca() {
  const termo = campoBusca.value.trim();
  botaoLimpar.hidden = !termo;
  fecharBusca();
  if (!dados) return;
  if (!termo && document.activeElement === campoBusca) {
    const exemplos = ['Filmes da Netflix até 90 min', 'Jogos para 8 no Switch', 'Kafka no Audible'];
    painelBusca.innerHTML = `<section class="search-examples"><h2>Experimente buscar</h2>
      ${exemplos.map((exemplo) => `<button type="button" class="secondary" data-exemplo="${escapar(exemplo)}">${escapar(exemplo)}</button>`).join('')}
    </section>`;
    painelBusca.hidden = false;
    return;
  }
  if (termo.length < 2) return;
  gruposBusca = buscarNoCatalogo(dados, termo);
  const linhas = (secao, items) => `<ul>${items.map(({ ficha, modo }) => {
    const titulo = secao === 'filmes' ? tituloFilme(ficha) : ficha.titulo;
    const meta = secao === 'filmes' ? pontos(ficha.ano, ficha.extra ? 'Sugestão extra' : tipoNome[ficha.tipo])
      : secao === 'jogos' ? pontos(dados.familia.plataformas[modo.plataforma].nome)
        : pontos(ficha.autor, ...new Set(ficha.edicoes.map((edicao) => formatos[edicao.formato])));
    return `<li><a href="#${secao}/${encodeURIComponent(ficha.id)}"><strong>${escapar(titulo)}</strong>${meta ? `<span>${meta}</span>` : ''}</a></li>`;
  }).join('')}</ul>`;
  painelBusca.innerHTML = gruposBusca.length ? gruposBusca.map(({ secao, resultados }) => `
    <section><h2>${titulos[secao][0]}</h2>${linhas(secao, resultados.slice(0, 4))}
      ${resultados.length > 4 ? `<details><summary>Mais ${resultados.length - 4} ${resultados.length === 5 ? 'resultado' : 'resultados'}</summary>
        ${linhas(secao, resultados.slice(4))}</details>` : ''}
    </section>`).join('') : '<p class="search-empty">Nenhum resultado para essa busca.</p>';
  painelBusca.hidden = false;
  const quantidade = gruposBusca.reduce((total, grupo) => total + grupo.resultados.length, 0);
  $('#contagem-busca').textContent = `${quantidade} ${quantidade === 1 ? 'resultado' : 'resultados'} na busca`;
}

campoBusca.addEventListener('input', mostrarBusca);
campoBusca.addEventListener('focus', mostrarBusca);
$('#form-busca').addEventListener('submit', (event) => {
  event.preventDefault();
  mostrarBusca();
  painelBusca.querySelector('a')?.focus();
});
botaoLimpar.addEventListener('click', () => {
  campoBusca.value = '';
  campoBusca.focus();
  mostrarBusca();
});
painelBusca.addEventListener('click', ({ target }) => {
  const exemplo = target.closest('[data-exemplo]');
  if (exemplo) {
    campoBusca.value = exemplo.dataset.exemplo;
    campoBusca.focus();
    mostrarBusca();
    return;
  }
  const resultado = target.closest('a');
  if (!resultado) return;
  fecharBusca();
  if (location.hash === resultado.hash) {
    exibirSelecao();
    $('#ficha-selecionada h2')?.focus();
    $('#ficha-selecionada').scrollIntoView();
  }
});
document.addEventListener('click', (event) => {
  if (!event.composedPath().includes($('#busca-global'))) fecharBusca();
});
$('#busca-global').addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !painelBusca.hidden) {
    event.preventDefault();
    campoBusca.focus();
    fecharBusca();
  }
});

try {
  const resposta = await fetch('catalogo.json');
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
  dados = await resposta.json();
  estados.filmes.restringirIdade = dados.familia.filtros?.restringirIdade ?? false;
  mudarPagina();
  addEventListener('hashchange', mudarPagina);
} catch (erro) {
  console.error(erro);
  elementos.innerHTML = '<p class="status" role="alert">O catálogo não carregou. <a href="./">Tentar de novo</a></p>';
}
