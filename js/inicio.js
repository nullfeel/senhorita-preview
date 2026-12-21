import { $, $$, carregar, parado, suave, assenta, anima, pronta } from './dados.js';
import { achar, temPeca, coresVivas, resumoTamanhos, fotoDaCor, filtrar, opcoesDeFiltro, precoDe, real } from './catalogo.js';
import { esc, caminho, fotoUrl } from './pagina.js';
import { montarCasca, semCatalogo } from './casca.js';
import { iniciarSacola } from './sacola.js';
import { cartao, bolinhas } from './cartao.js';
import { linkZap } from './zap.js';
import * as pedido from './pedido.js';

const casca = montarCasca({ pagina: 'inicio' });
const dados = await carregar().catch(() => null);
casca.completar(dados);
if (dados) {
  iniciar(dados);
  // as seções acabaram de nascer: quem veio por /#lojas precisa ser levado de novo
  if (/^#[a-z]+$/.test(location.hash) && location.hash !== '#sacola') assenta(() => $(location.hash)?.scrollIntoView({ behavior: 'instant' }));
} else semCatalogo($('main'));
document.body.dataset.pronto = '';

function iniciar({ catalogo, ajustes }) {
  const { pecas, tons } = catalogo, daLoja = x => ({ ...x, peca: achar(pecas, x.slug) });
  const img = (peca, n, alt = '', extra = ' loading="lazy"') => { const f = peca.fotos[n] ?? peca.fotos[peca.capa]; return `<img src="${fotoUrl(f)}" alt="${esc(alt)}" width="900" height="1200" style="object-position:${esc(f.foco)}"${extra}>`; };

  const vivos = ajustes.destaques.map(daLoja).filter(d => d.peca && temPeca(d.peca));
  abertura(vivos.length ? vivos : pecas.filter(temPeca).slice(0, 6).map(peca => ({ peca, foto: peca.capa, palavra: peca.nome.split(' ').at(-1) })));

  $('.tipos ul').innerHTML = opcoesDeFiltro(pecas).categorias.map(c => {
    const daqui = filtrar(pecas, { categoria: c }), t = ajustes.tipos.map(daLoja).find(t => t.categoria === c && t.peca) ?? { peca: daqui[0], foto: daqui[0].capa };
    return `<li><a href="/senhorita-preview/produtos/?categoria=${encodeURIComponent(c)}">${img(t.peca, t.foto).replace(/ style="[^"]*"/, '')}<span>${esc(c)}<small>${daqui.length} ${daqui.length > 1 ? 'peças' : 'peça'}</small></span></a></li>`;
  }).join('');

  const novas = ajustes.novidades.map(s => achar(pecas, s)).filter(p => p && temPeca(p));
  $('.novas .grade').innerHTML = novas.map(p => cartao(p, tons)).join('');
  $('.novas>.bt').textContent = `Ver todas as ${pecas.length} peças`;

  const ofertas = filtrar(pecas, { promocao: true }).filter(temPeca), lugar = p => (ajustes.ofertas.findIndex(o => o.slug === p.slug) + 1) || 99;
  $('.baixou').hidden = !ofertas.length;
  $('.baixou ul').innerHTML = ofertas.sort((a, b) => lugar(a) - lugar(b)).map(p => {
    const c = coresVivas(p), a = (c[0] && fotoDaCor(p, c[0])) ?? p.capa, fs = ajustes.ofertas.find(o => o.slug === p.slug)?.fotos ?? [a, [...p.fotos.keys()].find(i => i !== a)].filter(i => i != null);
    return `<li><div class="duas">${fs.map((n, i) => img(p, n, i ? '' : p.nome)).join('')}</div><div class="tx"><div><h3>${esc(p.nome)}</h3><p><b>${real(p.preco)}</b><s><span class="so">antes </span>${real(p.de)}</s></p>${c.length ? `<small>Tem em ${esc(c.join(' e ').toLowerCase())}</small>` : ''}</div><a class="bt" href="${caminho(p)}" aria-label="Ver ${esc(p.nome)}">Ver a peça</a></div></li>`;
  }).join('');

  const fp = daLoja(ajustes.fotoPedido);
  if (fp.peca) $('.pedido>img').src = fotoUrl(fp.peca.fotos[fp.foto]); else $('.pedido>img').remove();
  // o exemplo só usa peça que tem de verdade; com algo na sacola, mostra o pedido da pessoa
  const exemplo = pecas.filter(temPeca).slice(0, 2).map(p => { const v = p.variacoes.find(v => v.estado !== 'esgotou'); return { slug: p.slug, cor: v.cor, tam: v.tam, qtd: 1, preco: precoDe(p, v.cor, v.tam) }; });
  const balao = () => {
    let itens = []; try { itens = pedido.conferir(pedido.ler(localStorage), pecas).itens; } catch { /* aba anônima */ }
    $('.msg').innerHTML = pedido.mensagem({ itens: itens.length ? itens : exemplo, pecas, loja: ajustes.lojas[0], entrega: 'retirar', origem: '/senhorita-preview' })
      .split('\n\n').map(b => `<span>${b.split('\n').filter(l => !l.startsWith('/senhorita-preview/produtos/')).map(l => esc(l).replace(/R\$ /g, 'R$\u00a0')).join('<br>')}</span>`).join('');
  };
  document.addEventListener('sacola:mudou', balao); balao();

  const fone = w => w.replace(/^55(\d\d)(\d{5})(\d{4})$/, '$1 $2-$3');
  $('.lj ul').innerHTML = ajustes.lojas.map(l => {
    const f = daLoja(l.foto);
    return `<li><div class="esp6">${f.peca ? img(f.peca, f.foto) : ''}</div><div class="on6"><p>${esc(l.nome)}</p><h3>${esc(l.endereco)}</h3></div><div class="ac6"><a class="bt" target="_blank" rel="noopener" href="${esc(linkZap(l.whatsapp, 'Oi! Vim pelo site.'))}">WhatsApp ${esc(fone(l.whatsapp))}</a><button type="button" class="link copia" data-e="${esc(l.endereco)}" aria-live="polite">Copiar endereço</button></div></li>`;
  }).join('');
  $$('.copia').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.e); b.textContent = 'Endereço copiado'; } catch { b.textContent = 'Não deu para copiar'; }
    setTimeout(() => { b.textContent = 'Copiar endereço'; }, 2500);
  }));

  iniciarSacola({ catalogo, ajustes });
  ondeEstou();
  assentaFotos();

  function abertura(L) {
    const N = L.length, fi = $('.fila'), pa = $('.palavra'), ba = $('.dz'), ver = $('.barra .bt'), seta = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    const regua = document.createElement('canvas').getContext('2d');
    // três voltas iguais: a pessoa passa sem fim, e no silêncio a fila volta para a do meio
    fi.innerHTML = [0, 1, 2].flatMap(v => L.map((l, i) => `<a class="esp5" href="${caminho(l.peca)}"${v === 1 ? '' : ' tabindex="-1" aria-hidden="true"'}>${img(l.peca, l.foto, `${l.peca.nome}, ${real(l.peca.preco)}`, v === 1 && i === 0 ? ' fetchpriority="high"' : ' loading="lazy"')}</a>`)).join('');
    $('.ant').innerHTML = seta('M15 5l-7 7 7 7'); $('.pro').innerHTML = seta('M9 5l7 7-7 7');
    const es = $$('.esp5', fi); let at = -1, troca, para;
    const mede = () => { regua.font = '100px Belleza'; pa.style.setProperty('--fw', `${Math.min(innerWidth * .35 / regua.measureText(L[at].palavra).width * 100, innerHeight * .34)}px`); };
    const escreve = ({ peca, palavra }) => {
      pa.textContent = palavra; mede(); $('h1', ba).textContent = peca.nome; $('.pr', ba).textContent = real(peca.preco);
      $('.tem', ba).innerHTML = `${bolinhas(peca, tons)}<span>${esc(resumoTamanhos(peca))}</span>`; ver.href = caminho(peca);
    };
    const mostra = n => {
      if (n === at) return;
      const primeira = at < 0; at = n; es.forEach((e, i) => e.classList.toggle('on', i % N === n)); clearTimeout(troca);
      if (primeira) return escreve(L[n]);
      pa.classList.add('sai'); ba.classList.add('sai');
      troca = setTimeout(() => { escreve(L[n]); pa.classList.remove('sai'); ba.classList.remove('sai'); }, parado ? 0 : 220);
    };
    const passo = () => es[1].offsetLeft - es[0].offsetLeft, onde = () => Math.round(fi.scrollLeft / passo());
    const pula = n => fi.scrollTo({ left: n * passo(), behavior: 'instant' }), vai = n => fi.scrollTo({ left: n * passo(), behavior: suave });
    fi.addEventListener('scroll', () => { mostra(onde() % N); clearTimeout(para); para = setTimeout(() => { const n = onde(); if (n < N || n >= 2 * N) pula(n % N + N); }, 160); }, { passive: true });
    $('.ant').onclick = () => vai(onde() - 1); $('.pro').onclick = () => vai(onde() + 1);
    es.forEach((e, i) => e.addEventListener('click', v => { if (i !== onde()) { v.preventDefault(); vai(i); } }));
    // a entrada acontece uma vez por visita
    let nova = true; try { nova = !sessionStorage.getItem('senhorita.entrou'); sessionStorage.setItem('senhorita.entrou', '1'); } catch { /* aba anônima */ }
    pula(N); mostra(0);
    if (nova) {
      const entra = [fi, pa, $('.barra')].map((e, i) => anima(e, [{ opacity: 0, transform: `translateY(${i ? 24 : 44}px)` }, { opacity: 1, transform: 'none' }], { duration: 800, delay: i * 120, fill: 'backwards' })).filter(Boolean);
      entra.forEach(a => a.pause()); pronta($('img', es[N])).then(() => entra.forEach(a => a.play()));
    } document.fonts.load('100px Belleza').then(mede);
    let p0 = passo(); addEventListener('resize', () => { mede(); if (passo() === p0) return; p0 = passo(); pula(N + at); });
  }
}

