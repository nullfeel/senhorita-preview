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

// só o CEP sai do site. Devolve o lugar, 'nao-existe', ou null quando a busca não respondeu
export async function buscarCep(cep, busca = fetch) {
  try {
    const r = await busca(`https://viacep.com.br/ws/${cep.replace(/\D/g, '')}/json/`, { signal: AbortSignal.timeout?.(5000), referrerPolicy: 'no-referrer' });
    if (!r.ok) return null;
    const d = await r.json();
    return d.erro ? 'nao-existe' : d.localidade ? { bairro: d.bairro ?? '', cidade: d.localidade, uf: d.uf } : null;
  } catch { return null; }
}
