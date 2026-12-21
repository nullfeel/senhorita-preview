// Loja: endereços e WhatsApp, frete do motoboy, cores do site, trocas e contato.
import { $, $$, loja, salvar, antesDeMexer, esc, real, ajuda, ICONE } from './comum.js';
import { aplicarCores } from '../dados.js';
import { PALETAS, paletaPropria, coresDoSite, lerPreco, mostrarPreco } from './regras.js';

const fone = w => String(w ?? '').replace(/^55(\d\d)(\d{4,5})(\d{4})$/, '($1) $2-$3');
const lerFone = t => { const n = String(t).replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''); return /^\d{10,11}$/.test(n) ? `55${n}` : null; };

export function telaLoja(tela) {
  const a = loja.ajustes, cores = coresDoSite(a), frete = a.frete ?? { uf: 'SP', motoboy: [] };
  const amostra = p => `<span class="amostra" aria-hidden="true"><i style="--c:${p.faixa}"></i><i style="--c:${p.acao}"></i><i style="--c:${p.suave}"></i></span>`;
  tela.innerHTML = `<section class="lj-p"><h1>Loja</h1>${ajuda('Informações da loja que aparecem no site e no pedido do WhatsApp.')}
<form class="cp" id="lojas"><h2>Lojas</h2>${ajuda('O pedido vai para o WhatsApp da loja que a cliente escolher.')}
${a.lojas.map((l, i) => `<fieldset><legend>${esc(l.nome)}</legend><label>Nome<input name="nome${i}" maxlength="30" value="${esc(l.nome)}"></label><label>Endereço<input name="end${i}" maxlength="90" value="${esc(l.endereco)}"></label><label>WhatsApp<input name="zap${i}" inputmode="tel" value="${esc(fone(l.whatsapp))}" placeholder="(19) 99999-9999"></label></fieldset>`).join('')}
<p class="erro" role="alert"></p><button class="bt">Salvar lojas</button></form>
<form class="cp" id="frete"><h2>Frete do motoboy</h2>${ajuda('A cliente põe o CEP na sacola e vê o valor. Deixe o bairro em branco para valer na cidade toda; bairro escrito ganha da cidade. Lugar fora da lista fica "a combinar".')}
<table class="fr"><thead><tr><th scope="col">Cidade</th><th scope="col">Bairro <small>(opcional)</small></th><th scope="col">Valor</th><th><span class="so">Tirar</span></th></tr></thead><tbody>${frete.motoboy.map((l, i) => linhaFrete(l, i)).join('')}</tbody></table>
<button type="button" class="link" data-f="mais-frete">${ICONE.mais}Pôr outro lugar</button>
<p class="erro" role="alert"></p><button class="bt">Salvar frete</button></form>
<div class="cp" id="cores"><h2>Cores do site</h2>${ajuda('Toque em uma paleta: o site muda na hora. Dá para voltar quando quiser.')}
<div class="paletas">${Object.entries(PALETAS).map(([k, p]) => `<button type="button" class="paleta" data-paleta="${k}" aria-pressed="${cores.nome === p.nome}">${amostra(p)}<span>${p.nome}</span></button>`).join('')}</div>
<details${cores.nome === 'Minhas cores' ? ' open' : ''}><summary>Escolher minhas cores</summary>${ajuda('Se a cor deixar a letra difícil de ler, o painel avisa e não usa.')}
<div class="lin"><label>Fundo das faixas<input type="color" id="c-faixa" value="${cores.faixa}"></label><label>Botões<input type="color" id="c-botao" value="${cores.acao}"></label><button type="button" class="bt claro" data-f="minhas">Usar estas cores</button></div><p class="erro" role="alert"></p></details></div>
<form class="cp" id="trocas"><h2><label for="tx-trocas">Trocas e devoluções</label></h2>${ajuda('Aparece em uma página própria, com link no rodapé. Em branco, a página não aparece.')}
<textarea id="tx-trocas" rows="5" placeholder="Ex.: Trocas em até 7 dias com etiqueta.">${esc(a.trocas ?? '')}</textarea><button class="bt">Salvar texto</button></form>
<form class="cp" id="contato"><h2>Contato no rodapé</h2>
<label>Instagram<input name="instagram" value="${esc(a.instagram ?? '')}"></label><label>E-mail<input name="email" type="email" value="${esc(a.email ?? '')}"></label><button class="bt">Salvar contato</button></form>
<div class="cp"><h2>Cópia de segurança</h2>${ajuda('Baixa um arquivo com todas as peças e ajustes. Bom de guardar de vez em quando.')}<button type="button" class="bt claro" data-f="copia">Baixar cópia</button></div></section>`;

  const sec = $('.lj-p', tela);
  const erro = (f, t) => { $('.erro', f).textContent = t; };
  $('#lojas', sec).addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target;
    const lojas = a.lojas.map((l, i) => ({ ...l, nome: f[`nome${i}`].value.trim() || l.nome, endereco: f[`end${i}`].value.trim(), whatsapp: lerFone(f[`zap${i}`].value) }));
    const ruim = lojas.find(l => !l.whatsapp); if (ruim) return erro(f, `Confira o WhatsApp da ${ruim.nome}: DDD e número, como (19) 99999-9999.`);
    erro(f, ''); antesDeMexer(); loja.ajustes = { ...loja.ajustes, lojas }; await salvar('Lojas salvas.');
  });
  const fr = $('#frete', sec);
  fr.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.f === 'mais-frete') { $('tbody', fr).insertAdjacentHTML('beforeend', linhaFrete({ cidade: '', bairro: '', valor: null }, $$('tbody tr', fr).length)); $('tbody tr:last-child input', fr).focus(); }
    if (b.dataset.tiraFrete != null) { b.closest('tr').remove(); $('[data-f=mais-frete]', fr).focus(); }
  });
  fr.addEventListener('submit', async e => {
    e.preventDefault();
    const linhas = $$('tbody tr', fr).map(tr => ({ cidade: $('[name=cidade]', tr).value.trim(), bairro: $('[name=bairro]', tr).value.trim(), valor: lerPreco($('[name=valor]', tr).value) })).filter(l => l.cidade || l.bairro || l.valor != null);
    const ruim = linhas.findIndex(l => !l.cidade || l.valor == null);
    if (ruim >= 0) return erro(fr, `Na linha ${ruim + 1}, falta ${linhas[ruim].cidade ? 'o valor (só o número, como 15,00)' : 'a cidade'}.`);
    erro(fr, ''); antesDeMexer();
    loja.ajustes = { ...loja.ajustes, frete: { ...frete, motoboy: linhas.map(l => ({ cidade: l.cidade, ...(l.bairro ? { bairro: l.bairro } : {}), valor: l.valor })) } };
    await salvar(`Frete salvo. ${linhas.length} ${linhas.length === 1 ? 'lugar' : 'lugares'} com valor.`);
  });
  sec.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.paleta) { antesDeMexer(); usarCores({ ...PALETAS[b.dataset.paleta] }, tela, `[data-paleta=${b.dataset.paleta}]`); await salvar(`Cores do site: ${PALETAS[b.dataset.paleta].nome}.`); }
    if (b.dataset.f === 'minhas') {
      const p = paletaPropria($('#c-faixa', sec).value, $('#c-botao', sec).value), caixa = b.closest('details');
      if (p.erro) return erro(caixa, p.erro);
      antesDeMexer(); usarCores(p, tela, '[data-f=minhas]'); await salvar('Suas cores estão no site.');
    }
    if (b.dataset.f === 'copia') {
      const u = URL.createObjectURL(new Blob([JSON.stringify({ catalogo: loja.catalogo, ajustes: loja.ajustes }, null, 1)], { type: 'application/json' }));
      Object.assign(document.createElement('a'), { href: u, download: `senhorita-copia-${new Date().toISOString().slice(0, 10)}.json` }).click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    }
  });
  $('#trocas', sec).addEventListener('submit', async e => { e.preventDefault(); antesDeMexer(); loja.ajustes = { ...loja.ajustes, trocas: $('#tx-trocas', sec).value.trim() }; await salvar(loja.ajustes.trocas ? 'Texto de trocas salvo.' : 'Texto apagado: a página de trocas saiu do site.'); });
  $('#contato', sec).addEventListener('submit', async e => { e.preventDefault(); const f = e.target; antesDeMexer(); loja.ajustes = { ...loja.ajustes, instagram: f.instagram.value.trim(), email: f.email.value.trim() }; await salvar('Contato salvo.'); });
}
const linhaFrete = (l, i) => `<tr><td><input name="cidade" aria-label="Cidade, linha ${i + 1}" value="${esc(l.cidade)}" placeholder="Hortolândia"></td><td><input name="bairro" aria-label="Bairro, linha ${i + 1}" value="${esc(l.bairro ?? '')}" placeholder="Cidade toda"></td><td><div class="rs"><span aria-hidden="true">R$</span><input name="valor" inputmode="decimal" aria-label="Valor, linha ${i + 1}" value="${esc(mostrarPreco(l.valor))}"></div></td><td><button type="button" class="ic" data-tira-frete aria-label="Tirar linha ${i + 1}">${ICONE.x}</button></td></tr>`;
function usarCores(p, tela, foco) {
  loja.ajustes = { ...loja.ajustes, cores: p }; aplicarCores(loja.ajustes);
  telaLoja(tela); $(foco, tela)?.focus();
}
export { real };
