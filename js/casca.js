// O que se repete em toda página: topo, barra de baixo do celular e rodapé.
import { $, $$, anima } from './dados.js';
import { linkZap } from './zap.js';
import { esc } from './pagina.js';
import { opcoesDeFiltro } from './catalogo.js';

const ic = (d, c = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"${c}>${d}</svg>`;
const ZAP = '<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>';
const fora = 'target="_blank" rel="noopener"';

export function montarCasca({ pagina, promocao = false }) {
  const casa = pagina === 'inicio', a = (ancora, fora) => casa ? ancora : fora;
  const aqui = s => s ? ' aria-current="page"' : '';
  const pecas = a('#pecas', '/senhorita-preview/produtos/'), ofertas = a('#baixou', '/senhorita-preview/produtos/?promocao=1'), lojas = a('#lojas', '/senhorita-preview/#lojas');
  const lista = pagina === 'lista';
  document.body.insertAdjacentHTML('afterbegin', `<header id="topo"><a class="logo" href="${a('#inicio', '/senhorita-preview/')}"><img src="/senhorita-preview/img/logo.webp" alt="Senhorita, ir ao início" width="700" height="225"></a><form class="busca" role="search" action="/senhorita-preview/produtos/"><label class="so" for="b1">Procurar peça</label>${ic('<path d="M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5 20 20"/>')}<input id="b1" name="busca" type="search" placeholder="Procurar peça" enterkeyhint="search" autocomplete="off"><button type="button" class="limpa" hidden>Limpar</button></form><a class="abre-sacola" href="#sacola">Sacola <span class="qt" data-n="0" aria-live="polite">0</span></a><nav aria-label="Principal"><a href="/senhorita-preview/produtos/"${aqui(lista && !promocao)}>Todas as peças</a><a href="${ofertas}"${aqui(lista && promocao)}>Ofertas</a><a href="${lojas}">Lojas</a></nav></header>`);
  const rodape = ajustes => `<footer class="rod"><div class="r-cols"><a class="r-logo" href="${a('#inicio', '/senhorita-preview/')}"><img src="/senhorita-preview/img/logo.webp" alt="Senhorita, ir ao início" width="700" height="225"></a><div><h2>Comprar</h2><a href="/senhorita-preview/produtos/">Todas as peças</a><a href="${ofertas}">Ofertas</a><a href="#sacola">Minha sacola</a>${ajustes?.trocas ? '<a href="/senhorita-preview/trocas/">Trocas</a>' : ''}</div>${ajustes ? `<div><h2>Redes sociais</h2><a href="${esc(ajustes.instagram)}" ${fora}>Instagram</a><a href="${esc(ajustes.facebook)}" ${fora}>Facebook</a></div>` : ''}</div>${ajustes ? `<div class="r-fim"><p>Senhorita Moda e Acessórios<span>CNPJ ${esc(ajustes.cnpj)}</span></p><a href="mailto:${esc(ajustes.email)}">${esc(ajustes.email)}</a></div>` : ''}</footer>`;
  document.body.insertAdjacentHTML('beforeend', `${rodape()}
<nav class="pe5" aria-label="Atalhos"><a href="${a('#inicio', '/senhorita-preview/')}"${casa ? ' aria-current="true"' : ''}><i>${ic('<path d="M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z"/>')}</i>Início</a><a href="${pecas}"${aqui(lista && !promocao)}><i>${ic('<path d="M9 4 4 7l2 4 2-1v10h8V10l2 1 2-4-5-3a3 3 0 0 1-6 0z"/>')}</i>Peças</a><a class="meio" href="#sacola"><span class="arco">${ic('<path d="M5 8h14l1 12H4zM9 8V7a3 3 0 0 1 6 0v1"/>')}</span>Sacola<span class="qt" data-n="0">0</span></a><a href="${ofertas}"${aqui(lista && promocao)}><i>${ic('<path d="M4 4h8l8.5 8.5-8 8L4 12zM8.2 8.2h.01"/>')}</i>Ofertas</a><a class="zap" href="${lojas}"><i>${ic(ZAP)}</i>WhatsApp</a></nav>`);
  // a peça entrou: a sacola dá um pulinho
  document.addEventListener('sacola:entrou', () => {
    anima($('.arco'), [{ transform: 'none' }, { transform: 'translateY(-10px)', offset: .35 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.77,0,.175,1)' });
    $$('.qt').forEach(q => anima(q, [{ transform: 'scale(1.45)' }, { transform: 'none' }], { duration: 360 }));
  });
  document.addEventListener('touchstart', () => {}, { passive: true }); // sem isto o iPhone não mostra o toque nos botões
  document.addEventListener('sacola:mudou', e => $$('.qt').forEach(q => { q.textContent = e.detail.quantidade; q.dataset.n = e.detail.quantidade; }));

  // no celular, a busca em uso ocupa a barra inteira
  const topo = $('#topo'), b = $('#b1'), limpa = $('.limpa');
  const sinc = () => { topo.classList.toggle('buscando', !!b.value || document.activeElement === b); limpa.hidden = !b.value; };
  b.addEventListener('focus', sinc); b.addEventListener('blur', sinc); b.addEventListener('input', sinc);
  limpa.addEventListener('click', () => { b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true })); sinc(); });
  sinc();
  const lento = setTimeout(() => { document.body.dataset.lento = ''; }, 1500);
  return {
    sincronizarBusca: sinc,
    // os dados chegaram (ou não): completa o rodapé; sem catálogo não há sacola para abrir
    completar(dados) {
      clearTimeout(lento); delete document.body.dataset.lento;
      $('.rod').outerHTML = rodape(dados?.ajustes);
      if (!dados) { document.body.dataset.sem = ''; return; }
      $('#topo nav a').insertAdjacentHTML('afterend', opcoesDeFiltro(dados.catalogo.pecas).categorias.map(c => `<a href="/senhorita-preview/produtos/?categoria=${encodeURIComponent(c)}" data-cat="${esc(c)}">${esc(c)}</a>`).join(''));
    },
  };
}

// sem catálogo não há loja, mas o contato continua de pé
export function semCatalogo(onde, ajustes) {
  const lojas = ajustes?.lojas ?? [{ nome: 'Loja 1', whatsapp: '5519992583485' }, { nome: 'Loja 2', whatsapp: '5519981949070' }];
  onde.innerHTML = `<div class="parou"><h1>Não deu para carregar as peças</h1><p>Pode ser a internet. Tente de novo ou fale com a loja no WhatsApp.</p><div class="bts"><button class="bt" type="button">Tentar de novo</button>${lojas.map(l => `<a class="bt claro" ${fora} href="${esc(linkZap(l.whatsapp, 'Oi! Vim pelo site.'))}">WhatsApp ${esc(l.nome)}</a>`).join('')}</div></div>`;
  $('button', onde).onclick = () => location.reload();
}
