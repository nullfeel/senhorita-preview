// Lista de peças com atalhos de um toque, e o editor de uma peça (nova ou já no site).
import { $, $$, loja, salvar, antesDeMexer, aviso, guardarFotos, esc, fotoUrl, real, ajuda, escolha, ICONE } from './comum.js';
import { CATEGORIAS, ordenarTamanhos } from '../catalogo.js';
import * as r from './regras.js';

const vivas = () => loja.catalogo.pecas.filter(p => !p.apagada);
const acha = slug => loja.catalogo.pecas.find(p => p.slug === slug);
const troca = p => { loja.catalogo.pecas = r.salvarPeca(loja.catalogo.pecas, p); };
const capa = p => p.fotos[p.capa] ?? p.fotos[0];
const miniatura = p => capa(p) ? `<img src="${fotoUrl(capa(p))}" alt="" loading="lazy" style="object-position:${esc(capa(p).foco)}">` : '<span class="sem-foto">Sem foto</span>';
const simples = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// ===== lista =====
const FILTROS = { todas: ['Todas', () => true], site: ['No site', p => p.ativa !== false && !r.esgotada(p)], esgotadas: ['Esgotadas', r.esgotada], promocao: ['Em promoção', p => p.de], escondidas: ['Escondidas', p => p.ativa === false] };
let busca = '';
export function telaPecas(tela, _, q) {
  const ver = FILTROS[q.get('ver')] ? q.get('ver') : 'todas', lixo = loja.catalogo.pecas.length - vivas().length;
  tela.innerHTML = `<section class="lista-p"><div class="cab-p"><h1>Peças</h1><a class="bt" href="#peca/nova">${ICONE.mais}Nova peça</a></div>
${ajuda('Toque na peça para mudar foto, preço, cores ou tamanhos. Os botões embaixo de cada uma mudam na hora.')}
<label class="busca-p"><span class="so">Procurar peça</span><input type="search" placeholder="Procurar pelo nome" value="${esc(busca)}"></label>
<div class="filtros" role="group" aria-label="Mostrar">${Object.entries(FILTROS).map(([k, [t, f]]) => `<a href="#pecas?ver=${k}" class="ch"${k === ver ? ' aria-current="true"' : ''}>${t} <small>${vivas().filter(f).length}</small></a>`).join('')}</div>
<ul class="pl-lista"></ul>${lixo ? `<a class="link lixo" href="#lixeira">Lixeira (${lixo})</a>` : ''}</section>`;
  const ul = $('.pl-lista', tela), inp = $('input', tela);
  const lista = () => {
    const ps = vivas().filter(FILTROS[ver][1]).filter(p => simples(p.nome).includes(simples(busca.trim()))).sort((a, b) => a.ordem - b.ordem);
    ul.innerHTML = ps.length ? ps.map(linha).join('') : `<li class="vazio">${busca ? 'Nenhuma peça com esse nome.' : 'Nenhuma peça aqui.'}</li>`;
  };
  inp.addEventListener('input', () => { busca = inp.value; lista(); });
  ul.addEventListener('click', e => atalho(e, lista));
  ul.addEventListener('submit', e => promoNova(e, lista));
  lista();
}
const linha = p => {
  const esg = r.esgotada(p), esc_ = p.ativa === false;
  const tags = [esg && '<em class="tag t-esg">Esgotada</em>', esc_ && '<em class="tag t-esc">Escondida</em>', p.de && '<em class="tag t-pro">Promoção</em>'].filter(Boolean).join('');
  return `<li class="pl" data-s="${esc(p.slug)}"><a class="pl-a" href="#peca/${encodeURIComponent(p.slug)}">${miniatura(p)}<span><b>${esc(p.nome || 'Sem nome')}</b><small>${real(p.preco)}${p.de ? ` <s>${real(p.de)}</s>` : ''} · ${esc(p.categoria || 'sem tipo')}</small><small>${r.totalEstoque(p) == null ? 'Estoque sem número' : `${r.totalEstoque(p)} no estoque`}</small>${tags}</span></a>
<div class="pl-ac"><button type="button" class="ch" data-f="vendeu">Vendeu</button><button type="button" class="ch" data-f="esgotou" aria-pressed="${esg}">${esg ? 'Voltou' : 'Esgotou'}</button><button type="button" class="ch" data-f="promo" aria-pressed="${!!p.de}">Promoção</button><button type="button" class="ch" data-f="mostra" aria-pressed="${esc_}">${esc_ ? 'Mostrar' : 'Esconder'}</button></div></li>`;
};
async function atalho(e, lista) {
  const b = e.target.closest('[data-f]'); if (!b) return;
  const li = b.closest('.pl'), p = acha(li.dataset.s);
  if (b.dataset.f === 'promo') {
    $('.pl-ac', li).innerHTML = `<form class="promo"><label>Preço novo<input inputmode="decimal" placeholder="Ex.: 79,90" required></label><button class="bt">Salvar</button>${p.de ? '<button type="button" class="link" data-f="sem-promo">Tirar promoção</button>' : ''}<button type="button" class="link" data-f="fecha">Cancelar</button><p class="erro" role="alert"></p></form>`;
    return $('input', li).focus();
  }
  if (b.dataset.f === 'fecha') return lista();
  if (b.dataset.f === 'vendeu' || b.dataset.f === 'vende') return venda(b, li, p, lista);
  antesDeMexer();
  const novo = { esgotou: () => r.marcarEsgotou(p, !r.esgotada(p)), mostra: () => ({ ...p, ativa: p.ativa === false }), 'sem-promo': () => r.promocao(p, null) }[b.dataset.f]();
  troca(novo); lista(); $(`[data-s="${CSS.escape(p.slug)}"] [data-f="${b.dataset.f === 'sem-promo' ? 'promo' : b.dataset.f}"]`)?.focus();
  await salvar({ esgotou: r.esgotada(novo) ? `${esc(p.nome)} está como esgotada.` : `${esc(p.nome)} voltou para o site.`, mostra: novo.ativa === false ? `${esc(p.nome)} saiu do site. Continua aqui no painel.` : `${esc(p.nome)} voltou para o site.`, 'sem-promo': 'Promoção tirada.' }[b.dataset.f]);
}
async function promoNova(e, lista) {
  e.preventDefault();
  const li = e.target.closest('.pl'), p = acha(li.dataset.s), v = r.lerPreco($('input', li).value), novo = v && r.promocao(p, v);
  if (!novo) { $('.erro', li).textContent = v ? `O preço novo precisa ser menor que ${real(p.de ?? p.preco)}.` : 'Escreva só o valor, por exemplo 79,90.'; return; }
  antesDeMexer(); troca(novo); lista();
  await salvar(`Promoção salva: de ${real(novo.de)} por ${real(novo.preco)}.`);
}

