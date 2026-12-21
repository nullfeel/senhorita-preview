// Regras da sacola e do pedido. Sem tela.
import { achar, temPeca, variacao, precoDe, real } from './catalogo.js';

const CHAVE = 'senhorita.sacola.v1';
const uma = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const mesma = (a, b) => a.slug === b.slug && a.cor === b.cor && a.tam === b.tam;
const itemBom = i => i && typeof i.slug === 'string' && Number.isInteger(i.qtd) && i.qtd > 0 && Number.isInteger(i.preco)
  && [i.cor, i.tam].every(x => x === null || typeof x === 'string');

export function ler(armazem) {
  try {
    const l = JSON.parse(armazem.getItem(CHAVE));
    return Array.isArray(l) ? l.filter(itemBom) : [];
  } catch { return []; }
}
export function guardar(armazem, itens) {
  try { armazem.setItem(CHAVE, JSON.stringify(itens)); } catch { /* aba anônima: a sacola vale só nesta visita */ }
}

export const limite = (peca, cor, tam) => ({ tem: 9, ultima: 1 })[variacao(peca, cor, tam)?.estado] ?? 0;

export function por(itens, item, peca) {
  const max = limite(peca, item.cor, item.tam);
  if (!max) return itens;
  const ja = itens.some(i => mesma(i, item));
  return ja ? itens.map(i => mesma(i, item) ? { ...i, preco: item.preco, qtd: Math.min(max, i.qtd + item.qtd) } : i)
    : [...itens, { ...item, qtd: Math.min(max, item.qtd) }];
}
export const tirar = (itens, i) => itens.filter((_, n) => n !== i);
export const mudarQtd = (itens, i, qtd, peca) => qtd < 1 ? tirar(itens, i)
  : itens.map((x, n) => n === i ? { ...x, qtd: Math.min(qtd, limite(peca, x.cor, x.tam) || 1) } : x);
export const total = itens => itens.reduce((s, i) => s + i.preco * i.qtd, 0);

export const detalhe = (item, peca) => [
  item.cor, item.tam ? (item.tam === 'Único' ? 'tamanho único' : `tamanho ${item.tam}`) : peca?.veste && !peca.tamanhos.length ? 'tamanho único' : '',
].filter(Boolean).join(', ');

// compara a sacola com o catálogo de agora
export function conferir(itens, pecas) {
  const avisos = [], ficam = [];
  for (const i of itens) {
    const p = achar(pecas, i.slug), v = p && variacao(p, i.cor, i.tam);
    if (!v) { avisos.push({ tipo: 'saiu', texto: `${p?.nome ?? 'Uma peça da sacola'} saiu da loja e foi tirada da sacola.` }); continue; }
    const nome = [p.nome, detalhe(i, p)].filter(Boolean).join(', '), max = limite(p, i.cor, i.tam), preco = precoDe(p, i.cor, i.tam);
    if (!max) { avisos.push({ tipo: 'esgotou', texto: `${nome} esgotou e foi tirada da sacola.${temPeca(p) ? ' Ainda tem em outra opção.' : ''}` }); continue; }
    if (preco !== i.preco) avisos.push({ tipo: 'preco', texto: `${nome} mudou de preço: agora custa ${real(preco)}.` });
    if (i.qtd > max) avisos.push({ tipo: 'quantidade', texto: `De ${nome} só tem ${max}.` });
    ficam.push({ ...i, preco, qtd: Math.min(i.qtd, max) });
  }
  return { itens: ficam, avisos };
}

export function cepValido(texto) {
  const n = String(texto).replace(/\D/g, '');
  return n.length === 8 && !/^0+$/.test(n) ? `${n.slice(0, 5)}-${n.slice(5)}` : null;
}

export function mensagem({ itens, pecas, loja, entrega, cep, frete = null, lugar = '', nome, origem }) {
  const linhas = itens.map(i => {
    const p = achar(pecas, i.slug);
    return `${i.qtd}x ${[p.nome, detalhe(i, p)].filter(Boolean).join(', ')}: ${real(i.preco * i.qtd)}\n${origem}/produtos/${p.slug}/`;
  });
  const casa = entrega === 'receber', temFrete = casa && frete !== null;
  const fim = [`Total das peças: ${real(total(itens))}`, temFrete && `Frete do motoboy: ${real(frete)}\nTotal com o frete: ${real(total(itens) + frete)}`, uma(nome) && `Nome: ${uma(nome)}`,
    casa ? `Receber em casa, CEP ${cep}${lugar && `, ${lugar}`}${temFrete ? '' : ' (frete a combinar)'}` : `Vou retirar na ${loja.nome}`];
  return ['Olá, Senhorita! Quero fazer este pedido:', ...linhas, fim.filter(Boolean).join('\n')].join('\n\n');
}
