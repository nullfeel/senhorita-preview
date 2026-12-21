// HTML da página de uma peça. Sem tela: o servidor monta a página pronta e o navegador reaproveita os mesmos pedaços.
import { achar, temPeca, coresVivas, variacao, podeEscolher, precoDe, fotoDaCor, real } from './catalogo.js';
import { linkZap } from './zap.js';

export const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const caminho = peca => `/senhorita-preview/produtos/${peca.slug}/`;
// foto postada no modo de teste mora no aparelho; as outras, na pasta do site
export const fotoUrl = f => globalThis.senhoritaFotos?.[f.arq] ?? `/senhorita-preview/img/pecas/${encodeURIComponent(f.arq)}`;
const fora = 'target="_blank" rel="noopener"';

const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export const paragrafos = texto => texto.split('\n').map(l => l.trim()).filter(Boolean).map(l => `<p>${esc(l)}</p>`).join('');

export function resolverSlug(texto, pecas) {
  let s;
  try { s = decodeURIComponent(texto); } catch { return { tipo: 'nada' }; }
  if (achar(pecas, s)) return { tipo: 'ok', slug: s };
  s = semAcento(s);
  return achar(pecas, s) ? { tipo: 'redireciona', slug: s } : { tipo: 'nada' };
}

// Começa no que a pessoa filtrou, se a peça tiver. Senão, na cor da foto de capa, ou na primeira que tem foto.
export function escolhaInicial(peca, { cor: quer, tamanho } = {}) {
  const tem = tamanho && podeEscolher(peca, quer && coresVivas(peca).includes(quer) ? quer : null, tamanho) ? tamanho : null;
  const vivas = coresVivas(peca).filter(c => !tem || podeEscolher(peca, c, tem)), foto = c => fotoDaCor(peca, c);
  const cor = vivas.find(c => c === quer) ?? vivas.find(c => foto(c) === peca.capa) ?? vivas.find(c => foto(c) != null) ?? vivas[0] ?? null;
  return { cor, tam: tem ?? tamanhoUnico(peca, cor) };
}
// só vem marcado quando a peça inteira tem um tamanho
export const tamanhoUnico = (peca, cor) => peca.tamanhos.length === 1 && podeEscolher(peca, cor, peca.tamanhos[0]) ? peca.tamanhos[0] : null;

export const precoHtml = (peca, { cor, tam }) => {
  const p = precoDe(peca, cor, tam);
  return `${real(p)}${peca.de && p === peca.preco ? ` <s><span class="so">antes </span>${real(peca.de)}</s>` : ''}`;
};

export function opcoesHtml(peca, tons, { cor, tam }, falta = false) {
  const ok = temPeca(peca), v = variacao(peca, cor, tam);
  const cores = peca.cores.map(({ nome }) =>
    `<button type="button" data-c="${esc(nome)}" aria-pressed="${nome === cor}"${podeEscolher(peca, nome, null) ? '' : ' disabled'}><i style="--c:${esc(tons[nome] ?? '#ccc')}"></i><span>${esc(nome)}</span></button>`).join('');
  const { medidas } = lerDescricao(peca);
  const tams = peca.tamanhos.map(t =>
    `<button type="button" data-t="${esc(t)}" aria-pressed="${t === tam}"${podeEscolher(peca, cor, t) ? '' : ' disabled'}><b>${esc(t)}</b>${medidas[t] ? `<small>${esc(medidas[t])}</small>` : ''}</button>`).join('');
  return (cores ? `<div class="op"><h2>Cor: <span>${esc(cor ?? 'escolha uma')}</span></h2><div class="ops cores">${cores}</div>${
    ok && cor && fotoDaCor(peca, cor) == null ? `<p class="nota">Ainda não tem foto em ${esc(cor.toLowerCase())}. Peça no WhatsApp que a loja manda.</p>` : ''}</div>` : '')
    + (tams ? `<div class="op${falta ? ' falta' : ''}"><h2${falta ? ' role="alert"' : ''}>${falta ? 'Escolha o tamanho' : `Tamanho${tam ? `: <span>${esc(tam)}</span>` : ''}`}</h2><div class="ops">${tams}</div></div>` : '')
    + (v?.estado === 'ultima' ? '<p class="nota">É a última nesta opção.</p>' : '');
}

export const acaoHtml = (peca, lojas, naSacola = false) => !temPeca(peca)
  ? `<p class="fim">Esgotada</p><a class="bt" ${fora} href="${esc(linkZap(lojas[0].whatsapp, `Oi! Me avisa quando chegar a peça ${peca.nome}?`))}">Me avisa no WhatsApp</a>`
  : naSacola ? '<a class="bt" href="#sacola">Ver a sacola</a><a class="bt claro" href="/senhorita-preview/produtos/">Continuar olhando</a>'
    : '<button type="button" class="bt poe">Pôr na sacola</button>';

