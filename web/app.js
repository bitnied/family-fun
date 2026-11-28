import { capacidade, separarFilmes, separarJogos, semCusto } from './recomendacao.js';

const paths = {
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4"/>',
  game: '<path d="M7.5 7h9a4.2 4.2 0 0 1 4.1 3.4l1 5.5a2.2 2.2 0 0 1-3.6 2l-3-2.4H9l-3 2.4a2.2 2.2 0 0 1-3.6-2l1-5.5A4.2 4.2 0 0 1 7.5 7Z"/><path d="M6 11h5m-2.5-2.5v5m7-1.5h.02m3-1.5h.02"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3" transform="rotate(12 12 12)"/><path d="M8.5 8.5h.01m7 0h.01m-3.51 3.5h.01m-3.51 3.5h.01m7 0h.01" stroke-width="2.7"/>',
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
  filmes: ['Filmes e séries', 'O que vamos<br>assistir?', 'Escolha a companhia e encontre uma boa sessão para hoje.'],
  jogos: ['Videogames', 'O que vamos<br>jogar?', 'Encontre um jogo que comporte a turma, com espaço para revezar.'],
  tabuleiro: ['Jogos de tabuleiro', 'Na próxima<br>rodada', 'A seção de jogos de tabuleiro está prevista para uma próxima versão.'],
};
const elementos = $('#app');
const estados = {
  filmes: { pessoas: new Set(['tiago', 'elisa', 'luna']), gratis: true, aceitarIdade: false, aba: 'companhia', busca: '', tipo: '', servico: '', tempo: 0, clima: '', offset: 0, limite: 12 },
  jogos: { pessoas: new Set(), gratis: false, aceitarIdade: false, aba: 'encaixe', busca: '', numero: 4, leo: '', iniciantes: false, todos: false, soCoop: false, celular: false, plataforma: '', offset: 0, limite: 12 },
};
let pagina = '';
let dados;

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

