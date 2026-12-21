// A folha da sacola. Abre em #sacola, em qualquer página; o voltar do celular fecha.
import { $, $$, carregarCatalogo, anima } from './dados.js';
import { achar, real } from './catalogo.js';
import { esc, fotoUrl, caminho } from './pagina.js';
import { linkZap } from './zap.js';
import * as pedido from './pedido.js';
import { freteDe, menorFrete, buscarCep } from './frete.js';

// aba anônima ou armazenamento bloqueado: a sacola vai junto na própria aba, de página em página
const naAba = { ler() { try { return JSON.parse(window.name).senhorita ?? {}; } catch { return {}; } },
  getItem(k) { return this.ler()[k] ?? null; }, setItem(k, v) { window.name = JSON.stringify({ senhorita: { ...this.ler(), [k]: v } }); } };
const guarda = (() => { try { localStorage.setItem('senhorita.teste', '1'); localStorage.removeItem('senhorita.teste'); return localStorage; } catch { return naAba; } })();
const armazem = () => guarda, LOJA = 'senhorita.loja.v1';
const VALIDADE = 30000; // conferida há menos que isso, o WhatsApp abre direto

export function iniciarSacola({ catalogo, ajustes }) {
  let pecas = catalogo.pecas, itens = pedido.ler(armazem()), avisos = [], conferida = 0, enviado = false, erroCep = false;
  const f = { loja: Math.max(0, ajustes.lojas.findIndex(l => l.nome === armazem().getItem(LOJA))), entrega: 'retirar', cep: '', nome: '' };
  let lugar = { cep: null }; // o último CEP procurado: { cep, estado: 'buscando' | 'achou' | 'nao-existe' | 'falhou', nome, valor }
  const ds = document.createElement('dialog');
  ds.id = 'ds'; ds.setAttribute('aria-label', 'Sacola'); document.body.append(ds);

  const conta = () => itens.reduce((s, i) => s + i.qtd, 0);
  const salva = novos => { itens = novos; pedido.guardar(armazem(), itens); document.dispatchEvent(new CustomEvent('sacola:mudou', { detail: { quantidade: conta() } })); };
  const doCep = () => f.entrega === 'receber' && lugar.cep && lugar.cep === pedido.cepValido(f.cep) ? lugar : null;
  const link = () => linkZap(ajustes.lojas[f.loja].whatsapp, pedido.mensagem({ itens, pecas, loja: ajustes.lojas[f.loja], entrega: f.entrega, cep: pedido.cepValido(f.cep) ?? '', frete: doCep()?.valor ?? null, lugar: doCep()?.nome ?? '', nome: f.nome, origem: location.origin + '/senhorita-preview' }));

  function confere() {
    const r = pedido.conferir(itens, pecas);
    avisos = [...avisos, ...r.avisos]; salva(r.itens); return r.avisos.length; // o que já foi avisado continua na tela
  }
  async function atualiza() {
    try { pecas = (await carregarCatalogo()).pecas; conferida = Date.now(); return confere(); }
    catch { return 0; } // sem internet na conferência: a loja confirma na conversa
  }

  // procura o CEP assim que ele fica completo; a resposta entra sem redesenhar o campo, para o teclado do celular não fechar
  function procura() {
    const cep = pedido.cepValido(f.cep);
    if (!cep || (cep === lugar.cep && lugar.estado !== 'falhou')) return;
    const este = lugar = { cep, estado: 'buscando' };
    este.fim = buscarCep(cep).then(r => {
      if (typeof r === 'object' && r) Object.assign(este, { estado: 'achou', nome: [r.bairro, r.cidade].filter(Boolean).join(', '), valor: freteDe(ajustes.frete, r) });
      else este.estado = r ?? 'falhou';
      if (este === lugar) pinta();
    });
  }
  const textoFrete = () => {
    const l = doCep();
    return !l ? '' : { buscando: 'Calculando o frete…', 'nao-existe': 'Não achamos esse CEP. Confira os números.', falhou: 'Não deu para calcular agora. A loja combina o frete na conversa.',
      achou: l.valor != null ? `${l.nome}: motoboy por ${real(l.valor)}` : `${l.nome}: a loja combina o frete na conversa.` }[l.estado];
  };
  const contas = () => {
    const pecas = pedido.total(itens), v = doCep()?.valor;
    return v != null ? `<p class="soma">Peças ${real(pecas)} + frete ${real(v)}</p><p class="tot"><span>Total com o frete</span><b>${real(pecas + v)}</b></p>` : `<p class="tot"><span>Total das peças</span><b>${real(pecas)}</b></p>`;
  };
  const recado = () => `A loja confirma se a peça está disponível${doCep()?.valor != null || f.entrega === 'retirar' ? '' : ', o frete'} e o pagamento na conversa.`;
  function pinta() {
    if (!$('.fim6', ds)) return;
    const s = $('.frete', ds); if (s) { s.textContent = textoFrete(); $('.de-novo', ds).hidden = doCep()?.estado !== 'falhou'; }
    $('.contas', ds).innerHTML = contas(); $('.fim6 .bt', ds).href = link();
    const r = $('.fim6 small', ds); if (r) r.textContent = recado();
  }

  const linha = (i, n) => {
    const p = achar(pecas, i.slug), d = pedido.detalhe(i, p), ft = p.fotos[p.cores.find(c => c.nome === i.cor)?.foto ?? p.capa], nome = esc(p.nome);
    return `<li class="it"><a href="${caminho(p)}" tabindex="-1" aria-hidden="true"><img src="${fotoUrl(ft)}" alt=""></a><div><b>${nome}</b>${d ? `<span>${esc(d[0].toUpperCase() + d.slice(1))}</span>` : ''}<span class="pr">${real(i.preco * i.qtd)}</span><div class="mx"><button type="button" data-menos="${n}" aria-label="Tirar uma ${nome}">−</button><output aria-live="polite">${i.qtd}</output><button type="button" data-mais="${n}" aria-label="Pôr mais uma ${nome}"${i.qtd >= pedido.limite(p, i.cor, i.tam) ? ' disabled' : ''}>+</button><button type="button" class="link" data-tira="${n}" aria-label="Tirar ${nome} da sacola">Tirar</button></div></div></li>`;
  };
  const radio = (nome, v, marcado, t, sub = '') => `<label><input type="radio" name="${nome}" value="${v}"${marcado ? ' checked' : ''}><span>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></label>`;

  function desenha(foco) {
    const at = document.activeElement, cursor = foco && ds.contains(at) && `#${at.id}` === foco ? [at.selectionStart, at.selectionEnd] : null;
    const rolagem = $('.corpo', ds)?.scrollTop ?? 0;
    const lista = avisos.length ? `<ul class="avisos" role="alert">${avisos.map(a => `<li>${esc(a.texto)}</li>`).join('')}</ul>` : '';
    ds.innerHTML = `<button type="button" class="x">Fechar</button><div class="sac"><h2>Sua sacola</h2>${itens.length ? `<div class="corpo">${lista}<ul>${itens.map(linha).join('')}</ul>
<fieldset class="esc"><legend>Qual loja vai te atender?</legend>${ajustes.lojas.map((l, n) => radio('lj', n, n === f.loja, l.nome, l.endereco)).join('')}</fieldset>
<fieldset class="esc"><legend>Como quer receber?</legend>${radio('md', 'retirar', f.entrega === 'retirar', 'Vou retirar na loja')}${radio('md', 'receber', f.entrega === 'receber', 'Receber em casa', menorFrete(ajustes.frete) === null ? 'O frete é combinado na conversa' : `Motoboy a partir de ${real(menorFrete(ajustes.frete))}`)}</fieldset>
${f.entrega === 'receber' ? `<div class="campo"><label for="cep">CEP de entrega</label><input id="cep" inputmode="numeric" autocomplete="postal-code" maxlength="10" placeholder="00000-000" value="${esc(f.cep)}"${erroCep ? ' aria-invalid="true" aria-describedby="cep-erro"' : ''}>${erroCep ? '<p class="erro" id="cep-erro">Escreva o CEP com 8 números.</p>' : ''}<p class="frete" role="status">${esc(textoFrete())}</p><button type="button" class="link de-novo"${doCep()?.estado === 'falhou' ? '' : ' hidden'}>Tentar de novo</button></div>` : ''}
<div class="campo"><label for="nome">Seu nome</label><input id="nome" autocomplete="name" maxlength="80" value="${esc(f.nome)}"></div></div>
<div class="fim6"><div class="contas">${contas()}</div><a class="bt" target="_blank" rel="noopener" href="${esc(link())}">Mandar no WhatsApp</a>${enviado ? '<button type="button" class="link esvazia">Já mandei, esvaziar a sacola</button>' : `<small>${recado()}</small>`}</div>`
      : `<div class="corpo vazia">${lista}<p>Ainda não tem nada aqui.</p><a class="bt" href="/senhorita-preview/produtos/">Ver as peças</a></div>`}</div>`;
    if ($('.corpo', ds)) $('.corpo', ds).scrollTop = avisos.length && foco === '.avisos' ? 0 : rolagem;
    if (foco) (($(foco, ds) && !$(foco, ds).disabled ? $(foco, ds) : null) ?? $('.x', ds)).focus({ preventScroll: foco === '.x' });
    if (cursor) $(foco, ds)?.setSelectionRange(...cursor);
  }

  // a peça saiu: o que estava embaixo sobe até o lugar dela, em vez de pular
  function sobe(n, tira) {
    const blocos = () => $$('.it,.esc,.campo', ds), antes = blocos().filter((_, i) => i !== n).map(b => b.getBoundingClientRect().top);
    tira();
    blocos().forEach((b, i) => { const dy = antes[i] - b.getBoundingClientRect().top; if (i >= n && dy) anima(b, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 340 }); });
  }
  ds.addEventListener('click', e => {
    const t = e.target.closest('button,a'), d = t?.dataset;
    if (e.target === ds || t?.matches('.x')) return fecha();
    if (!t) return;
    const mexe = (n, q, foco) => { avisos = []; enviado = false; salva(pedido.mudarQtd(itens, n, q, achar(pecas, itens[n].slug))); desenha(foco); };
    if (d.menos) {
      const q = itens[d.menos].qtd - 1, vai = () => mexe(+d.menos, q, `[data-menos="${d.menos}"]`);
      if (q) vai(); else sobe(+d.menos, vai);
    }
    else if (d.mais) mexe(+d.mais, itens[d.mais].qtd + 1, `[data-mais="${d.mais}"]`);
    else if (d.tira) sobe(+d.tira, () => mexe(+d.tira, 0, '.x'));
    else if (t.matches('.de-novo')) { $('#cep', ds).focus(); procura(); pinta(); }
    else if (t.matches('.esvazia')) { enviado = false; salva([]); desenha('.x'); }
    else if (t.closest('.fim6')) envia(e);
  });
  let indo = false;
  async function envia(e) {
    if (f.entrega === 'receber' && !pedido.cepValido(f.cep)) { e.preventDefault(); erroCep = true; return desenha('#cep'); }
    const espera = doCep()?.estado === 'buscando' ? lugar.fim : null;
    if (!espera && Date.now() - conferida < VALIDADE) { enviado = true; avisos = []; return setTimeout(desenha, 400); }
    e.preventDefault();
    if (indo) return;
    indo = true; $('.fim6 .bt', ds).textContent = 'Conferindo…';
    const [mudou] = await Promise.all([atualiza(), espera]); indo = false;
    if (!ds.open) return;
    if (mudou) return desenha('.avisos');
    enviado = true; desenha(); location.href = link(); // depois da espera, abrir outra aba seria bloqueado
  }
  ds.addEventListener('change', e => {
    if (e.target.name === 'lj') { f.loja = +e.target.value; try { armazem().setItem(LOJA, ajustes.lojas[f.loja].nome); } catch { /* fica só nesta página */ } desenha(`[name=lj][value="${f.loja}"]`); }
    if (e.target.name === 'md') { f.entrega = e.target.value; erroCep = false; desenha(`[name=md][value="${f.entrega}"]`); anima($('#cep', ds)?.parentElement, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 320 }); }
  });
  ds.addEventListener('input', e => {
    if (e.target.id !== 'cep' && e.target.id !== 'nome') return;
    f[e.target.id] = e.target.value;
    if (e.target.id === 'cep' && erroCep && pedido.cepValido(f.cep)) { erroCep = false; e.target.removeAttribute('aria-invalid'); $('#cep-erro', ds)?.remove(); }
    if (e.target.id === 'cep') procura();
    pinta();
  });

  // o endereço diz se a sacola está aberta
  let veioDaqui = false;
  const fecha = () => { if (veioDaqui) history.back(); else { history.replaceState(null, '', location.pathname + location.search); rota(); } };
  async function rota() {
    if (location.hash !== '#sacola') { if (ds.open) ds.close(); return; }
    if (ds.open) return;
    avisos = []; confere(); desenha(); ds.showModal();
    if (await atualiza() && ds.open) desenha(ds.contains(document.activeElement) && document.activeElement.matches('input') ? `#${document.activeElement.id}` : undefined);
  }
  addEventListener('hashchange', () => { veioDaqui = location.hash === '#sacola'; rota(); });
  ds.addEventListener('cancel', e => { e.preventDefault(); fecha(); });
  const rele = () => { itens = pedido.ler(armazem()); salva(itens); if (ds.open) { confere(); desenha(); } };
  addEventListener('storage', e => { if (e.key !== LOJA) rele(); }); addEventListener('pageshow', e => { if (e.persisted) rele(); });
  salva(itens); rota();

  return {
    por(item) { salva(pedido.por(itens, item, achar(pecas, item.slug))); enviado = false; document.dispatchEvent(new Event('sacola:entrou')); },
    tem: (slug, cor, tam) => itens.some(i => i.slug === slug && i.cor === cor && i.tam === tam),
    abrir() { location.hash = 'sacola'; },
  };
}