// O texto do site antigo vem corrido. Aqui ele vira lista, e sai o que a página já mostra: nome, tamanhos e numeração.
export function lerDescricao(peca) {
  const itens = [], textos = [], medidas = {}, tem = peca.tamanhos.length > 0;
  let linhas = peca.descricao.split('\n').map(l => l.trim()).filter(Boolean);
  if (linhas[0] && semAcento(linhas[0]) === semAcento(peca.nome)) linhas = linhas.slice(1);
  for (let l of linhas) {
    const m = l.match(/(?:^|\btam\s+)(PP|P|M|G|GG)\s*(?:\(\s*(?:veste\s*)?|veste:?\s*)(\d{2}(?:\/\d{2})?)\s*\)?/i);
    if (m && peca.tamanhos.concat('P', 'M', 'G').includes(m[1].toUpperCase())) { medidas[m[1].toUpperCase()] = m[2]; if (m[0] === l) continue; }
    if (tem) l = l.replace(/\s*Tamanhos disponíveis:.*$/i, '');
    if (!l || (tem && /^(medidas:?|tam\s+[PMG](\/\s*[PMG])*\s+e\s+GG?)$/i.test(l))) continue;
    const u = peca.veste && !tem && l.match(/^(?:dispon[ií]vel no )?(?:tam\s*(?:u|único)\b)?[\s|/(]*(?:(?:veste|serve) do (\d+ ao \d+)\)?)?$/i);
    if (u && (!u[1] || u[1] === peca.veste)) continue;
    const partes = l.split(/\s+-\s+/);
    if (partes.length > 2) itens.push(...(/:$/.test(partes[0]) ? partes.slice(1) : partes));
    else (l.length > 90 ? textos : itens).push(l);
  }
  return { itens, textos, medidas };
}
function detalhes(peca) {
  const { itens, textos } = lerDescricao(peca);
  return itens.length + textos.length ? `<div class="det"><h2>Sobre a peça</h2>${itens.length ? `<ul>${itens.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${textos.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : '';
}
const receber = (peca, lojas) => temPeca(peca) ? `<div class="det rec"><h2>Como receber</h2><dl><div><dt>Retirar na loja</dt>${lojas.map(l => `<dd>${esc(l.nome)}, ${esc(l.endereco)}</dd>`).join('')}</div><div><dt>Receber em casa</dt><dd>Coloque o CEP na sacola para ver o frete do motoboy. Fora da região, a loja combina com você no WhatsApp.</dd></div></dl></div>` : '';

export function corpoDaPeca(peca, tons, lojas) {
  const e = escolhaInicial(peca), ini = (e.cor && fotoDaCor(peca, e.cor)) ?? peca.capa;
  const ordem = [...new Set([ini, ...peca.fotos.keys()])];
  return `<article class="pc" data-slug="${esc(peca.slug)}"><div class="fotos"><a class="voltar" href="/senhorita-preview/produtos/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Voltar</a><div class="gal" tabindex="0" role="group" aria-label="Fotos de ${esc(peca.nome)}">${ordem.map((i, n) =>
    `<span class="esp"><img src="${fotoUrl(peca.fotos[i])}" data-i="${i}" alt="${esc(peca.nome)}, foto ${n + 1} de ${ordem.length}" width="900" height="1200" style="object-position:${esc(peca.fotos[i].foco)}"${n ? ' loading="lazy"' : ' fetchpriority="high"'}></span>`).join('')}</div></div>
<div class="info"><div class="tit"><h1>${esc(peca.nome)}</h1><p class="vl" aria-live="polite">${precoHtml(peca, e)}</p></div>${
    peca.veste && !peca.tamanhos.length ? `<p class="un">Tamanho único, veste do ${esc(peca.veste)}</p>` : ''}
<div class="mud">${opcoesHtml(peca, tons, e)}</div><div class="acao">${acaoHtml(peca, lojas)}</div>
<a class="perg" ${fora} href="${esc(linkZap(lojas[0].whatsapp, `Oi! Tenho uma dúvida sobre a peça ${peca.nome}.`))}">Tirar dúvida no WhatsApp</a>
${detalhes(peca)}${receber(peca, lojas)}</div></article>`;
}

export function etiquetas(peca, origem) {
  const url = origem + caminho(peca), foto = origem + fotoUrl(peca.fotos[peca.capa]);
  const titulo = `${peca.nome}, ${real(peca.preco)}`;
  const resumo = [temPeca(peca) ? real(peca.preco) : 'Esgotada', peca.cores.length ? coresVivas(peca).join(', ') : '', peca.veste ? `Veste do ${peca.veste}` : ''].filter(Boolean).join('. ') + '.';
  const dados = {
    '@context': 'https://schema.org', '@type': 'Product', name: peca.nome, description: peca.descricao, image: peca.fotos.map(f => origem + fotoUrl(f)),
    offers: { '@type': 'Offer', url, price: (peca.preco / 100).toFixed(2), priceCurrency: 'BRL', availability: `https://schema.org/${temPeca(peca) ? 'InStock' : 'OutOfStock'}` },
  };
  const og = (p, c) => `<meta property="og:${p}" content="${esc(c)}">`;
  return `<title>${esc(peca.nome)} | Senhorita</title><meta name="description" content="${esc(resumo)}"><link rel="canonical" href="${esc(url)}">${
    og('type', 'product')}${og('site_name', 'Senhorita Moda e Acessórios')}${og('title', titulo)}${og('description', resumo)}${og('image', foto)}${og('url', url)}<script type="application/ld+json">${
    JSON.stringify(dados).replace(/</g, '\\u003c')}</script>`;
}

export const montarPagina = (modelo, peca, tons, origem, lojas) => modelo
  .replace('<!--etiquetas-->', () => etiquetas(peca, origem))
  .replace('<!--peca-->', () => corpoDaPeca(peca, tons, lojas));
