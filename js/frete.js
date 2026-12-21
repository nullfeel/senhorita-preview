// Frete do motoboy pelo CEP. A tabela mora em data/ajustes.json, em centavos; o que não está nela fica a combinar.
// Dentro da mesma cidade, a linha com bairro ganha da linha da cidade inteira.
const limpo = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

export function freteDe(tabela, lugar) {
  if (!tabela || !lugar || limpo(lugar.uf) !== limpo(tabela.uf)) return null;
  const daCidade = tabela.motoboy.filter(l => limpo(l.cidade) === limpo(lugar.cidade)), bairro = limpo(lugar.bairro);
  const comBairro = daCidade.filter(l => l.bairro);
  if (!bairro && comBairro.length) return null; // CEP geral de uma cidade com mais de um preço
  // "Jardim Amanda" vale para "Jardim Amanda I" e "Jardim Amanda II"
  const linha = comBairro.find(l => `${bairro} `.startsWith(`${limpo(l.bairro)} `)) ?? daCidade.find(l => !l.bairro);
  return linha?.valor ?? null;
}
export const menorFrete = tabela => tabela?.motoboy.length ? Math.min(...tabela.motoboy.map(l => l.valor)) : null;

// Só o CEP sai do site. O segundo serviço entra se o primeiro falhar ou demorar, e vale a primeira resposta.
// Devolve o lugar, 'nao-existe', ou null quando nenhum dos dois respondeu.
const SERVICOS = ['https://viacep.com.br/ws/{}/json/', 'https://opencep.com/v1/{}'];
async function pergunta(url, busca) {
  const r = await busca(url, { signal: AbortSignal.timeout?.(7000), referrerPolicy: 'no-referrer' });
  if (r.status === 404) return 'nao-existe';
  if (!r.ok) throw Error(`CEP: ${r.status}`);
  const d = await r.json();
  if (d.erro) return 'nao-existe';
  if (!d.localidade) throw Error('CEP: resposta sem cidade');
  return { bairro: d.bairro ?? '', cidade: d.localidade, uf: d.uf };
}
export async function buscarCep(cep, busca = (...a) => fetch(...a), espera = 1500) {
  const [um, dois] = SERVICOS.map(s => s.replace('{}', cep.replace(/\D/g, '')));
  const primeiro = pergunta(um, busca);
  const cedo = await Promise.race([primeiro.catch(() => null), new Promise(r => setTimeout(r, espera, null))]);
  return cedo ?? Promise.any([primeiro, pergunta(dois, busca)]).catch(() => null);
}