// vendeu pelo WhatsApp: escolhe cor e tamanho, o estoque desce um
async function venda(b, li, p, lista) {
  const ac = $('.pl-ac', li), tem = p.variacoes.filter(v => v.qtd > 0), nome = v => [v.cor, v.tam && `tamanho ${v.tam}`].filter(Boolean).join(', ');
  if (b.dataset.f === 'vendeu') {
    if (r.totalEstoque(p) == null) { ac.innerHTML = `<p class="nota">Esta peça ainda não tem quantidade. <a href="#peca/${encodeURIComponent(p.slug)}">Escrever o estoque</a></p><button type="button" class="link" data-f="fecha">Fechar</button>`; return $('a', ac).focus(); }
    if (!tem.length) { ac.innerHTML = '<p class="nota">O estoque desta peça está zerado.</p><button type="button" class="link" data-f="fecha">Fechar</button>'; return $('.link', ac).focus(); }
    if (tem.length > 1) { ac.innerHTML = `<p class="nota">Qual vendeu?</p><div class="ops-p">${tem.map(v => `<button type="button" class="ch" data-f="vende" data-v="${esc(JSON.stringify([v.cor, v.tam]))}">${esc(nome(v) || 'Peça')} <small>${v.qtd}</small></button>`).join('')}</div><button type="button" class="link" data-f="fecha">Cancelar</button>`; return $('.ch', ac).focus(); }
  }
  const [cor, tam] = b.dataset.v ? JSON.parse(b.dataset.v) : [tem[0].cor, tem[0].tam], novo = r.vender(p, cor, tam), v = novo.variacoes.find(v => v.cor === cor && v.tam === tam);
  antesDeMexer(); troca(novo); lista(); $(`[data-s="${CSS.escape(p.slug)}"] [data-f=vendeu]`)?.focus();
  await salvar(`Venda anotada: ${esc(p.nome)}${nome(v) ? `, ${esc(nome(v))}` : ''}. ${v.qtd ? `Sobra${v.qtd > 1 ? 'm' : ''} ${v.qtd}.` : 'Acabou: no site aparece esgotado.'}`);
}

