// Regras das peças. Sem tela: usado pelas páginas, pelo servidor e pelos testes.
// Preços sempre em centavos. "null" em cor ou tamanho quer dizer "não escolhido" ou "a peça não tem".

export const CATEGORIAS = ['Vestidos', 'Conjuntos', 'Blusas', 'Calças', 'Saias e shorts', 'Macacões', 'Acessórios'];
const ORDEM_TAMANHOS = ['Único', 'PP', 'P', 'M', 'G', 'GG', 'Plus'];

const unicos = lista => [...new Set(lista)];
const simples = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const disponiveis = peca => peca.variacoes.filter(v => v.estado !== 'esgotou');

export const ordenarTamanhos = lista => [...lista].sort((a, b) => {
  const i = ORDEM_TAMANHOS.indexOf(a), j = ORDEM_TAMANHOS.indexOf(b);
  return i < 0 && j < 0 ? a - b : (i < 0) - (j < 0) || i - j;
});

export const real = centavos =>
  (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/\u00a0/g, ' ');

// o que o painel escondeu ou mandou para a lixeira não aparece no site
export const paraOSite = catalogo => ({ ...catalogo, pecas: catalogo.pecas.filter(p => p.ativa !== false && !p.apagada) });
export const achar = (pecas, slug) => pecas.find(p => p.slug === slug);
export const temPeca = peca => disponiveis(peca).length > 0;
export const coresVivas = peca => unicos(disponiveis(peca).map(v => v.cor).filter(Boolean));
export const variacao = (peca, cor, tam) => peca.variacoes.find(v => v.cor === cor && v.tam === tam);
export const podeEscolher = (peca, cor, tam) =>
  disponiveis(peca).some(v => (cor == null || v.cor === cor) && (tam == null || v.tam === tam));
export const precoDe = (peca, cor, tam) => variacao(peca, cor, tam)?.preco ?? peca.preco;
export const fotoDaCor = (peca, cor) => peca.cores.find(c => c.nome === cor)?.foto ?? null;

export const ehUltima = peca => {
  const d = disponiveis(peca);
  return d.length === 1 && d[0].estado === 'ultima';
};

export function resumoTamanhos(peca) {
  const t = ordenarTamanhos(unicos(disponiveis(peca).map(v => v.tam).filter(Boolean)));
  if (t.length > 1) return `${t[0]} ao ${t.at(-1)}`;
  if (t.length) return `Tamanho ${t[0]}`;
  return peca.veste ? `Veste do ${peca.veste}` : '';
}

// peça de tamanho único entra no filtro por número quando a loja diz que ela veste aquele número
function serveNoTamanho(peca, v, tamanho) {
  if (v.tam === tamanho) return true;
  if (tamanho === 'Único') return !peca.tamanhos.length && !!peca.veste;
  if (peca.tamanhos.length || !peca.veste || !/^\d+$/.test(tamanho)) return false;
  const [de, ate] = peca.veste.match(/\d+/g).map(Number);
  return +tamanho >= de && +tamanho <= ate;
}

// "saia preta", "blusas brancas": a cor no catálogo é masculina e no singular
const CORES_NO_FEMININO = { preta: 'preto', branca: 'branco', vermelha: 'vermelho', amarela: 'amarelo', marrons: 'marrom', azuis: 'azul' };
const raizDe = w => { const s = w.length > 3 ? w.replace(/s$/, '') : w; return CORES_NO_FEMININO[w] ?? CORES_NO_FEMININO[s] ?? s; };

export function filtrar(pecas, { texto = '', categoria = '', tamanho = '', cor = '', promocao = false } = {}) {
  const palavras = simples(texto).split(/\s+/).filter(Boolean).map(raizDe);
  return pecas.filter(p => {
    if (categoria && p.categoria !== categoria) return false;
    if (promocao && !p.de) return false;
    if ((tamanho || cor) && !disponiveis(p).some(v => (!cor || v.cor === cor) && (!tamanho || serveNoTamanho(p, v, tamanho)))) return false;
    const onde = simples([p.nome, p.categoria, ...coresVivas(p)].join(' ')).split(/\s+/).map(raizDe).join(' ');
    return palavras.every(w => onde.includes(w));
  }).sort((a, b) => temPeca(b) - temPeca(a) || a.ordem - b.ordem);
}

export const opcoesDeFiltro = pecas => ({
  categorias: CATEGORIAS.filter(c => pecas.some(p => p.categoria === c)),
  tamanhos: ordenarTamanhos(unicos(pecas.flatMap(p => disponiveis(p).map(v => v.tam).filter(Boolean)))),
  cores: unicos(pecas.flatMap(coresVivas)).sort((a, b) => a.localeCompare(b, 'pt-BR')),
});
