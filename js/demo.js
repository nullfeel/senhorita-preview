// Modo de teste: o que a dona muda no painel fica guardado neste aparelho (IndexedDB), e o site passa a ler daqui.
// Quando o banco entrar, este arquivo sai e o painel grava no banco.
const BANCO = 'senhorita-teste', VERSAO = 1;
let aberto;
const abrir = () => aberto ??= new Promise((ok, erro) => {
  const q = indexedDB.open(BANCO, VERSAO);
  q.onupgradeneeded = () => { q.result.createObjectStore('dados'); q.result.createObjectStore('fotos'); };
  q.onsuccess = () => ok(q.result); q.onerror = () => erro(q.error);
});
const pedir = async (loja, modo, faz) => { const db = await abrir(); return new Promise((ok, erro) => { const t = db.transaction(loja, modo), q = faz(t.objectStore(loja)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => erro(t.error); }); };

export const lerTeste = nome => pedir('dados', 'readonly', s => s.get(nome));
export const gravarTeste = (nome, valor) => pedir('dados', 'readwrite', s => s.put(valor, nome));
export const guardarFoto = (arq, blob) => pedir('fotos', 'readwrite', s => s.put(blob, arq));
export async function apagarTeste() { const db = await abrir(); db.close(); aberto = null; await new Promise(ok => { const q = indexedDB.deleteDatabase(BANCO); q.onsuccess = q.onerror = q.onblocked = ok; }); globalThis.senhoritaFotos = {}; }

// as fotos postadas no teste viram endereços que só este aparelho abre
export async function prepararFotos() {
  const fotos = globalThis.senhoritaFotos ??= {};
  const [chaves, blobs] = await Promise.all([pedir('fotos', 'readonly', s => s.getAllKeys()), pedir('fotos', 'readonly', s => s.getAll())]);
  chaves.forEach((k, i) => { fotos[k] ??= URL.createObjectURL(blobs[i]); });
  return fotos;
}
// existe teste salvo? sem IndexedDB (aba anônima antiga) o site segue com o catálogo normal
export async function emTeste() { try { return (await lerTeste('catalogo')) != null; } catch { return false; } }
