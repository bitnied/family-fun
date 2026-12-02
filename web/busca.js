export const normalizar = (valor = '') => String(valor ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

const palavrasVazias = new Set(['a', 'as', 'o', 'os', 'e', 'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas', 'com', 'para', 'pra', 'um', 'uma', 'the', 'of', 'and']);
const chaves = (valor) => normalizar(valor).match(/[a-z0-9]+/g) ?? [];

function distancia(a, b, limite) {
  if (Math.abs(a.length - b.length) > limite) return limite + 1;
  let antes = null;
  let anterior = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const atual = [i];
    for (let j = 1; j <= b.length; j++) {
      let valor = Math.min(anterior[j] + 1, atual[j - 1] + 1, anterior[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (antes && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) valor = Math.min(valor, antes[j - 2] + 1);
      atual[j] = valor;
    }
    antes = anterior;
    anterior = atual;
  }
  return anterior[b.length];
}

// Tolera um erro de digitação em palavras de 4 letras ou mais e dois a partir de 8 letras.
function aproximada(a, b) {
  if (a.length < 4 || b.length < 3) return false;
  const limite = a.length >= 8 ? 2 : 1;
  return distancia(a, b, limite) <= limite;
}

export function pontuarBusca(texto, titulos, contexto = []) {
  const consulta = chaves(texto).filter((palavra) => !palavrasVazias.has(palavra));
  if (!consulta.length) return 1;
  const chave = consulta.join(' ');
  const nomes = titulos.filter(Boolean).map((titulo) => chaves(titulo).join(' '));
  if (nomes.includes(chave)) return 100;
  if (nomes.some((nome) => nome === chave || nome.startsWith(chave + ' '))) return 85;
  if (nomes.some((nome) => (' ' + nome + ' ').includes(' ' + chave + ' '))) return 75;
  const palavrasTitulo = nomes.flatMap((nome) => nome.split(' '));
  const palavrasContexto = contexto.filter(Boolean).flatMap(chaves);
  const pontuar = (palavra, palavras, exato, comeco, erro) => {
    if (palavras.includes(palavra)) return exato;
    if (palavra.length >= 2 && palavras.some((p) => p.startsWith(palavra))) return comeco;
    if (palavras.some((p) => aproximada(palavra, p))) return erro;
    return 0;
  };
  const valores = consulta.map((palavra) => pontuar(palavra, palavrasTitulo, 18, 12, 7)
    || pontuar(palavra, palavrasContexto, 9, 6, 3));
  return valores.every(Boolean) ? valores.reduce((total, valor) => total + valor, 0) / valores.length : 0;
}

const plataformas = [
  [/\b(?:netflix games|netflix jogos)\b/g, ['netflix']],
  [/\bapple arcade\b/g, ['arcade']],
  [/\b(?:playstation|ps)\s*5\b/g, ['ps5', 'ps4']],
  [/\b(?:playstation|ps)\s*4\b/g, ['ps4']],
  [/\b(?:nintendo )?switch\s*2\b/g, ['switch2']],
  [/\b(?:nintendo )?switch\s*1\b/g, ['switch1']],
  [/\b(?:nintendo )?switch\b/g, ['switch1', 'switch2']],
];
const servicos = [
  [/\bnetflix\b/g, 'Netflix'], [/\b(?:hbo(?: max)?|(?:na|no|da|do) max)\b/g, 'HBO Max'],
  [/\b(?:(?:amazon )?prime video|(?:do|no|da|na) prime)\b/g, 'Prime Video'], [/\bapple tv(?:\+| plus)?/g, 'Apple TV'],
  [/\bdisney(?:\+| plus)/g, 'Disney+'], [/\bgloboplay\b/g, 'Globoplay'],
];

export function interpretarBusca(entrada) {
  let texto = normalizar(entrada.trim());
  const filtros = { pessoas: new Set() };
  function extrair(padrao) {
    const achados = [...texto.matchAll(padrao)];
    texto = texto.replace(padrao, ' ');
    return achados;
  }
  if (extrair(/^(?:(?:buscar|procuro|quero)\s+)?(?:filmes?|series?)\b\s+/g).length) {
    filtros.secao = 'filmes';
    filtros.tipo = /^(?:(?:buscar|procuro|quero)\s+)?series?\b/.test(normalizar(entrada.trim())) ? 'serie' : 'filme';
  } else if (extrair(/^(?:(?:buscar|procuro|quero)\s+)?(?:jogos?|videogames?)\b\s+/g).length) {
    filtros.secao = 'jogos';
  } else if (extrair(/^(?:(?:buscar|procuro|quero)\s+)?(?:livros?|audiolivros?)\b\s+/g).length) {
    filtros.secao = 'leitura';
  }
  for (const [padrao, ids] of plataformas) {
    if (extrair(padrao).length) filtros.plataformas = [...(filtros.plataformas || []), ...ids];
  }
  const formatos = extrair(/\b(audible|kindle)\b/g);
  if (formatos.length === 1) filtros.formato = formatos[0][1];
  if (formatos.length) filtros.secao ||= 'leitura';
  for (const [padrao, nome] of servicos) {
    if (extrair(padrao).length) filtros.servico = nome;
  }
  const [duracao] = extrair(/\b(?:ate|menos de|no maximo)\s+(\d+)\s*(?:(?:h(?:oras?)?)\s*(\d{1,2})?\s*(?:min(?:utos?)?)?|m(?:in(?:utos?)?)?)\b/g);
  if (duracao) {
    const horas = /\d\s*h/.test(duracao[0]);
    filtros.tempo = Number(duracao[1]) * (horas ? 60 : 1) + Number(duracao[2] || 0);
    if (duracao[0].startsWith('menos de')) filtros.tempo = Math.max(1, filtros.tempo - 1);
  }
  const [jogadores] = extrair(/\b(?:(?:para|pra|com)\s+)?(\d{1,3}|dois|duas)\s+(?:jogadores?|pessoas?)\b/g);
  if (jogadores) filtros.numero = Math.max(1, Math.min(100, /dois|duas/.test(jogadores[1]) ? 2 : Number(jogadores[1])));
  if (!filtros.numero && (filtros.secao === 'jogos' || filtros.plataformas)) {
    const [grupo] = extrair(/\b(?:para|pra|com)\s+(\d{1,3})\b/g);
    if (grupo) filtros.numero = Math.max(1, Math.min(100, Number(grupo[1])));
  }
  for (const [, id] of extrair(/\b(luna|tiago|elisa)\b/g)) filtros.pessoas.add(id);
  filtros.gratis = extrair(/\b(?:sem custo(?: extra)?|sem pagar(?: a mais)?|gratuit[oa]s?|inclu[ií]d[oa]s?|gratis)\b/g).length > 0;
  filtros.celular = extrair(/\b(?:com|pelo) (?:o )?celular(?: como controle)?\b/g).length > 0;
  filtros.soCoop = extrair(/\b(?:cooperativ[oa]s?|co[\s-]?op)\b/g).length > 0;
  filtros.gameshare = extrair(/\bgame\s*share(?:\s+local)?\b/g).length > 0;
  if (filtros.gameshare) filtros.multiplayer = 'local';
  if (filtros.secao === 'jogos' || filtros.plataformas || filtros.soCoop || filtros.gameshare) {
    const [modo] = extrair(/\b(?:multiplayer\s+)?(local|online)\b/g);
    if (modo) filtros.multiplayer = modo[1];
  }
  filtros.texto = chaves(texto).filter((palavra) => !palavrasVazias.has(palavra)).join(' ');
  const temPedido = entrada.trim().length >= 2 && (filtros.texto || filtros.secao || filtros.plataformas
    || filtros.servico || filtros.numero || filtros.tempo || filtros.pessoas.size || filtros.gratis || filtros.soCoop || filtros.celular || filtros.gameshare);
  return temPedido ? filtros : null;
}