// ===== lixeira =====
export function telaLixeira(tela) {
  const ps = loja.catalogo.pecas.filter(p => p.apagada);
  tela.innerHTML = `<section class="lista-p"><a class="voltar-p" href="#pecas">${ICONE.volta}Peças</a><h1>Lixeira</h1>${ajuda('Peça apagada fica aqui 30 dias. Depois some de vez.')}
<ul class="pl-lista">${ps.length ? ps.map(p => `<li class="pl" data-s="${esc(p.slug)}"><div class="pl-a">${miniatura(p)}<span><b>${esc(p.nome)}</b><small>Some em ${r.diasNaLixeira(p)} dias</small></span></div><div class="pl-ac"><button type="button" class="ch" data-f="volta">Trazer de volta</button></div></li>`).join('') : '<li class="vazio">A lixeira está vazia.</li>'}</ul></section>`;
  $('.pl-lista', tela).addEventListener('click', async e => {
    const b = e.target.closest('[data-f=volta]'); if (!b) return;
    const p = acha(b.closest('.pl').dataset.s); antesDeMexer(); troca(r.restaurar(p)); telaLixeira(tela);
    await salvar(`${esc(p.nome)} voltou para a lista de peças.`);
  });
}

// ===== editor =====
let rasc = null, sujo = false, novidade = false;
// sair com mudança sem salvar pergunta antes
export async function sairDoEditor(destino) {
  if (!sujo || destino.startsWith('peca/')) return true;
  if (!confirm('Você mudou esta peça e não salvou. Sair mesmo assim?')) return false;
  sujo = false; return true;
}
addEventListener('beforeunload', e => { if (sujo) e.preventDefault(); });

export function telaPeca(tela, slug) {
  const p = slug === 'nova' ? null : acha(slug);
  if (slug !== 'nova' && !p) { tela.innerHTML = `<section class="lista-p"><h1>Não achamos esta peça</h1><a class="bt" href="#pecas">Ver as peças</a></section>`; return; }
  if (!sujo || rasc?._de !== slug) { rasc = p ? structuredClone(p) : r.novaPeca(loja.catalogo.pecas); rasc._de = slug; novidade = p ? loja.ajustes.novidades.includes(p.slug) : true; sujo = false; }
  desenhar(tela);
}

