// Vitrine: o que aparece primeiro no início do site.
import { $, loja, salvar, antesDeMexer, aviso, guardarFotos, esc, fotoUrl, real, ajuda, ICONE } from './comum.js';
import { CATEGORIAS, temPeca } from '../catalogo.js';
import { mover } from './regras.js';

const FRASE = 'Vista o que acabou de chegar', BOTAO = 'Ver as peças';
const noSite = () => loja.catalogo.pecas.filter(p => !p.apagada && p.ativa !== false);
const acha = s => loja.catalogo.pecas.find(p => p.slug === s);

export function telaVitrine(tela) {
  const a = loja.ajustes, ab = a.abertura ?? {};
  const fotoAb = ab.foto ? fotoUrl(ab.foto) : '/senhorita-preview/img/abertura/cel.webp';
  const novas = a.novidades.filter(s => acha(s) && !acha(s).apagada), fora = noSite().filter(p => !novas.includes(p.slug) && temPeca(p));
  const promos = noSite().filter(p => p.de), ordem = [...promos].sort((x, y) => ((a.ofertas.indexOf(x.slug) + 1) || 99) - ((a.ofertas.indexOf(y.slug) + 1) || 99));
  const item = (p, i, n, grupo) => `<li><img src="${fotoUrl(p.fotos[p.capa])}" alt="" loading="lazy"><span><b>${esc(p.nome)}</b><small>${real(p.preco)}${p.ativa === false ? ' · escondida' : !temPeca(p) ? ' · esgotada, não aparece' : ''}</small></span>
<div class="ord"><button type="button" class="ic" data-g="${grupo}" data-m="${i}" data-para="${i - 1}" aria-label="Subir ${esc(p.nome)}"${i ? '' : ' disabled'}>${ICONE.sobe}</button><button type="button" class="ic" data-g="${grupo}" data-m="${i}" data-para="${i + 1}" aria-label="Descer ${esc(p.nome)}"${i < n - 1 ? '' : ' disabled'}>${ICONE.desce}</button>${grupo === 'novas' ? `<button type="button" class="ic" data-tira="${i}" aria-label="Tirar ${esc(p.nome)} de Chegou na loja">${ICONE.x}</button>` : ''}</div></li>`;
  tela.innerHTML = `<section class="vit"><h1>Vitrine</h1>${ajuda('O que a cliente vê primeiro ao abrir o site.')}
<form class="cp" id="abertura"><h2>Abertura</h2>${ajuda('A primeira tela do site. Frase curta funciona melhor.')}
<div class="ab-ver"><img src="${fotoAb}" alt="Foto da abertura agora"><div><p class="ab-frase">${esc(ab.frase || FRASE)}</p><span class="ab-bt">${esc(ab.botao || BOTAO)}</span></div></div>
<label>Frase<input name="frase" maxlength="60" value="${esc(ab.frase || FRASE)}"></label>
<label>Texto do botão<input name="botao" maxlength="24" value="${esc(ab.botao || BOTAO)}"></label>
<label class="bt claro arq">Trocar a foto<input type="file" accept="image/*" class="so" name="foto"></label>
${ajuda('Foto de detalhe fica mais bonita que foto de peça inteira: a frase vai por cima, em letra branca.')}
<div class="lin"><button class="bt">Salvar abertura</button>${ab.frase || ab.foto || ab.botao ? '<button type="button" class="link" data-f="ab-volta">Voltar à original</button>' : ''}</div></form>
<div class="cp"><h2>Chegou na loja</h2>${ajuda('As peças do começo do site, nesta ordem. Peça esgotada não aparece.')}
<ol class="ordem">${novas.map((s, i) => item(acha(s), i, novas.length, 'novas')).join('')}</ol>
${fora.length ? `<div class="lin"><label class="cresce">Pôr outra peça<select id="pondo"><option value="">Escolha a peça</option>${fora.map(p => `<option value="${esc(p.slug)}">${esc(p.nome)}</option>`).join('')}</select></label><button type="button" class="bt claro" data-f="poe">Pôr</button></div>` : ''}</div>
<div class="cp"><h2>Baixou de preço</h2>${ajuda('Aparecem aqui as peças em promoção, nesta ordem. Para pôr uma peça em promoção, use o botão "Promoção" na lista de peças.')}
${ordem.length ? `<ol class="ordem">${ordem.map((p, i) => item(p, i, ordem.length, 'ofertas')).join('')}</ol>` : '<p class="vazio">Nenhuma peça em promoção agora.</p>'}</div>
<div class="cp"><h2>Foto de cada tipo</h2>${ajuda('As fotos grandes de "O que você procura?". Escolha uma peça de cada tipo.')}
<div class="tipos-p">${CATEGORIAS.map(c => { const ps = noSite().filter(p => p.categoria === c), t = a.tipos.find(t => t.categoria === c); if (!ps.length) return ''; const p = (t && acha(t.slug)) || ps[0];
    return `<div class="tp"><img src="${fotoUrl(p.fotos[t?.slug === p.slug ? t.foto : p.capa] ?? p.fotos[0])}" alt=""><label>${esc(c)}<select data-tipo="${esc(c)}">${ps.map(x => `<option value="${esc(x.slug)}"${x === p ? ' selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></label></div>`; }).join('')}</div></div></section>`;

  let fotoNova = null;
  const f = $('#abertura', tela);
  f.addEventListener('input', () => { $('.ab-frase', f).textContent = f.frase.value || FRASE; $('.ab-bt', f).textContent = f.botao.value || BOTAO; });
  f.foto.addEventListener('change', async () => { [fotoNova] = await guardarFotos(f.foto.files); if (fotoNova) $('.ab-ver img', f).src = fotoUrl(fotoNova); else aviso('Não deu para abrir essa foto. Tente outra.'); });
  f.addEventListener('submit', async e => {
    e.preventDefault(); antesDeMexer();
    const frase = f.frase.value.trim(), botao = f.botao.value.trim();
    loja.ajustes = { ...a, abertura: { ...ab, frase: frase && frase !== FRASE ? frase : '', botao: botao && botao !== BOTAO ? botao : '', ...(fotoNova ? { foto: fotoNova } : {}) } };
    await salvar('Abertura salva.'); telaVitrine(tela);
  });
  const sec = $('.vit', tela);
  sec.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.type === 'submit') return;
    const d = b.dataset; let foco;
    antesDeMexer();
    if (d.f === 'ab-volta') loja.ajustes = { ...loja.ajustes, abertura: {} };
    else if (d.f === 'poe') { const s = $('#pondo', tela).value; if (!s) return $('#pondo', tela).focus(); loja.ajustes = { ...loja.ajustes, novidades: [...novas, s] }; foco = '#pondo'; }
    else if (d.tira) { loja.ajustes = { ...loja.ajustes, novidades: novas.filter((_, i) => i !== +d.tira) }; }
    else if (d.m) {
      const lista = d.g === 'novas' ? novas : ordem.map(p => p.slug), nova = mover(lista, +d.m, +d.para);
      loja.ajustes = { ...loja.ajustes, [d.g === 'novas' ? 'novidades' : 'ofertas']: nova };
      foco = `[data-g="${d.g}"][data-m="${d.para}"][data-para="${+d.para + (+d.para < +d.m ? -1 : 1)}"]`;
    } else return;
    telaVitrine(tela); if (foco) ($(foco, tela) ?? $(`[data-g="${d.g}"][data-m="${d.para}"]`, tela))?.focus();
    await salvar('Vitrine salva.');
  });
  sec.addEventListener('change', async e => {
    const c = e.target.dataset.tipo; if (!c) return;
    const p = acha(e.target.value); antesDeMexer();
    loja.ajustes = { ...loja.ajustes, tipos: [...loja.ajustes.tipos.filter(t => t.categoria !== c), { categoria: c, slug: p.slug, foto: p.capa }] };
    e.target.closest('.tp').querySelector('img').src = fotoUrl(p.fotos[p.capa]);
    await salvar(`Foto de ${esc(c)} trocada.`);
  });
}
