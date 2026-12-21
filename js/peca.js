import { $, $$, carregar, suave, anima } from './dados.js';
import { achar, temPeca, podeEscolher, precoDe, fotoDaCor, filtrar } from './catalogo.js';
import { esc, escolhaInicial, tamanhoUnico, precoHtml, opcoesHtml, acaoHtml, corpoDaPeca } from './pagina.js';
import { montarCasca } from './casca.js';
import { iniciarSacola } from './sacola.js';
import { cartao } from './cartao.js';

let el = $('.pc');
const casca = montarCasca({ pagina: el ? 'peca' : 'nada' });
const dados = await carregar().catch(() => null);
casca.completar(dados);
// no modo de teste a página vem do que a dona salvou: peça nova, mudada, escondida ou apagada
if (dados?.teste) {
  const slug = decodeURIComponent(location.pathname.match(/\/produtos\/([^/]+)\/?$/)?.[1] ?? ''), p = slug && achar(dados.catalogo.pecas, slug);
  if (p) { $('main').innerHTML = corpoDaPeca(p, dados.catalogo.tons, dados.ajustes.lojas); document.body.classList.add('p-peca'); document.title = `${p.nome} | Senhorita`; }
  else if (el) $('main').innerHTML = '<div class="parou"><h1>Não achamos esta página</h1><p>Se era o link de uma peça, ela pode ter saído da loja.</p><div class="bts"><a class="bt" href="/senhorita-preview/produtos/">Ver todas as peças</a><a class="bt claro" href="/senhorita-preview/">Ir ao início</a></div></div>';
  el = $('.pc');
}
if (dados) {
  const { catalogo, ajustes } = dados, sacola = iniciarSacola(dados), peca = el && achar(catalogo.pecas, el.dataset.slug);
  if (peca) ligar(peca, catalogo, ajustes, sacola);
} else if (el) {
  $('.acao', el).innerHTML = '<p class="fim">Parece que a internet caiu.</p><button type="button" class="bt">Tentar de novo</button>';
  $('.acao button', el).onclick = () => location.reload();
  $$('.mud button', el).forEach(b => { b.disabled = true; });
}
document.body.dataset.pronto = '';