const campo = (id, titulo, dica, html) => `<div class="cp" id="c-${id}"><h2>${titulo}</h2>${dica ? ajuda(dica) : ''}${html}</div>`;
function desenhar(tela, foco) {
  const p = rasc, tons = loja.catalogo.tons, nova = rasc._de === 'nova', unico = !p.tamanhos.length;
  // estoque: um bloco por cor, uma caixinha por tamanho; a etiqueta embaixo mostra o que o site vai dizer
  const tams = p.tamanhos.length ? ordenarTamanhos(p.tamanhos) : [null], cores = p.cores.length ? p.cores.map(c => c.nome) : [null];
  const caixa = (cor, tam) => { const v = p.variacoes.find(v => v.cor === cor && v.tam === tam) ?? { estado: 'tem', qtd: null };
    return `<label class="qt-p"><span>${tam ? esc(tam) : 'Quantidade'}</span><input type="number" inputmode="numeric" min="0" step="1" data-q="${esc(JSON.stringify([cor, tam]))}" value="${v.qtd ?? ''}" placeholder="?" aria-label="${esc([cor, tam ? `tamanho ${tam}` : ''].filter(Boolean).join(', ') || 'Quantidade')}"><em class="e-${v.qtd == null ? 'sem' : v.estado}">${v.qtd == null ? 'Sem número' : r.NOME_ESTADO[v.estado]}</em></label>`; };
  const quadro = cores.map(cor => `<div class="est-cor">${cor ? `<h3><i style="--c:${esc(tons[cor] ?? '#ccc')}"></i>${esc(cor)}</h3>` : ''}<div class="qts">${tams.map(t => caixa(cor, t)).join('')}</div></div>`).join('');
  tela.innerHTML = `<form class="ed" novalidate><a class="voltar-p" href="#pecas">${ICONE.volta}Peças</a><h1>${nova ? 'Peça nova' : esc(p.nome || 'Peça')}</h1>
<div class="erros" role="alert" hidden></div>
${campo('fotos', 'Fotos', 'A primeira que aparece no site é a "capa". Pode escolher várias de uma vez.', `<ul class="fotos-p">${p.fotos.map((f, i) => `<li><img src="${fotoUrl(f)}" alt="Foto ${i + 1}" style="object-position:${esc(f.foco)}">${i === p.capa ? '<em>Capa</em>' : `<button type="button" class="ch" data-capa="${i}">Usar de capa</button>`}<button type="button" class="tira-f" data-tira="${i}" aria-label="Tirar foto ${i + 1}">${ICONE.x}</button></li>`).join('')}<li class="poe-f"><label>${ICONE.mais}<span>Pôr fotos</span><input type="file" accept="image/*" multiple class="so"></label></li></ul>`)}
${campo('nome', '<label for="nome">Nome</label>', 'Como aparece no site. Curto e claro, como "Vestido Lia" ou "Calça Wide Preta".', `<input id="nome" maxlength="80" value="${esc(p.nome)}" autocomplete="off">`)}
${campo('preco', '<label for="preco">Preço</label>', 'Só o número, por exemplo 89,90.', `<div class="rs"><span aria-hidden="true">R$</span><input id="preco" inputmode="decimal" value="${esc(r.mostrarPreco(p.preco || null))}"></div>
<label class="chave"><input type="checkbox" id="tem-de"${p.de != null ? ' checked' : ''}><span>Está em promoção</span></label>${p.de != null ? `<label class="de-p">Preço de antes (aparece riscado)<div class="rs"><span aria-hidden="true">R$</span><input id="de" inputmode="decimal" value="${esc(r.mostrarPreco(p.de || null))}"></div></label>` : ''}`)}
${campo('tipo', 'Tipo', 'É por aqui que a cliente filtra no site.', `<div class="ops-p">${CATEGORIAS.map(c => escolha('data-cat', esc(c), p.categoria === c, esc(c))).join('')}</div>`)}
${campo('cores', 'Cores', 'Toque nas cores que a peça tem. Se tiver uma cor só, escolha ela; se não fizer sentido, deixe sem nenhuma.', `<div class="ops-p">${Object.keys(tons).sort((a, b) => a.localeCompare(b, 'pt-BR')).map(c => escolha('data-cor', esc(c), p.cores.some(x => x.nome === c), `<i style="--c:${esc(tons[c])}"></i>${esc(c)}`)).join('')}</div>
<details class="nova-cor"><summary>A cor não está na lista</summary><div class="lin"><label>Nome da cor<input id="cor-nome" maxlength="30" placeholder="Ex.: Verde água"></label><label>Tom<input type="color" id="cor-tom" value="#b48a78"></label><button type="button" class="bt claro" data-f="cor-nova">Pôr a cor</button></div></details>
${p.cores.length && p.fotos.length > 1 ? `<div class="cor-foto"><h3>Foto de cada cor</h3>${ajuda('Quando a cliente escolhe a cor no site, a foto troca para esta.')}${p.cores.map((c, i) => `<label>${esc(c.nome)}<select data-cf="${i}"><option value="">Sem foto própria</option>${p.fotos.map((_, n) => `<option value="${n}"${c.foto === n ? ' selected' : ''}>Foto ${n + 1}</option>`).join('')}</select></label>`).join('')}</div>` : ''}`)}
${campo('tamanhos', 'Tamanhos', 'Toque nos tamanhos que existem. Sem nenhum marcado, a peça é tamanho único.', `<div class="ops-p">${r.TAMANHOS.filter(t => t !== 'Único').map(t => escolha('data-tam', esc(t), p.tamanhos.includes(t), esc(t))).join('')}</div>
${unico ? `<label class="cp-in">Tamanho único: veste do<input id="veste" maxlength="20" placeholder="Ex.: 36 ao 42" value="${esc(p.veste)}"></label>` : ''}`)}
${campo('estoque', 'Estoque', 'Quantas peças tem de cada. Com 1, o site avisa que é a última; com 0, aparece esgotado. Quando vender pelo WhatsApp, use o botão "Vendeu" na lista de peças.', quadro)}
${campo('descricao', '<label for="descricao">Descrição</label>', 'Opcional. Tecido, caimento, medidas. Uma informação por linha.', `<textarea id="descricao" rows="4">${esc(p.descricao)}</textarea>`)}
${campo('mostra', 'No site', '', `<label class="chave"><input type="checkbox" id="ativa"${p.ativa !== false ? ' checked' : ''}><span>Mostrar no site</span></label><label class="chave"><input type="checkbox" id="novidade"${novidade ? ' checked' : ''}><span>Aparecer em "Chegou na loja", no início</span></label>`)}
<div class="ed-fim"><button class="bt">${nova ? 'Publicar peça' : 'Salvar'}</button>${nova ? '' : `<div class="ed-mais"><a class="link" href="/senhorita-preview/produtos/${encodeURIComponent(p.slug)}/" target="_blank" rel="noopener">Ver no site</a><button type="button" class="link" data-f="duplicar">Duplicar</button><button type="button" class="link perigo" data-f="apagar">Apagar</button></div>`}</div></form>`;
  const f = $('.ed', tela);
  f.addEventListener('input', e => digitou(e, tela));
  f.addEventListener('change', e => mudou(e, tela));
  f.addEventListener('click', e => tocou(e, tela));
  f.addEventListener('submit', e => { e.preventDefault(); publicar(tela); });
  if (foco) $(foco, tela)?.focus({ preventScroll: true });
}

