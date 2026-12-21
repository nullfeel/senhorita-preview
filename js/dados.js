// Único lugar que busca catálogo e ajustes. Na etapa do banco, só este arquivo muda.
// Internet pendurada conta como queda: passado o prazo, a página oferece tentar de novo.
const pega = async (nome, prazo) => {
  const r = await fetch(`/senhorita-preview/data/${nome}.json`, { cache: 'no-cache', signal: AbortSignal.timeout?.(prazo) });
  if (!r.ok) throw Error(`${nome}: ${r.status}`);
  return r.json();
};
export const carregarCatalogo = (prazo = 4000) => pega('catalogo', prazo);
export async function carregar() {
  const [catalogo, ajustes] = await Promise.all([carregarCatalogo(12000), pega('ajustes', 12000)]);
  return { catalogo, ajustes };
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
