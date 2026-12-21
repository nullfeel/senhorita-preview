// Todas as peças. O endereço guarda a busca e os filtros: dá para mandar o link e o voltar desfaz.
import { $, $$, carregar, assenta, anima } from './dados.js';
import { filtrar, opcoesDeFiltro, temPeca } from './catalogo.js';
import { esc } from './pagina.js';
import { montarCasca, semCatalogo } from './casca.js';
import { iniciarSacola } from './sacola.js';
import { cartao } from './cartao.js';

const ofertas = new URLSearchParams(location.search).get('promocao') === '1';
const casca = montarCasca({ pagina: 'lista', promocao: ofertas });
const dados = await carregar().catch(() => null);
casca.completar(dados);
if (dados) iniciar(dados.catalogo, dados.ajustes.novidades); else semCatalogo($('main'));
if (dados) iniciarSacola(dados);
document.body.dataset.pronto = '';

function iniciar({ pecas, tons }, novidades) {
  const op = opcoesDeFiltro(pecas), b1 = $('#b1'), df = $('#df'), lado = $('.lado');
  const VAZIO = { texto: '', categoria: '', tamanho: '', cor: '', promocao: false };
  const doEndereco = () => {
    const q = new URLSearchParams(location.search), so = (k, l) => l.includes(q.get(k)) ? q.get(k) : '';
    return { texto: (q.get('busca') ?? '').trim().slice(0, 60), categoria: so('categoria', op.categorias), tamanho: so('tamanho', op.tamanhos), cor: so('cor', op.cores), promocao: q.get('promocao') === '1' };
  };
  const endereco = f => {
    const q = new URLSearchParams();
    for (const [k, v] of [['busca', f.texto], ['categoria', f.categoria], ['tamanho', f.tamanho], ['cor', f.cor], ['promocao', f.promocao ? '1' : '']]) if (v) q.set(k, v);
    return location.pathname + (String(q) ? `?${q}` : '');
  };
  let f = doEndereco(), folhaMexeu = false;
  const plural = n => `${n} ${n === 1 ? 'peça' : 'peças'}`;

  $('.cats').innerHTML = [['', 'Todas'], ...op.categorias.map(c => [c, c])].map(([v, n]) => `<button type="button" data-cat="${esc(v)}">${esc(n)}</button>`).join('');
  const opcoes = () => {
    const da = (k, v) => !v || filtrar(pecas, { ...f, [k]: v }).length ? '' : ' disabled';
    const grupo = (k, titulo, todos, lista, extra = () => '') => `<fieldset class="f-op"><legend>${titulo}</legend><div>${['', ...lista].map(v =>
      `<label><input type="radio" name="${k}" value="${esc(v)}"${f[k] === v ? ' checked' : da(k, v)}>${v ? extra(v) : ''}${esc(v || todos)}</label>`).join('')}</div></fieldset>`;
    return grupo('tamanho', 'Tamanho', 'Todos', op.tamanhos) + grupo('cor', 'Cor', 'Todas', op.cores, c => `<i style="--c:${esc(tons[c] ?? '#ccc')}"></i>`)
      + `<fieldset class="f-op"><legend>Preço</legend><div><label><input type="checkbox" name="promocao" value="1"${f.promocao ? ' checked' : da('promocao', true)}>Só ofertas</label></div></fieldset>`;
  };

  // o que chegou por último vem na frente; esgotada continua no fim
  const lugar = p => { const i = novidades.indexOf(p.slug); return i < 0 || !temPeca(p) ? 99 : i; };
  const emOrdem = l => l.sort((a, b) => temPeca(b) - temPeca(a) || lugar(a) - lugar(b));

  function desenha() {
    const l = emOrdem(filtrar(pecas, f)), ti = f.texto ? `“${f.texto}”` : f.categoria || (f.promocao ? 'Ofertas' : 'Todas as peças');
    $('h1').textContent = ti; document.title = `${ti} | Senhorita`;
    $('.quantas').textContent = l.length ? plural(l.length) : 'Nada encontrado';
    $$('.cats button').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === f.categoria));
    const marcados = [f.texto && ['texto', `“${f.texto}”`], f.categoria && f.texto && ['categoria', f.categoria], f.tamanho && ['tamanho', `Tamanho ${f.tamanho}`], f.cor && ['cor', f.cor], f.promocao && ['promocao', 'Só ofertas']].filter(Boolean);
    $('.marcados').innerHTML = marcados.map(([k, n]) => `<button type="button" data-tira="${k}" aria-label="Tirar filtro ${esc(n)}">${esc(n)}<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2 2 12"/></svg></button>`).join('') + (marcados.length && l.length ? '<button type="button" class="link limpar">Limpar filtros</button>' : '');
    const n = [f.tamanho, f.cor, f.promocao].filter(Boolean).length;
    $('.abre-filtro span').textContent = n ? `Filtrar (${n})` : 'Filtrar';
    $('.grade').innerHTML = l.map(p => cartao(p, tons, f)).join('');
    $('.nada').hidden = !!l.length;
    const foco = document.activeElement?.closest('.f-op input') ? [document.activeElement.closest('dialog,.lado'), document.activeElement.name, document.activeElement.value] : null;
    for (const caixa of [lado, $('.rola', df)]) { const y = caixa.scrollTop; caixa.innerHTML = opcoes(); caixa.scrollTop = y; }
    if (foco) $(`[name="${foco[1]}"][value="${CSS.escape(foco[2])}"]`, foco[0])?.focus({ preventScroll: true });
    $('#df .bt').textContent = l.length ? `Ver ${plural(l.length)}` : 'Nada com esses filtros';
    if (document.activeElement !== b1) { b1.value = f.texto; casca.sincronizarBusca(); }
    $$('#topo nav a, .pe5 a').forEach(a => { const h = a.getAttribute('href'); if (!h.startsWith('/senhorita-preview/produtos/')) return; h.includes('promocao') === f.promocao && (a.closest('.pe5') || (a.dataset.cat ?? '') === f.categoria) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  }
  function muda(novo, trocaEndereco = false) {
    f = { ...f, ...novo };
    history[trocaEndereco ? 'replaceState' : 'pushState'](null, '', endereco(f)); desenha();
    if (!trocaEndereco) anima($('.grade'), [{ opacity: .35 }, { opacity: 1 }], { duration: 320 }); // digitando na busca, não
    const topo = $('.lista').getBoundingClientRect().top + scrollY; // quem filtrou lá embaixo vê o resultado do começo
    if (scrollY > topo + 200) scrollTo({ top: topo, behavior: 'instant' });
  }

  // no computador os tipos de peça ficam no topo, e trocam a lista sem recarregar a página
  $('#topo nav').addEventListener('click', e => { const a = e.target.closest('[data-cat]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); muda({ ...VAZIO, categoria: a.dataset.cat }); });
  const aoComeco = () => ($$('.marcados button,.cats button,.f-op input:checked').find(b => b.checkVisibility()))?.focus({ preventScroll: true });
  $('main').addEventListener('click', e => {
    const b = e.target.closest('button,a'); if (!b) return;
    if (b.dataset.cat != null) muda({ categoria: b.dataset.cat });
    else if (b.dataset.tira) { muda({ [b.dataset.tira]: VAZIO[b.dataset.tira] }); aoComeco(); }
    else if (b.matches('.limpar,.nada .bt')) { muda(VAZIO); aoComeco(); }
    else if (b.matches('.abre-filtro')) { folhaMexeu = false; df.showModal(); }
    else if (b.matches('.card')) guardaAltura();
  });
  // na folha do celular, várias escolhas contam como um passo só para o voltar
  const escolheu = e => { const { name, value, checked } = e.target, naFolha = df.open; muda({ [name]: name === 'promocao' ? checked : value }, naFolha && folhaMexeu); folhaMexeu = naFolha; };
  lado.addEventListener('change', escolheu); df.addEventListener('change', escolheu);
  df.addEventListener('click', e => { if (e.target === df || e.target.closest('.x')) df.close(); });
  $('form', df).addEventListener('submit', e => { e.preventDefault(); df.close(); });

  // a busca do topo não pode dizer "nada" quando o que esconde a peça é um filtro
  const busca = t => { const texto = t.trim().slice(0, 60); muda(filtrar(pecas, { ...f, texto }).length || !filtrar(pecas, { texto }).length ? { texto } : { ...VAZIO, texto }, true); };
  let espera;
  b1.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(() => { if (b1.value.trim() !== f.texto) busca(b1.value); }, 150); });
  $('#topo .busca').addEventListener('submit', e => { e.preventDefault(); clearTimeout(espera); busca(b1.value); b1.blur(); });
  addEventListener('popstate', () => { const novo = doEndereco(); if (endereco(novo) === endereco(f)) return; f = novo; df.close(); desenha(); });

  const guardaAltura = () => history.replaceState({ y: scrollY }, '');
  addEventListener('pagehide', guardaAltura);
  desenha();
  history.scrollRestoration = 'manual';
  const y = history.state?.y; if (y != null) assenta(() => scrollTo({ top: y, behavior: 'instant' }));
}