function ligar(peca, { pecas, tons }, { lojas }, sacola) {
  const q = new URLSearchParams(location.search), e = escolhaInicial(peca, { cor: q.get('cor'), tamanho: q.get('tamanho') }), gal = $('.gal', el);
  // fotos: passam com o dedo; no computador há miniaturas ao lado
  const caixa = $('.fotos', el), imgs = $$('img', gal), N = imgs.length;
  if (N > 1) gal.insertAdjacentHTML('beforebegin', `<div class="minis">${imgs.map((i, n) => `<button type="button" data-n="${n}" aria-label="Ver foto ${n + 1}"><img src="${i.getAttribute('src')}" alt=""></button>`).join('')}</div>`);
  caixa.insertAdjacentHTML('beforeend', `<div class="pe-f">${N > 1 ? '<span class="onde"></span>' : ''}<button type="button" class="link inteira">Ver foto inteira</button></div>`);
  const passo = () => N > 1 ? imgs[1].parentElement.offsetLeft - imgs[0].parentElement.offsetLeft : 1, onde = () => Math.min(N - 1, Math.round(gal.scrollLeft / passo()));
  const vai = n => gal.scrollTo({ left: n * passo(), behavior: suave });
  // trocar de cor não atravessa as outras fotos: a nova aparece por cima da que estava
  let pedida = 0;
  const trocaPara = async n => {
    const vez = ++pedida, nova = imgs[n]; if (n === onde()) return;
    nova.loading = 'eager'; await Promise.race([nova.decode().catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
    if (vez !== pedida) return;
    const velha = imgs[onde()]; if (velha !== nova) nova.parentElement.style.backgroundImage = `url("${velha.currentSrc || velha.src}")`;
    gal.scrollTo({ left: n * passo(), behavior: 'instant' }); anima(nova, [{ opacity: 0 }, { opacity: 1 }], { duration: 480, easing: 'ease' });
    setTimeout(() => { nova.parentElement.style.backgroundImage = ''; }, 360);
  };
  const marca = () => { const n = onde(); $$('.minis button', caixa).forEach((b, i) => i === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); if (N > 1) $('.onde', caixa).textContent = `Foto ${n + 1} de ${N}`; };
  let t; gal.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(marca, 60); }, { passive: true }); marca();

  // o espelho arredonda os cantos: a foto inteira abre por cima
  const df = document.createElement('dialog'); df.className = 'foto-i'; df.setAttribute('aria-label', `Fotos de ${peca.nome}`);
  const seta = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  df.innerHTML = `<div class="tira" tabindex="0" role="group" aria-label="Fotos inteiras">${imgs.map(i => `<img src="${i.getAttribute('src')}" alt="${esc(i.alt)}" loading="lazy">`).join('')}</div>${N > 1 ? `<button type="button" class="s-ant" aria-label="Foto anterior">${seta('M15 5l-7 7 7 7')}</button><button type="button" class="s-pro" aria-label="Próxima foto">${seta('M9 5l7 7-7 7')}</button>` : ''}<button type="button" class="x">Fechar</button>`;
  document.body.append(df);
  const tira = $('.tira', df), na = () => Math.round(tira.scrollLeft / tira.clientWidth);
  const abreFoto = () => { const n = onde(); df.showModal(); tira.scrollTo({ left: n * tira.clientWidth, behavior: 'instant' }); $('.x', df).focus(); };
  df.addEventListener('click', v => {
    if (v.target.closest('.x') || v.target === tira || v.target.matches('.tira img')) df.close();
    else if (v.target.closest('.s-ant,.s-pro')) tira.scrollTo({ left: ((na() + (v.target.closest('.s-pro') ? 1 : N - 1)) % N) * tira.clientWidth, behavior: suave });
  });
  caixa.addEventListener('click', v => {
    const m = v.target.closest('.minis button'), i = imgs.indexOf(v.target);
    if (m) vai(+m.dataset.n); else if (v.target.closest('.inteira') || (i >= 0 && i === onde())) abreFoto(); else if (i >= 0) vai(i);
  });

  // só troca o que mudou, para o foco do teclado não se perder
  const antes = {}, poe = (s, h) => { if (antes[s] !== h) { antes[s] = h; $(s, el).innerHTML = h; } };
  const desenha = falta => {
    poe('.vl', precoHtml(peca, e)); poe('.mud', opcoesHtml(peca, tons, e, falta));
    poe('.acao', acaoHtml(peca, lojas, sacola.tem(peca.slug, e.cor, e.tam)));
  };
  el.addEventListener('click', v => {
    const b = v.target.closest('button,a'); if (!b) return;
    if (b.dataset.c) {
      e.cor = b.dataset.c;
      if (e.tam && !podeEscolher(peca, e.cor, e.tam)) e.tam = null;
      e.tam ??= tamanhoUnico(peca, e.cor);
      desenha(); $(`[data-c="${CSS.escape(e.cor)}"]`, el).focus({ preventScroll: true });
      const n = imgs.findIndex(i => +i.dataset.i === fotoDaCor(peca, e.cor)); if (n >= 0 && fotoDaCor(peca, e.cor) != null) trocaPara(n);
    } else if (b.dataset.t) {
      e.tam = b.dataset.t; desenha(); $(`[data-t="${CSS.escape(e.tam)}"]`, el).focus({ preventScroll: true });
    } else if (b.matches('.poe')) {
      if (peca.tamanhos.length && !e.tam) { desenha(true); anima($('.falta .ops', el), [{ opacity: .4, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 360 }); return $('.falta', el).scrollIntoView({ block: 'start', behavior: suave }); }
      sacola.por({ slug: peca.slug, cor: e.cor, tam: e.tam, qtd: 1, preco: precoDe(peca, e.cor, e.tam) });
      desenha(); $('.acao .bt', el).focus({ preventScroll: true });
    } else if (b.matches('.acao .claro,.voltar') && document.referrer.startsWith(location.origin) && history.length > 1) {
      // se a sacola foi aberta e fechada, o voltar pode cair nesta mesma página: aí segue para a lista
      v.preventDefault(); const t = setTimeout(() => { location.href = b.href; }, 500); addEventListener('pagehide', () => clearTimeout(t), { once: true }); history.back(); }
  });
  document.addEventListener('sacola:mudou', () => desenha());
  desenha();
  const ini = imgs.findIndex(i => +i.dataset.i === (e.cor ? fotoDaCor(peca, e.cor) : null)); if (ini > 0) { gal.scrollTo({ left: ini * passo(), behavior: 'instant' }); marca(); }

  const outras = filtrar(pecas, { categoria: peca.categoria }).filter(p => p !== peca && temPeca(p)).slice(0, 4);
  if (outras.length) el.insertAdjacentHTML('afterend', `<section class="outras"><h2>Mais em ${esc(peca.categoria)}</h2><div class="grade">${outras.map(p => cartao(p, tons)).join('')}</div><a class="bt" href="/senhorita-preview/produtos/?categoria=${encodeURIComponent(peca.categoria)}">Ver tudo</a></section>`);
}
