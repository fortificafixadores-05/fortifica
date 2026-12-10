// Orçamento: guardado no navegador, compartilhado por todas as páginas.
import { pesoPeca } from '../data/peso';
export type Item = {
  key: string;
  id: string;
  nome: string;
  tipo: string;
  url: string;
  img: string;
  diametro: string;
  comprimento: string;
  acabamento: string;
  qtd: number;
  codigo: string;
  obs?: string; // descritivo próprio (item que não está no catálogo)
};

const KEY = 'fortifica:orcamento:v1';
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const getItems = (): Item[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
};
const save = (items: Item[]) => {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent('cart:change', { detail: items }));
};
export const clearItems = () => save([]);
export const setQty = (key: string, qtd: number) =>
  save(getItems().map((i) => (i.key === key ? { ...i, qtd: Math.max(1, Math.round(qtd) || 1) } : i)));
export const removeItem = (key: string) => save(getItems().filter((i) => i.key !== key));
export const addItem = (item: Omit<Item, 'key'>) => {
  const key = [item.id, item.diametro, item.comprimento, item.acabamento, item.obs ?? ''].join('|');
  const items = getItems();
  const found = items.find((i) => i.key === key);
  if (found) found.qtd += item.qtd;
  else items.push({ ...item, key });
  save(items);
};

/* ---------- Código do produto: igual ao do sistema (ERP) ----------
 * Vale o código da variante cadastrada (lista do sistema). Sem variante, a regra do sistema:
 * base + bitola + comprimento em mm (3 dígitos; polegada arredondada para baixo) + acabamento
 * (GF, ZB, EN, PO; inox sem sufixo). Ex.: A325 1/2" x 1-1/2" galv. fogo = A32512038GF. */