function pessoas(estado) {
  return dados.familia.pessoas.map(({ id, nome }) => chip('pessoa', id, nome, estado.pessoas.has(id))).join('');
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
    <details class="more">
      <summary>${icon('sliders')} Mais filtros</summary>
      <div class="advanced">
        ${select('tipo', 'Tipo', [['', 'Filmes e séries'], ['filme', 'Somente filmes'], ['serie', 'Somente séries']], estado)}
        ${select('servico', 'Minhas assinaturas', [['', 'Todos os serviços'], ...dados.familia.assinaturasVideo.map((nome) => [nome, nome])], estado)}
        ${select('clima', 'Clima', [['', 'Qualquer clima'], ['leve', 'Leve'], ['ação', 'Ação'], ['inventivo', 'Inventivo'], ['emocionante', 'Emocionante'], ['aventura', 'Aventura']], estado)}
        ${select('tempo', 'Duração confirmada', [[0, 'Qualquer duração'], [60, 'Até 1 hora'], [90, 'Até 1h30'], [120, 'Até 2 horas']], estado)}
        ${toggle('aceitarIdade', 'Incluir faixas etárias a revisar', estado)}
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
      <fieldset><legend>Quem da família joga?</legend><div class="chips">${pessoas(estado)}</div></fieldset>
      <fieldset><legend>Alguém cuida do Leo?</legend>
        <div class="chips">
          ${chip('leo', 'livre', 'Sim', estado.leo === 'livre')}
          ${chip('leo', 'turnos', 'Vamos revezar', estado.leo === 'turnos')}
        </div>
      </fieldset>
    </div>
    <div class="game-toggles">
      ${toggle('iniciantes', 'Tem iniciantes', estado)}
      ${toggle('todos', 'Todos na partida', estado)}
    </div>
    <details class="more">
      <summary>${icon('sliders')} Mais filtros</summary>
      <div class="advanced">
        ${select('plataforma', 'Plataforma', [['', 'Todos os aparelhos'], ...Object.entries(dados.familia.plataformas).map(([id, info]) => [id, info.nome])], estado)}
        ${toggle('celular', 'Celular como controle', estado)}
        ${toggle('soCoop', 'Só cooperativos', estado)}
        ${toggle('gratis', 'Sem custo extra', estado)}
        ${toggle('aceitarIdade', 'Incluir faixas etárias a revisar', estado)}
      </div>
    </details>
  </section>`;
}

function cartaz(rotulo, figura) {
  return `<div class="poster"><span>${escapar(rotulo)}</span>${icon(figura)}</div>`;
}

function idade(valor) {
  return valor === 0 ? 'Livre' : valor == null ? '' : `${valor}+`;
}

function filmeCard(filme, destaque, index) {
  const origem = filme.extra ? 'Sugestão fora do catálogo' : tipoNome[filme.tipo];
  if (filme.concluido) {
    return `<article class="card"><h3>${escapar(filme.titulo)}</h3><p class="availability">Visto em ${dataBR(filme.concluido)}</p>
      <p class="reason">${pontos(...dados.familia.pessoas.filter((pessoa) => filme.pessoas.includes(pessoa.id)).map((pessoa) => pessoa.nome))}</p></article>`;
  }
  const nota = filme.nota == null ? '' : `IMDb ${filme.nota.toFixed(1).replace('.', ',')}`;
  const motivo = filme.motivo || `Da lista de ${dados.familia.pessoas.filter((pessoa) => filme.pessoas.includes(pessoa.id)).map((pessoa) => pessoa.nome).join(', ')}.`;
  const fonte = link(filme.fonte, 'Ver no catálogo');
  return `<article class="card" data-id="${filme.id}" data-rank="${index}">
    ${destaque ? cartaz(origem, 'film') : ''}
    <div class="card-body">
      ${destaque ? '' : `<p class="eyebrow">${escapar(origem)}</p>`}
      <h3>${escapar(filme.titulo)} <span class="year">${escapar(filme.ano)}</span></h3>
      <div class="badges">${badge(nota)}${badge(idade(filme.idade))}${badge(filme.minutos ? `${filme.minutos} min${filme.tipo === 'serie' ? '/ep.' : ''}` : '')}${badge(semCusto(filme.acesso) ? 'Sem custo extra' : '', 'ready')}</div>
      <p class="availability">${escapar(filme.streaming)}</p>
      ${destaque || filme.motivo ? `<p class="reason">${escapar(motivo)}</p>` : ''}
      <details>
        <summary>Detalhes</summary>
        ${filme.direcao ? `<p>Direção · ${escapar(filme.direcao)}</p>` : ''}
        ${filme.acessibilidade ? `<p>${escapar(filme.acessibilidade)}</p>` : ''}
        <p>${filme.idade == null ? 'Classificação indicativa a confirmar.' : `Classificação · ${idade(filme.idade)}`}</p>
        ${filme.idadeFonte ? link(filme.idadeFonte, 'Fonte da classificação') : ''}
        ${filme.data ? `<p>Streaming consultado em ${dataBR(filme.data)}.</p>` : ''}${fonte}
      </details>
    </div>
  </article>`;
}

function vagas(modo) {
  const q = capacidade(modo, dados.familia.plataformas[modo.plataforma]);
  if (modo.aConfirmar) return q ? `Até ${q} locais · a confirmar` : 'Modo local a confirmar';
  if (q === Infinity) return 'Equipe sem limite fixo';
  return `${modo.min === q ? q : `${modo.min}–${q}`} ${q === 1 ? 'jogador' : 'jogadores'}`;
}

function descricaoModo(modo) {
  const dispositivo = dados.familia.plataformas[modo.plataforma].nome;
  return pontos(dispositivo, vagas(modo), modo.aConfirmar ? '' : controleNome[modo.controle], modo.servico || acessoNome[modo.acesso]);
}

function jogoCard({ jogo, modo, modos, encaixe }, destaque, index) {
  const rotulo = encaixe === 'todos' ? (modo.turnos ? 'Todos, por turnos' : 'Todos na partida') : encaixe === 'rodizio' ? 'Dá para revezar' : 'Confira o modo';
  const acesso = modo.acesso === 'incluido' ? `Incluído · ${modo.servico}` : acessoNome[modo.acesso];
  const consulta = modo.acesso === 'tenho' || modo.acesso === 'edicao' ? dados.deku.consultadoEm : modo.data;
  const outros = modos.filter((opcao) => opcao !== modo);
  return `<article class="card" data-id="${jogo.id}" data-rank="${index}" data-fit="${encaixe}">
    ${destaque ? cartaz(rotulo, modo.controle === 'celular' ? 'phone' : 'game') : ''}
    <div class="card-body">
      ${destaque ? '' : `<p class="eyebrow">${escapar(jogo.lancado ? rotulo : 'Lançamento a confirmar')}</p>`}
      <h3>${escapar(jogo.titulo)}</h3>
      <div class="badges">${badge(vagas(modo))}${badge(idade(jogo.idade))}${badge(acesso, semCusto(modo.acesso) ? 'ready' : 'caution')}${badge(jogo.desejado ? 'Na lista de desejos' : '')}</div>
      <p class="availability">${pontos(dados.familia.plataformas[modo.plataforma].nome, modo.aConfirmar ? '' : controleNome[modo.controle])}</p>
      ${jogo.motivo ? `<p class="reason">${escapar(jogo.motivo)}</p>` : ''}
      ${encaixe === 'rodizio' || estados.jogos.leo === 'turnos' ? `<p class="reason">${escapar(modo.rodadas || '')}</p>` : ''}
      <details>
        <summary>Como jogar</summary>
        <p>${escapar(modo.setup || 'Consulte a fonte para conferir o modo e os controles.')}</p>
        ${modo.aConfirmar ? '<p>Ficha importada. Confira o modo local e a disponibilidade na loja.</p>' : ''}
        ${modo.controle === 'individual' && dados.familia.plataformas[modo.plataforma].controles == null ? '<p>Confiram quantos controles compatíveis estão disponíveis.</p>' : ''}
        ${modo.rodadas && encaixe !== 'rodizio' && estados.jogos.leo !== 'turnos' ? `<p>${escapar(modo.rodadas)}</p>` : ''}
        ${jogo.acessibilidade ? `<p>${escapar(jogo.acessibilidade)}</p>` : ''}
        ${jogo.idade == null ? '<p>Faixa etária a confirmar.</p>' : ''}
        ${link(jogo.idadeFonte, 'Fonte da faixa etária')}
        ${outros.length ? `<p>Outros modos e plataformas</p><ul>${outros.map((outro) => `<li>${descricaoModo(outro)}</li>`).join('')}</ul>` : ''}
        ${consulta ? `<p>Dados consultados em ${dataBR(consulta)}.</p>` : ''}${link(modo.fonte, 'Conferir fonte')}
      </details>
    </div>
  </article>`;
}

function catalogoTemplate(jogos, estado) {
  const abas = jogos ? [['encaixe', 'Para este grupo'], ['acervo', 'Todo o catálogo']] :
    [['companhia', 'Para esta companhia'], ['todos', 'Todo o catálogo'], ['vistos', 'Já vistos']];
  return `<section class="section" aria-labelledby="sugestoes">
    <div class="section-head">
      <div><h2 id="sugestoes">${icon('star')} Para hoje</h2><p id="contexto"></p></div>
      <button type="button" class="secondary" data-action="variar">Outras ideias</button>
    </div>
    <div id="destaques" class="spotlights"></div>
  </section>
  <section class="section" aria-labelledby="catalogo">
    <div class="section-head">
      <div><h2 id="catalogo">Catálogo</h2><p id="contagem" role="status"></p></div>
      <label class="field"><span>Buscar por título</span><input class="search" data-setting="busca" type="search" placeholder="${jogos ? 'Ex. Mario Kart' : 'Ex. Amnésia'}" value="${escapar(estado.busca)}"></label>
    </div>
    <div class="chips catalog-tabs" aria-label="Visualização do catálogo">${abas.map(([id, titulo]) => chip('aba', id, titulo, id === estado.aba)).join('')}</div>
    <div id="resultados" class="catalog-grid"></div>
    <div class="catalog-more"><button type="button" class="secondary" data-action="mostrar">Ver mais</button></div>
    ${jogos ? `<p class="help">Deku Deals · ${dados.deku.colecao} na coleção e ${dados.deku.desejos} na lista de desejos · consulta em ${dataBR(dados.deku.consultadoEm)}.</p>` : ''}
  </section>`;
}

function atualizarResultados() {
  const estado = estados[pagina];
  const jogos = pagina === 'jogos';
  const { recomendados, lista } = jogos ? separarJogos(dados, estado) : separarFilmes(dados, estado);
  const nomes = dados.familia.pessoas.filter((pessoa) => estado.pessoas.has(pessoa.id)).map((pessoa) => pessoa.nome);
  const min = Math.min(3, recomendados.length);
  const inicio = estado.offset % (recomendados.length || 1);
  const destaques = Array.from({ length: min }, (_, index) => recomendados[(inicio + index) % recomendados.length]);
  const card = jogos ? jogoCard : filmeCard;
  const contexto = jogos ? `${estado.numero} ${estado.numero === 1 ? 'jogador' : 'jogadores'}${estado.leo === 'turnos' ? ' · com pausas ou turnos' : ''}${estado.iniciantes ? ' · com iniciantes' : ''}`
    : nomes.length ? nomes.join(' + ') : 'Qualquer companhia';
  $('#contexto').textContent = contexto;
  $('[data-action="variar"]').hidden = recomendados.length <= 3;
  $('#destaques').innerHTML = destaques.length
    ? destaques.map((item, index) => card(item, true, index)).join('')
    : `<p class="status">${jogos ? 'Nenhum jogo confirmado para esta combinação. Experimente mudar a plataforma ou permitir rodízio.' : 'Nenhuma sugestão com estes filtros. Experimente mudar o serviço, o tempo ou o clima.'}</p>`;
  $('#contagem').textContent = `${lista.length} ${lista.length === 1 ? 'resultado' : 'resultados'}`;
  $('#resultados').innerHTML = lista.length ? lista.slice(0, estado.limite).map((item, index) => card(item, false, index)).join('')
    : '<p class="status">Nenhum resultado com os filtros atuais.</p>';
  $('[data-action="mostrar"]').hidden = lista.length <= estado.limite;
}

function mudarPagina() {
  const hash = location.hash.slice(1);
  if (hash === 'conteudo') return;
  const nova = Object.hasOwn(titulos, hash) ? hash : 'filmes';
  if (nova === pagina) return;
  pagina = nova;
  const [label, titulo, texto] = titulos[pagina];
  $('#hero-label').textContent = label;
  $('#hero-title').innerHTML = titulo;
  $('#hero-copy').textContent = texto;
  document.querySelectorAll('[data-page]').forEach((el) => {
    if (el.dataset.page === pagina) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
  if (pagina === 'tabuleiro') {
    elementos.innerHTML = '<section class="section"><h2>Em breve</h2><p class="help">Enquanto isso, escolha um filme ou um videogame.</p><div class="actions"><a class="chip" href="#filmes">Filmes e séries</a><a class="chip" href="#jogos">Videogames</a></div></section>';
  } else {
    const estado = estados[pagina];
    const jogos = pagina === 'jogos';
    elementos.innerHTML = (jogos ? filtrosJogos(estado) : filtrosFilmes(estado)) + catalogoTemplate(jogos, estado);
    atualizarResultados();
  }
  window.scrollTo(0, 0);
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
      if (pagina === 'jogos' && estado.pessoas.size > estado.numero) novoTamanho(estado, estado.pessoas.size);
    } else if (action === 'aba' || action === 'leo') {
      estado[action] = action === 'leo' && estado[action] === value ? '' : value;
      document.querySelectorAll(`[data-action="${action}"]`).forEach((no) => trocarPressionado(no, no.dataset.value === estado[action]));
    } else if (action === 'numero') {
      novoTamanho(estado, Math.max(estado.pessoas.size, estado.numero + Number(value)));
    }
  }
  atualizarResultados();
});

function ajustarFiltro(event) {
  const campo = event.target;
  const estado = estados[pagina];
  const chave = campo.dataset.setting;
  if (!estado || !chave || (event.type === 'input' && chave !== 'busca') || (event.type === 'change' && chave === 'busca')) return;
  if (chave === 'numero') novoTamanho(estado, Math.max(estado.pessoas.size, Number(campo.value) || estado.numero));
  else if (campo.type === 'checkbox') estado[chave] = campo.checked;
  else estado[chave] = chave === 'tempo' ? Number(campo.value) : campo.value;
  estado.offset = 0;
  estado.limite = 12;
  atualizarResultados();
}
elementos.addEventListener('change', ajustarFiltro);
elementos.addEventListener('input', ajustarFiltro);

try {
  const resposta = await fetch('catalogo.json');
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
  dados = await resposta.json();
  mudarPagina();
  addEventListener('hashchange', mudarPagina);
} catch (erro) {
  console.error(erro);
  elementos.innerHTML = '<p class="status" role="alert">O catálogo não carregou. <a href="./">Tentar de novo</a></p>';
}