function digitou(e) {
  const t = e.target; sujo = true;
  if (t.id === 'nome' || t.id === 'descricao' || t.id === 'veste') rasc[t.id] = t.value;
  else if (t.id === 'preco') rasc.preco = r.lerPreco(t.value) ?? 0;
  else if (t.id === 'de') rasc.de = r.lerPreco(t.value) ?? 0;
  else if (t.dataset.q) {
    const [cor, tam] = JSON.parse(t.dataset.q), q = t.value === '' ? null : +t.value;
    rasc.variacoes = r.definirQtd({ ...rasc, variacoes: r.montarVariacoes(rasc.cores.map(c => c.nome), rasc.tamanhos, rasc.variacoes) }, cor, tam, q).variacoes;
    const v = rasc.variacoes.find(v => v.cor === cor && v.tam === tam), em = t.nextElementSibling;
    em.className = `e-${v.qtd == null ? 'sem' : v.estado}`; em.textContent = v.qtd == null ? 'Sem número' : r.NOME_ESTADO[v.estado];
  }
}
async function mudou(e, tela) {
  const t = e.target; sujo = true;
  if (t.type === 'file') {
    const novas = await guardarFotos(t.files);
    if (!novas.length) return aviso('Não deu para abrir essa foto. Tente outra.');
    rasc.fotos = [...rasc.fotos, ...novas]; desenhar(tela, '.poe-f input');
  } else if (t.id === 'tem-de') { rasc.de = t.checked ? (rasc.de ?? 0) : null; desenhar(tela, '#tem-de'); if (t.checked) $('#de', tela).focus(); }
  else if (t.id === 'ativa') rasc.ativa = t.checked;
  else if (t.id === 'novidade') novidade = t.checked;
  else if (t.dataset.cf) rasc.cores[+t.dataset.cf].foto = t.value === '' ? null : +t.value;
}
function tocou(e, tela) {
  const b = e.target.closest('button'); if (!b || b.type === 'submit') return;
  const d = b.dataset;
  sujo = true;
  if (d.capa) { rasc.capa = +d.capa; return desenhar(tela, '.fotos-p em'); }
  if (d.tira) {
    const i = +d.tira; rasc.fotos = rasc.fotos.filter((_, n) => n !== i);
    rasc.capa = rasc.capa === i ? 0 : rasc.capa - (rasc.capa > i);
    rasc.cores = rasc.cores.map(c => ({ ...c, foto: c.foto === i ? null : c.foto != null && c.foto > i ? c.foto - 1 : c.foto }));
    return desenhar(tela, '.poe-f input');
  }
  if (d.cat) { rasc.categoria = d.cat; return desenhar(tela, `[data-cat="${CSS.escape(d.cat)}"]`); }
  if (d.cor) {
    const tem = rasc.cores.some(c => c.nome === d.cor);
    rasc.cores = tem ? rasc.cores.filter(c => c.nome !== d.cor) : [...rasc.cores, { nome: d.cor, foto: null }];
    rasc.variacoes = r.montarVariacoes(rasc.cores.map(c => c.nome), rasc.tamanhos, rasc.variacoes); return desenhar(tela, `[data-cor="${CSS.escape(d.cor)}"]`);
  }
  if (d.tam) {
    rasc.tamanhos = rasc.tamanhos.includes(d.tam) ? rasc.tamanhos.filter(t => t !== d.tam) : ordenarTamanhos([...rasc.tamanhos, d.tam]);
    rasc.variacoes = r.montarVariacoes(rasc.cores.map(c => c.nome), rasc.tamanhos, rasc.variacoes); return desenhar(tela, `[data-tam="${CSS.escape(d.tam)}"]`);
  }
  if (d.f === 'cor-nova') return corNova(tela);
  if (d.f === 'duplicar') return duplicar();
  if (d.f === 'apagar') return apagar();
  sujo = false;
}
async function corNova(tela) {
  const nome = $('#cor-nome', tela).value.trim().replace(/\s+/g, ' '), tom = $('#cor-tom', tela).value;
  if (!nome) return $('#cor-nome', tela).focus();
  const nomeCerto = nome[0].toUpperCase() + nome.slice(1);
  if (!loja.catalogo.tons[nomeCerto]) { loja.catalogo.tons = { ...loja.catalogo.tons, [nomeCerto]: tom.toUpperCase() }; await salvar(`A cor ${esc(nomeCerto)} entrou na lista da loja.`, { desfazer: false }); }
  if (!rasc.cores.some(c => c.nome === nomeCerto)) rasc.cores = [...rasc.cores, { nome: nomeCerto, foto: null }];
  rasc.variacoes = r.montarVariacoes(rasc.cores.map(c => c.nome), rasc.tamanhos, rasc.variacoes);
  desenhar(tela, `[data-cor="${CSS.escape(nomeCerto)}"]`);
}

