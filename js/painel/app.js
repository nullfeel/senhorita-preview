// Painel da Senhorita. Cada parte é um endereço (#inicio, #pecas, #peca/<nome>, #vitrine, #loja, #lixeira): o voltar do celular funciona.
import { $, $$, loja, abrirLoja } from './comum.js';
import { apagarTeste } from '../demo.js';
import { aplicarCores } from '../dados.js';
import { telaPecas, telaPeca, telaLixeira, sairDoEditor } from './pecas.js';
import { telaVitrine } from './vitrine.js';
import { telaLoja } from './loja.js';
import { esgotada } from './regras.js';

const tela = $('#tela');

function telaInicio() {
  const ps = loja.catalogo.pecas.filter(p => !p.apagada), noSite = ps.filter(p => p.ativa !== false);
  const conta = [[noSite.length, noSite.length === 1 ? 'peça no site' : 'peças no site', '#pecas'], [noSite.filter(esgotada).length, 'esgotadas', '#pecas?ver=esgotadas'],
    [noSite.filter(p => p.de).length, 'em promoção', '#pecas?ver=promocao'], [ps.length - noSite.length, 'escondidas', '#pecas?ver=escondidas']];
  const faz = [['#peca/nova', 'Colocar peça nova', 'Foto, nome, preço, cores e tamanhos, em uma tela só.'], ['#pecas', 'Anotar uma venda', 'Na lista, toque em "Vendeu" e escolha a cor e o tamanho. O estoque desce sozinho.'],
    ['#pecas?ver=todas', 'Fazer promoção', 'Na lista, toque em "Promoção" e escreva o preço novo. O antigo aparece riscado.'], ['#vitrine', 'Trocar a abertura do site', 'A frase, o botão e a foto que aparecem primeiro.'],
    ['#loja', 'Lojas, frete e cores', 'Endereços, WhatsApp, valores do motoboy e as cores do site.']];
  tela.innerHTML = `<section class="ini-p"><h1>Olá! Este é o painel da sua loja.</h1><p class="sub">Tudo o que você muda aqui vai para o site. Comece pelo que precisar:</p>
<ul class="conta">${conta.map(([n, t, h]) => `<li><a href="${h}"><b>${n}</b>${t}</a></li>`).join('')}</ul>
<h2>O que você quer fazer?</h2><ul class="faz">${faz.map(([h, t, d], i) => `<li><a href="${h}"${i ? '' : ' class="forte"'}><b>${t}</b><span>${d}</span></a></li>`).join('')}</ul>
<div class="dica"><h2>Como funciona</h2><ol><li><b>Tudo salva na hora</b> e aparece no site. Errou? O aviso embaixo tem "Desfazer".</li><li><b>Peça apagada</b> fica 30 dias na lixeira antes de sumir de vez.</li><li><b>Estoque</b>: com 1 peça o site avisa que é a última; com 0, mostra esgotado.</li><li><b>Esconder</b> tira a peça do site sem apagar. Bom para peça que ainda vai chegar.</li><li><b>Para conferir</b>, toque em "Ver o site" no alto.</li></ol></div></section>`;
}

const TELAS = { inicio: telaInicio, pecas: telaPecas, peca: telaPeca, vitrine: telaVitrine, loja: telaLoja, lixeira: telaLixeira };
let atual = '';
async function rota() {
  const [cam, busca = ''] = location.hash.slice(1).split('?'), [nome, arg] = (cam || 'inicio').split(/\//); // em regex: a prévia reescreve '/senhorita-preview/' entre aspas
  if (!(await sairDoEditor(cam))) { history.replaceState(null, '', '#' + atual); return; }
  const f = TELAS[nome] ?? telaInicio;
  atual = location.hash.slice(1);
  $$('.abas a').forEach(a => a.toggleAttribute('aria-current', a.dataset.aba === ({ peca: 'pecas', lixeira: 'pecas' }[nome] ?? nome)));
  f(tela, decodeURIComponent(arg ?? ''), new URLSearchParams(busca));
  scrollTo({ top: 0, behavior: 'instant' }); tela.focus({ preventScroll: true });
}

try { await abrirLoja(); aplicarCores(loja.ajustes); }
catch { tela.innerHTML = '<div class="parou"><h1>Não deu para abrir o painel</h1><p>Pode ser a internet. Tente de novo.</p><button class="bt" type="button" onclick="location.reload()">Tentar de novo</button></div>'; throw new Error('sem dados'); }
addEventListener('hashchange', rota);
document.addEventListener('painel:mudou', () => { aplicarCores(loja.ajustes); rota(); });
document.addEventListener('click', async e => {
  if (!e.target.closest('[data-acao=recomecar]')) return;
  if (!confirm('Começar de novo? Tudo o que você mudou neste aparelho volta a ser como no começo.')) return;
  await apagarTeste(); location.hash = '#inicio'; location.reload();
});
await rota();
document.body.dataset.pronto = '';
