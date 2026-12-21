import { real, temPeca, resumoTamanhos, ehUltima, coresVivas, fotoDaCor } from './catalogo.js';
import { esc, caminho, fotoUrl } from './pagina.js';

export function bolinhas(peca, tons) {
  const c = coresVivas(peca);
  return c.length ? `<span class="pts" role="img" aria-label="Cores: ${esc(c.join(', '))}">${c.map(n => `<i style="--c:${esc(tons[n] ?? '#ccc')}"></i>`).join('')}</span>` : '';
}
// com cor ou tamanho filtrado, a foto é a daquela cor e a página abre já na escolha
export function cartao(peca, tons, { cor = '', tamanho = '' } = {}) {
  const q = new URLSearchParams(); if (cor) q.set('cor', cor); if (peca.tamanhos.includes(tamanho)) q.set('tamanho', tamanho);
  const i = (cor ? fotoDaCor(peca, cor) : null) ?? peca.capa;
  const f = peca.fotos[i], f2 = peca.fotos[i + 1] ?? peca.fotos[i - 1], ok = temPeca(peca);
  const img = (x, c = '') => `<img${c} src="${fotoUrl(x)}" alt="" loading="lazy" width="900" height="1200" style="object-position:${esc(x.foco)}">`;
  const selo = !ok ? '<em>Esgotada</em>' : ehUltima(peca) ? '<em>Última peça</em>' : '';
  return `<a class="card${ok ? '' : ' acabou'}" href="${caminho(peca)}${String(q) ? `?${esc(q)}` : ''}"><span class="quadro">${img(f)}${f2 ? img(f2, ' class="v2"') : ''}</span>${selo}<span class="leg"><span class="nome">${esc(peca.nome)}</span><span>${real(peca.preco)}${peca.de ? ` <s><span class="so">antes </span>${real(peca.de)}</s>` : ''}</span>${bolinhas(peca, tons)}${ok && resumoTamanhos(peca) ? `<small>${esc(resumoTamanhos(peca))}</small>` : ''}</span></a>`;
}