// ao chegar em uma foto ela assenta na moldura, uma vez; nada fica escondido esperando a rolagem
function assentaFotos() {
  if (parado) return;
  const olho = new IntersectionObserver(vistos => vistos.forEach(async ({ isIntersecting, target: e }) => {
    if (!isIntersecting) return;
    olho.unobserve(e); const i = $('img', e); if (i) await pronta(i);
    e.assenta.play();
  }), { threshold: .12 });
  const poe = (e, alvo, transform) => { e.assenta = anima(alvo, [{ transform }, { transform: 'none' }], { duration: 900, fill: 'backwards' }); if (!e.assenta) return; e.assenta.pause(); olho.observe(e); };
  $$('.tipos a,.novas .quadro').forEach(e => poe(e, $('img', e), 'scale(1.1)'));
  $$('.esp6,.msg').forEach(e => poe(e, e, 'translateY(28px)'));
}

// barra do celular acende a parte em que a pessoa está
function ondeEstou() {
  const partes = [['#partes', '#partes'], ['#baixou', '#baixou'], [null, '.pedido'], ['#lojas', '#lojas']]; let quadro = 0;
  const marca = () => {
    quadro = 0; let on = '#inicio';
    document.body.classList.toggle('passou', $('.palco').getBoundingClientRect().bottom < innerHeight / 3);
    for (const [h, s] of partes) { const e = $(s); if (e.getClientRects().length && e.getBoundingClientRect().top < innerHeight * .45) on = h; }
    $$('.pe5 a').forEach(a => a.getAttribute('href') === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', () => { quadro ||= requestAnimationFrame(marca); }, { passive: true }); marca();
}