async function publicar(tela) {
  const falta = r.problemas(rasc, { nova: rasc._de === 'nova' }), caixa = $('.erros', tela);
  if (falta.length) {
    caixa.hidden = false; caixa.innerHTML = `<b>Falta pouco:</b><ul>${falta.map(x => `<li>${x}</li>`).join('')}</ul>`;
    caixa.scrollIntoView({ block: 'center' }); return;
  }
  const nova = rasc._de === 'nova', p = r.arrumar(rasc, loja.catalogo.pecas);
  delete p._de;
  antesDeMexer(); troca(p);
  const nov = loja.ajustes.novidades.filter(s => s !== p.slug);
  loja.ajustes = { ...loja.ajustes, novidades: novidade ? [p.slug, ...nov] : nov };
  sujo = false; rasc = null;
  await salvar(nova ? `${esc(p.nome)} já está no site. <a href="/senhorita-preview/produtos/${encodeURIComponent(p.slug)}/" target="_blank" rel="noopener">Ver</a>` : 'Salvo. Já aparece no site deste aparelho.');
  location.hash = '#pecas';
}
async function duplicar() {
  const orig = acha(rasc._de), d = r.duplicar(orig, loja.catalogo.pecas);
  if (sujo && !confirm('A cópia é feita da peça como está salva. As mudanças desta tela ficam sem salvar. Continuar?')) return;
  antesDeMexer(); troca(d); sujo = false; rasc = null;
  await salvar('Cópia feita. Ela está escondida: confira e marque "Mostrar no site".');
  location.hash = `#peca/${encodeURIComponent(d.slug)}`;
}
async function apagar() {
  const orig = acha(rasc._de);
  if (!confirm(`Apagar ${orig.nome}? Ela sai do site e fica 30 dias na lixeira.`)) return;
  antesDeMexer(); troca(r.apagar(orig));
  loja.ajustes = { ...loja.ajustes, novidades: loja.ajustes.novidades.filter(s => s !== orig.slug) };
  sujo = false; rasc = null;
  await salvar(`${esc(orig.nome)} foi para a lixeira.`);
  location.hash = '#pecas';
}
