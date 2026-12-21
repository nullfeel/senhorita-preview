// O que as partes do painel dividem: os dados da loja, o salvar, o aviso de "salvo" e as fotos.
import { carregarTudo } from '../dados.js';
import { gravarTeste, guardarFoto, prepararFotos } from '../demo.js';
import { limparLixeira } from './regras.js';
export { esc, fotoUrl } from '../pagina.js';
export { real } from '../catalogo.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const loja = { catalogo: null, ajustes: null };

export async function abrirLoja() {
  const d = await carregarTudo();
  await prepararFotos().catch(() => {});
  d.catalogo.pecas = limparLixeira(d.catalogo.pecas);
  Object.assign(loja, d);
}

// grava e avisa; "Desfazer" volta ao que era antes desta mudança
let anterior = null;
export async function salvar(texto = 'Salvo. Já aparece no site deste aparelho.', { desfazer = true } = {}) {
  const antes = anterior;
  await gravarTeste('catalogo', loja.catalogo); await gravarTeste('ajustes', loja.ajustes);
  anterior = null;
  aviso(texto, desfazer && antes ? async () => { Object.assign(loja, antes); await gravarTeste('catalogo', loja.catalogo); await gravarTeste('ajustes', loja.ajustes); aviso('Desfeito.'); document.dispatchEvent(new Event('painel:mudou')); } : null);
}
// guarda uma cópia antes de mexer, para o Desfazer
export const antesDeMexer = () => { anterior = structuredClone({ catalogo: loja.catalogo, ajustes: loja.ajustes }); };

let tempo;
export function aviso(texto, desfazer) {
  const a = $('.aviso-p');
  a.innerHTML = `<p>${texto}</p>${desfazer ? '<button type="button" class="link">Desfazer</button>' : ''}`;
  a.classList.add('vivo');
  if (desfazer) $('button', a).onclick = () => { a.classList.remove('vivo'); desfazer(); };
  clearTimeout(tempo); tempo = setTimeout(() => a.classList.remove('vivo'), desfazer ? 7000 : 3500);
}

// a foto é reduzida no aparelho antes de guardar: sobe rápido e não enche a memória
export async function guardarFotos(arquivos) {
  const fotos = [];
  for (const f of arquivos) {
    if (!f.type.startsWith('image/')) continue;
    const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => null);
    if (!bmp) continue;
    const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    let b = await new Promise(r => c.toBlob(r, 'image/webp', .82));
    if (!b || b.type !== 'image/webp') b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); // o Safari não grava webp
    const arq = `teste-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.${b.type === 'image/webp' ? 'webp' : 'jpg'}`;
    await guardarFoto(arq, b); globalThis.senhoritaFotos[arq] = URL.createObjectURL(b);
    fotos.push({ arq, foco: '50% 50%' });
  }
  return fotos;
}

// ajuda curta embaixo do título de cada campo
export const ajuda = t => `<p class="ajuda">${t}</p>`;
export const escolha = (atr, valor, marcado, texto, extra = '') => `<button type="button" class="ch" ${atr}="${valor}" aria-pressed="${marcado}"${extra}>${texto}</button>`;
export const ICONE = {
  mais: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  sobe: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
  desce: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  volta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
};
