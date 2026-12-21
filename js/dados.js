// Único lugar que busca catálogo e ajustes. Na etapa do banco, só este arquivo muda.
// Com o modo de teste do painel em uso, o que a dona salvou no aparelho vale no lugar dos arquivos.
import { lerTeste, prepararFotos } from './demo.js';
import { paraOSite } from './catalogo.js';

// Internet pendurada conta como queda: passado o prazo, a página oferece tentar de novo.
const doTeste = async nome => { try { const d = await lerTeste(nome); if (d) await prepararFotos(); return d; } catch { return undefined; } };
const pega = async (nome, prazo) => {
  const t = await doTeste(nome); if (t) return structuredClone(t);
  const r = await fetch(`/senhorita-preview/data/${nome}.json`, { cache: 'no-cache', signal: AbortSignal.timeout?.(prazo) });
  if (!r.ok) throw Error(`${nome}: ${r.status}`);
  return r.json();
};
// o painel vê tudo; o site, só o que está à mostra
export const carregarTudo = (prazo = 12000) => Promise.all([pega('catalogo', prazo), pega('ajustes', prazo)]).then(([catalogo, ajustes]) => ({ catalogo, ajustes }));
export const carregarCatalogo = async (prazo = 4000) => paraOSite(await pega('catalogo', prazo));
export async function carregar() {
  const [catalogo, ajustes] = await Promise.all([carregarCatalogo(12000), pega('ajustes', 12000)]);
  aplicarCores(ajustes);
  return { catalogo, ajustes, teste: !!globalThis.senhoritaFotos };
}
// as cores que a dona escolheu no painel valem por cima das do base.css
export function aplicarCores(ajustes) {
  const c = ajustes?.cores; if (!c?.faixa) return;
  for (const [k, v] of Object.entries(c)) if (k !== 'nome') document.documentElement.style.setProperty(`--${k}`, v);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', c.faixa);
}
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const parado = matchMedia('(prefers-reduced-motion:reduce)').matches;
// leva a página a um ponto e confirma quando letras e fotos assentam, a não ser que a pessoa já tenha mexido
export function assenta(vai) {
  let mexeu = false; for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, () => { mexeu = true; }, { once: true, passive: true });
  const de = () => { if (!mexeu) vai(); };
  de(); document.fonts.ready.then(de); if (document.readyState !== 'complete') addEventListener('load', () => setTimeout(de), { once: true });
}
// movimento calmo, de desaceleração longa, feito pelo próprio navegador; quem desligou as animações no aparelho não vê nenhum
export const anima = (e, quadros, tempo) => { if (e && !parado) return e.animate?.(quadros, { easing: 'cubic-bezier(.25,.75,.3,1)', ...tempo }); };
// a foto pronta para aparecer, ou o prazo vencido: movimento antes dela ninguém vê
export const pronta = (img, prazo = 1200) => Promise.race([img.decode().catch(() => {}), new Promise(r => setTimeout(r, prazo))]);
export const suave = parado ? 'instant' : 'smooth';