export function parseToMm(value: string, metric: boolean) {
  if (!value) return 0;
  if (/mm/i.test(value) || metric) return parseFloat(value.replace(/[^\d.]/g, ''));
  let total = 0;
  value
    .replace(/"/g, '')
    .split('-')
    .forEach((part) => {
      if (part.includes('/')) {
        const [n, d] = part.split('/');
        total += parseFloat(n) / parseFloat(d);
      } else total += parseFloat(part) || 0;
    });
  return Math.floor(total * 25.4 + 1e-9);
}
const DIA: Record<string, string> = {
  '3/16"': '05', '1/4"': '06', '5/16"': '07', '3/8"': '09', '7/16"': '11', '1/2"': '12', '9/16"': '14', '5/8"': '15', '3/4"': '19',
  '7/8"': '22', '1"': '25', '1-1/8"': '28', '1-1/4"': '31', '1-3/8"': '36', '1-1/2"': '38', '1-5/8"': '41', '1-3/4"': '44', '2"': '50',
};
const ACAB_COD: Record<string, string> = {
  'Galvanizado a Fogo': 'GF', 'Zincado Branco': 'ZB', Enegrecido: 'EN', Polido: 'PO', 'Natural (Polido)': 'PO', 'Inox Polido': '',
};
export type VarianteSite = [string, string, string, string];
export function productCode(
  p: { productType: string; baseCode: string; diameters: string[]; lengths: string[] | null; variants?: VarianteSite[] },
  diametro: string,
  comprimento: string,
  acabamento: string,
) {
  if (p.variants?.length) {
    const v = p.variants.find((x) => x[0] === diametro && x[1] === (comprimento || '') && x[2] === acabamento);
    if (v) return v[3];
    // fora da lista do sistema: código pela regra (Vitor quer todas as medidas e acabamentos da linha)
  }
  const diaCustom = !p.diameters.includes(diametro);
  const lenCustom = p.lengths ? !p.lengths.includes(comprimento) : false;
  if (diaCustom || lenCustom) return p.productType.toUpperCase();
  const metric = diametro.startsWith('M');
  const dia = metric ? `M${diametro.slice(1).padStart(2, '0')}` : (DIA[diametro] ?? diametro.replace(/[^a-zA-Z0-9]/g, '').toUpperCase());
  const fin = ACAB_COD[acabamento] ?? acabamento.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (p.productType === 'parafuso') {
    if (!comprimento) return `${p.baseCode}${dia}${fin}`;
    return `${p.baseCode}${dia}${String(parseToMm(comprimento, metric)).padStart(3, '0')}${fin}`;
  }
  if (p.productType === 'barra' && !/metro/i.test(comprimento)) return p.productType.toUpperCase();
  if (p.productType === 'barra') return `${p.baseCode}${dia}${comprimento.startsWith('1') ? '1000' : '3000'}${fin}`;
  return `${p.baseCode}${dia}${fin}`;
}

export const medida = (i: Pick<Item, 'diametro' | 'comprimento'> & { id?: string }) => {
  if (!i.diametro && !i.comprimento) return '—';
  if (!i.diametro) return i.comprimento;
  // porca e arruela: só a bitola (as medidas da norma em mm ficam na página do produto)
  if (!i.comprimento) return i.diametro;
  const metric = i.diametro.startsWith('M') && /^\d+$/.test(i.comprimento);
  return `${i.diametro} × ${i.comprimento}${metric ? ' mm' : ''}`;
};

/** Peso aproximado do item (todas as peças), em kg; undefined se a norma do cadastro não define. */
export const pesoItem = (i: Pick<Item, 'id' | 'tipo' | 'diametro' | 'comprimento' | 'qtd'>) => {
  const kg = pesoPeca(i.id, i.tipo, i.diametro, i.comprimento);
  return kg === undefined ? undefined : kg * i.qtd;
};
/** Soma dos pesos conhecidos e quantos itens ficaram sem peso. */
export const pesoTotal = (items: Item[]) =>
  items.reduce((t, i) => {
    const kg = pesoItem(i);
    return kg === undefined ? { ...t, sem: t.sem + 1 } : { ...t, kg: t.kg + kg };
  }, { kg: 0, sem: 0 });

/** Acabamento abreviado para tabelas (sobra espaço para a medida). */
export const abrevAcab = (a: string) =>
  ({ 'Galvanizado a Fogo': 'Galv. fogo', 'Zincado Branco': 'Zinc. branco', Enegrecido: 'Enegrecido', Polido: 'Polido', 'Natural (Polido)': 'Natural', 'Inox Polido': 'Inox polido' })[a] ??
  a.replace(/Galvanizado/i, 'Galv.').replace(/Zincado/i, 'Zinc.');

/* ---------- Gaveta ---------- */
const drawer = document.querySelector<HTMLElement>('[data-drawer]');
const list = document.querySelector<HTMLElement>('[data-cart-list]');
const summary = document.querySelector<HTMLElement>('[data-cart-summary]');
const counts = document.querySelectorAll<HTMLElement>('[data-cart-count]');
const tplItem = document.getElementById('tpl-item') as HTMLTemplateElement | null;
const tplEmpty = document.getElementById('tpl-empty') as HTMLTemplateElement | null;
let lastFocus: HTMLElement | null = null;

function render(bump = false) {
  const items = getItems();
  const n = items.length;
  counts.forEach((c) => {
    c.textContent = String(n);
    c.classList.toggle('has', n > 0);
    if (bump && !reduce) {
      c.classList.remove('bump');
      void c.offsetWidth;
      c.classList.add('bump');
    }
  });
  if (summary) summary.textContent = n ? `${n} ${n === 1 ? 'item' : 'itens'}` : 'Nenhum item';
  const go = document.querySelector<HTMLElement>('[data-cart-go]');
  go?.toggleAttribute('hidden', n === 0);
  if (!list || !tplItem || !tplEmpty) return;
  list.replaceChildren();
  if (!n) {
    list.append(tplEmpty.content.cloneNode(true));
    return;
  }
  items.forEach((i) => {
    const node = tplItem.content.firstElementChild!.cloneNode(true) as HTMLElement;
    const img = node.querySelector('img')!;
    img.src = i.img;
    const a = node.querySelector<HTMLAnchorElement>('[data-f="nome"]')!;
    a.textContent = i.nome;
    a.href = i.url;
    node.querySelector('[data-f="meta"]')!.textContent = [medida(i), i.acabamento, i.obs].filter((x) => x && x !== '—').join(' · ');
    const q = node.querySelector<HTMLInputElement>('[data-f="qtd"]')!;
    q.value = String(i.qtd);
    q.addEventListener('change', () => setQty(i.key, Number(q.value)));
    node.querySelector('[data-act="inc"]')!.addEventListener('click', () => setQty(i.key, i.qtd + 1));
    node.querySelector('[data-act="dec"]')!.addEventListener('click', () => setQty(i.key, i.qtd - 1));
    node.querySelector('[data-act="rm"]')!.addEventListener('click', () => removeItem(i.key));
    list.append(node);
  });
}

export function openCart() {
  if (!drawer) return;
  lastFocus = document.activeElement as HTMLElement;
  document.body.classList.add('drawer-open');
  drawer.setAttribute('aria-hidden', 'false');
  (window as any).__lockScroll?.(true);
  setTimeout(() => drawer.querySelector<HTMLElement>('button')?.focus(), 60);
}
export function closeCart() {
  if (!drawer || !document.body.classList.contains('drawer-open')) return;
  document.body.classList.remove('drawer-open');
  drawer.setAttribute('aria-hidden', 'true');
  (window as any).__lockScroll?.(false);
  lastFocus?.focus();
}
document.querySelectorAll('[data-open-cart]').forEach((b) => b.addEventListener('click', openCart));
document.querySelectorAll('[data-close-cart]').forEach((b) => b.addEventListener('click', closeCart));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeCart();
  if (e.key === 'Tab' && document.body.classList.contains('drawer-open') && drawer) {
    const f = [...drawer.querySelectorAll<HTMLElement>('a[href]:not([hidden]),button,input')].filter((x) => x.offsetParent);
    if (!f.length) return;
    const first = f[0],
      last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
});
window.addEventListener('cart:change', () => render(true));
window.addEventListener('storage', (e) => e.key === KEY && render());
render();

/* ---------- Aviso ---------- */
let toastT: number | undefined;
export function toast(msg: string) {
  const t = document.querySelector<HTMLElement>('[data-toast]');
  if (!t) return;
  t.querySelector('span')!.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = window.setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------- Peça "voando" até o botão do orçamento ---------- */
export function flyToCart(from: HTMLElement | null, src: string) {
  const target = document.querySelector<HTMLElement>('[data-open-cart]');
  if (!from || !target || reduce) return;
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const img = document.createElement('img');
  img.src = src;
  img.className = 'fly';
  img.alt = '';
  document.body.append(img);
  const sx = a.left + a.width / 2 - 32,
    sy = a.top + a.height / 2 - 32;
  const ex = b.left + b.width / 2 - 32,
    ey = b.top + b.height / 2 - 32;
  img
    .animate(
      [
        { transform: `translate(${sx}px, ${sy}px) scale(1.4)`, opacity: 1 },
        { transform: `translate(${(sx + ex) / 2}px, ${Math.min(sy, ey) - 120}px) scale(0.9) rotate(-20deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${ex}px, ${ey}px) scale(0.2) rotate(-40deg)`, opacity: 0.2 },
      ],
      { duration: 850, easing: 'cubic-bezier(.5,0,.2,1)' },
    )
    .finished.then(() => img.remove());
}

(window as any).__cart = { addItem, openCart, toast, flyToCart, getItems };
