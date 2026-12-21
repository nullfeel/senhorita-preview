// Regras do painel. Sem tela: o painel usa, os testes conferem.
// Uma peça guarda tudo o que o site precisa; o painel só muda campos e chama `montarVariacoes` quando cores ou tamanhos mudam.
import { ordenarTamanhos } from '../catalogo.js';

export const TAMANHOS = ['Único', 'PP', 'P', 'M', 'G', 'GG', 'Plus', '34', '36', '38', '40', '42', '44', '46', '48'];
export const ESTADOS = ['tem', 'ultima', 'esgotou'];
export const NOME_ESTADO = { tem: 'Tem', ultima: 'Última', esgotou: 'Esgotou' };
const DIAS_NA_LIXEIRA = 30;

// "Vestido Longo Floral!" → "vestido-longo-floral-k3p9a": o final aleatório deixa duas peças terem o mesmo nome
export function gerarSlug(nome, existentes = [], sorte = Math.random) {
  const base = String(nome).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'peca';
  for (;;) {
    const fim = Array.from({ length: 5 }, () => '0123456789abcdefghijklmnopqrstuvwxyz'[Math.floor(sorte() * 36)]).join('');
    const s = `${base}-${fim}`;
    if (!existentes.includes(s)) return s;
  }
}

// cada cor com cada tamanho; o que já existia guarda o estado e o preço próprio
export function montarVariacoes(cores, tamanhos, antigas = []) {
  const cs = cores.length ? cores : [null], ts = tamanhos.length ? ordenarTamanhos(tamanhos) : [null];
  return cs.flatMap(cor => ts.map(tam => antigas.find(v => v.cor === cor && v.tam === tam) ?? { cor, tam, estado: 'tem', preco: null, qtd: null }));
}

// ===== estoque =====
// A dona escreve quantas tem; o site só vê a etiqueta que sai do número. Sem número, vale a etiqueta que já estava.
export const estadoDaQtd = q => q == null ? null : q <= 0 ? 'esgotou' : q === 1 ? 'ultima' : 'tem';
const comQtd = (v, q) => { const qtd = q == null || Number.isNaN(q) ? null : Math.max(0, Math.floor(q)); return { ...v, qtd, estado: estadoDaQtd(qtd) ?? v.estado }; };
export const definirQtd = (peca, cor, tam, q) => ({ ...peca, variacoes: peca.variacoes.map(v => v.cor === cor && v.tam === tam ? comQtd(v, q) : v) });
export function vender(peca, cor, tam) {
  const v = peca.variacoes.find(v => v.cor === cor && v.tam === tam);
  return v?.qtd > 0 ? definirQtd(peca, cor, tam, v.qtd - 1) : null;
}
export const totalEstoque = peca => { const q = peca.variacoes.filter(v => v.qtd != null); return q.length ? q.reduce((s, v) => s + v.qtd, 0) : null; };
export const proximoEstado = e => ESTADOS[(ESTADOS.indexOf(e) + 1) % ESTADOS.length];

export function novaPeca(pecas, sorte) {
  return { slug: '', nome: '', categoria: '', preco: 0, de: null, descricao: '', veste: '', fotos: [], capa: 0, cores: [], tamanhos: [],
    variacoes: montarVariacoes([], []), ordem: Math.min(0, ...pecas.map(p => p.ordem)) - 1, ativa: true, apagada: null, _sorte: sorte };
}

// "89,90", "R$ 89,9", "89" → centavos; o que não for preço vira null
export function lerPreco(texto) {
  const t = String(texto ?? '').replace(/R\$|\s/g, '');
  if (!/^\d{1,6}([.,]\d{1,2})?$/.test(t)) return null;
  const [r, c = ''] = t.split(/[.,]/);
  return +r * 100 + +(c + '00').slice(0, 2);
}
export const mostrarPreco = c => c == null ? '' : (c / 100).toFixed(2).replace('.', ',');

// o que falta para publicar, em frases que a dona entende
export function problemas(peca, { nova = false } = {}) {
  const f = [];
  if (!peca.fotos.length) f.push('Coloque pelo menos uma foto.');
  if (!peca.nome.trim()) f.push('Escreva o nome da peça.');
  if (!(peca.preco > 0)) f.push('Escreva o preço.');
  if (!peca.categoria) f.push('Escolha o tipo da peça.');
  if (peca.de != null && peca.de <= peca.preco) f.push('O preço "de" precisa ser maior que o preço de agora.');
  if (nova && peca.variacoes.some(v => v.qtd == null)) f.push('Escreva quantas tem de cada cor e tamanho (0 se acabou).');
  return f;
}

// pronta para o site: sem campos do painel, com variações certas e a capa dentro das fotos
export function arrumar(peca, pecas, sorte) {
  const p = { ...peca, nome: peca.nome.trim().replace(/\s+/g, ' '), descricao: peca.descricao.trim(), veste: peca.tamanhos.length ? '' : peca.veste.trim() };
  if (!p.slug) p.slug = gerarSlug(p.nome, pecas.map(x => x.slug), sorte ?? peca._sorte);
  delete p._sorte;
  p.cores = p.cores.map(c => ({ nome: c.nome, foto: c.foto != null && c.foto < p.fotos.length ? c.foto : null }));
  p.capa = Math.min(p.capa, Math.max(0, p.fotos.length - 1));
  p.variacoes = montarVariacoes(p.cores.map(c => c.nome), p.tamanhos, p.variacoes);
  return p;
}

export const salvarPeca = (pecas, peca) => pecas.some(p => p.slug === peca.slug) ? pecas.map(p => p.slug === peca.slug ? peca : p) : [peca, ...pecas];

