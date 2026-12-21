import { $, $$, carregar, parado, suave, assenta, anima, pronta } from './dados.js';
import { achar, temPeca, filtrar, opcoesDeFiltro, precoDe } from './catalogo.js';
import { esc, fotoUrl } from './pagina.js';
import { montarCasca, semCatalogo } from './casca.js';
import { iniciarSacola } from './sacola.js';
import { cartao } from './cartao.js';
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

  // frase e foto da abertura, se a dona trocou no painel
  const ab = ajustes.abertura;
  if (ab?.frase) $('.palco h1').textContent = ab.frase;
  if (ab?.botao) $('.palco .bt').textContent = ab.botao;
  if (ab?.foto) { const u = fotoUrl(ab.foto); $('.palco source').srcset = u; $('.palco img').src = u; }
  abertura();

  $('.tipos ul').innerHTML = opcoesDeFiltro(pecas).categorias.map(c => {
    const daqui = filtrar(pecas, { categoria: c }), t = ajustes.tipos.map(daLoja).find(t => t.categoria === c && t.peca) ?? { peca: daqui[0], foto: daqui[0].capa };
    return `<li><a href="/senhorita-preview/produtos/?categoria=${encodeURIComponent(c)}">${img(t.peca, t.foto).replace(/ style="[^"]*"/, '')}<span>${esc(c)}<small>${daqui.length} ${daqui.length > 1 ? 'peças' : 'peça'}</small></span></a></li>`;
  }).join('');

  const novas = ajustes.novidades.map(s => achar(pecas, s)).filter(p => p && temPeca(p));
  $('.novas .grade').innerHTML = novas.map(p => cartao(p, tons)).join('');
  $('.novas>.bt').textContent = `Ver todas as ${pecas.length} peças`;

  // quatro de cada vez: a fileira fecha certinha no computador e no celular
  const quatro = (onde, lista, todas) => { $(onde).hidden = !lista.length; $(`${onde} .grade`).innerHTML = lista.slice(0, 4).map(p => cartao(p, tons)).join(''); $(`${onde}>.bt`).textContent = todas; };
  quatro('.acess', filtrar(pecas, { categoria: 'Acessórios' }).filter(p => temPeca(p) && !p.de), 'Ver todos os acessórios');
  const ofertas = filtrar(pecas, { promocao: true }).filter(temPeca), lugar = p => (ajustes.ofertas.indexOf(p.slug) + 1) || 99;
  quatro('.baixou', ofertas.sort((a, b) => lugar(a) - lugar(b)), 'Ver todas as ofertas');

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

  // uma vez por visita: a foto assenta, e a frase e o botão sobem; espera a foto para a pessoa ver
  function abertura() {
    let nova = true; try { nova = !sessionStorage.getItem('senhorita.entrou'); sessionStorage.setItem('senhorita.entrou', '1'); } catch { /* aba anônima */ }
    if (!nova) return;
    const foto = $('.palco img'), entra = [anima(foto, [{ transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 2400, fill: 'backwards' }),
      ...['.palco h1', '.palco .bt'].map((s, i) => anima($(s), [{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 1300, delay: 250 + i * 220, fill: 'backwards' }))].filter(Boolean);
    entra.forEach(a => a.pause()); pronta(foto).then(() => entra.forEach(a => a.play()));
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
  const poe = (e, alvo, transform) => { e.assenta = anima(alvo, [{ transform }, { transform: 'none' }], { duration: 1400, fill: 'backwards' }); if (!e.assenta) return; e.assenta.pause(); olho.observe(e); };
  $$('.tipos a,.grade .quadro').forEach(e => poe(e, $('img', e), 'scale(1.1)'));
  $$('.esp6,.msg').forEach(e => poe(e, e, 'translateY(28px)'));
}

// barra do celular acende a parte em que a pessoa está
function ondeEstou() {
  const partes = [['#pecas', '#pecas'], ['#baixou', '#baixou'], [null, '.pedido'], ['#lojas', '#lojas']]; let quadro = 0;
  const marca = () => {
    quadro = 0; let on = '#inicio';
    document.body.classList.toggle('passou', $('.palco').getBoundingClientRect().bottom < innerHeight / 3);
    for (const [h, s] of partes) { const e = $(s); if (e.getClientRects().length && e.getBoundingClientRect().top < innerHeight * .45) on = h; }
    $$('.pe5 a').forEach(a => a.getAttribute('href') === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', () => { quadro ||= requestAnimationFrame(marca); }, { passive: true }); marca();
}