export function duplicar(peca, pecas, sorte) {
  const nome = `${peca.nome} (cópia)`;
  return { ...structuredClone(peca), nome, slug: gerarSlug(nome, pecas.map(p => p.slug), sorte), ordem: Math.min(...pecas.map(p => p.ordem)) - 1, ativa: false };
}

// atalhos da lista
export const esgotada = peca => peca.variacoes.every(v => v.estado === 'esgotou');
export const marcarEsgotou = (peca, sim) => ({ ...peca, variacoes: peca.variacoes.map(v => ({ ...v, qtd: sim ? 0 : null, estado: sim ? 'esgotou' : 'tem' })) });
export function promocao(peca, novo) {
  if (novo == null) return peca.de == null ? peca : { ...peca, preco: peca.de, de: null };
  const de = peca.de ?? peca.preco;
  return novo > 0 && novo < de ? { ...peca, preco: novo, de } : null;
}
export const apagar = (peca, hoje = new Date()) => ({ ...peca, apagada: hoje.toISOString().slice(0, 10) });
export const restaurar = peca => ({ ...peca, apagada: null });
// passados 30 dias na lixeira, a peça vai embora de vez
export const limparLixeira = (pecas, hoje = new Date()) => pecas.filter(p => !p.apagada || (hoje - new Date(p.apagada)) / 864e5 < DIAS_NA_LIXEIRA);
export const diasNaLixeira = (peca, hoje = new Date()) => Math.max(0, DIAS_NA_LIXEIRA - Math.floor((hoje - new Date(peca.apagada)) / 864e5));

// listas da vitrine: sobe, desce, tira
export function mover(lista, i, para) {
  if (para < 0 || para >= lista.length) return lista;
  const l = [...lista]; const [x] = l.splice(i, 1); l.splice(para, 0, x); return l;
}

// ===== cores do site =====
const lum = hex => {
  const [r, g, b] = hex.match(/\w\w/g).map(x => parseInt(x, 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
};
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const mistura = (a, b, p) => '#' + a.match(/\w\w/g).map((x, i) => Math.round(parseInt(x, 16) * (1 - p) + parseInt(b.match(/\w\w/g)[i], 16) * p).toString(16).padStart(2, '0')).join('').toUpperCase();
export const corValida = c => /^#[0-9a-f]{6}$/i.test(c ?? '');

// cada paleta muda só estas cores; o resto do site segue
export const PALETAS = {
  nude: { nome: 'Nude', faixa: '#F2E3D9', 'faixa-letra': '#3A241A', suave: '#F8F0EA', realce: '#E8D1C2', tinta: '#2B1A12', apagado: '#6B554A', acao: '#4A2D20', 'acao-viva': '#65402F', 'acao-letra': '#FFFFFF' },
  rose: { nome: 'Rosé', faixa: '#F4DEE0', 'faixa-letra': '#4A1F2A', suave: '#FBF1F2', realce: '#EAC9CE', tinta: '#2E161C', apagado: '#6E4F56', acao: '#7A2E43', 'acao-viva': '#933F58', 'acao-letra': '#FFFFFF' },
  areia: { nome: 'Areia e oliva', faixa: '#ECE6D6', 'faixa-letra': '#2F3322', suave: '#F6F3EA', realce: '#DDD4BD', tinta: '#22261A', apagado: '#5B5E4D', acao: '#4B5A2E', 'acao-viva': '#5E6F3B', 'acao-letra': '#FFFFFF' },
  perola: { nome: 'Pérola e preto', faixa: '#EFEDEA', 'faixa-letra': '#1E1C1B', suave: '#F7F6F4', realce: '#DCD8D2', tinta: '#1E1C1B', apagado: '#5E5A56', acao: '#1E1C1B', 'acao-viva': '#3B3734', 'acao-letra': '#FFFFFF' },
};

// cor das faixas e do botão escolhidas por ela: o resto sai delas, com letra legível
export function paletaPropria(faixa, botao) {
  if (!corValida(faixa) || !corValida(botao)) return { erro: 'Escolha as duas cores.' };
  faixa = faixa.toUpperCase(); botao = botao.toUpperCase();
  const tinta = PALETAS.nude.tinta;
  if (contraste(tinta, faixa) < 7) return { erro: 'Essa cor de fundo é escura demais: a letra não ia aparecer. Escolha uma mais clara.' };
  if (contraste(botao, '#FFFFFF') < 3) return { erro: 'Essa cor de botão é clara demais: ele ia sumir no fundo branco. Escolha uma mais forte.' };
  // a letra que aparece mais; se nenhuma chega a 4,5, o botão escurece aos poucos até a branca aparecer
  let letra = contraste('#FFFFFF', botao) >= contraste(tinta, botao) ? '#FFFFFF' : tinta;
  for (let p = .05; contraste(letra, botao) < 4.5 && p < 1; p += .05) { letra = '#FFFFFF'; botao = mistura(botao, '#000000', .05); }
  // ao passar o mouse, o botão se afasta da cor da letra, sem perder a leitura
  const viva = mistura(botao, letra === '#FFFFFF' ? '#000000' : '#FFFFFF', .15);
  return { nome: 'Minhas cores', faixa, 'faixa-letra': tinta, suave: mistura(faixa, '#FFFFFF', .55), realce: mistura(faixa, tinta, .08),
    tinta, apagado: PALETAS.nude.apagado, acao: botao, 'acao-viva': contraste(letra, viva) >= 4.5 ? viva : botao, 'acao-letra': letra };
}
export const coresDoSite = ajustes => ajustes?.cores?.faixa ? ajustes.cores : PALETAS.nude;
