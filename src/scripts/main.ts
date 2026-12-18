import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
// máquina fraca (modo medio/leve, decidido no <head>): sem rolagem suave e sem feixes no fundo
const efeitosCompletos = (document.documentElement.dataset.fx || 'completo') === 'completo';

/* ---------- Rolagem suave ---------- */
// Só no computador (mouse) e depois que a página carregou: no celular a rolagem nativa já é suave e mais leve.
let lenis: Lenis | null = null;
const depoisDeCarregar = (fn: () => void) => {
  const go = () => ((window as any).requestIdleCallback ? (window as any).requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 600));
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
};
if (!reduce && finePointer && efeitosCompletos) {
  depoisDeCarregar(() => {
    lenis = new Lenis({
      lerp: 0.11,
      anchors: { offset: -90 },
      // painéis com rolagem própria (orçamento, menu, listas): a roda do mouse rola o painel, não a página
      prevent: (node) => !!node.closest?.('.drawer-body, .mobile-menu, .lista-opcoes, [data-lenis-prevent]'),
    });
    (window as any).__lenis = lenis;
    const raf = (t: number) => {
      lenis!.raf(t);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  });
}
(window as any).__lenis = lenis;
export const lockScroll = (on: boolean) => {
  document.documentElement.style.overflow = on ? 'hidden' : '';
  if (lenis) on ? lenis.stop() : lenis.start();
};
(window as any).__lockScroll = lockScroll;

// Versão do script: muda o nome do arquivo gerado. Navegadores que guardaram um erro 404 deste
// arquivo durante a publicação de 16/12 (site sem menu/efeitos) passam a baixar o arquivo novo.
(window as any).__fxVersao = '2026-12-16b';

/* ---------- Voltar ao topo ---------- */
const topo = document.querySelector<HTMLButtonElement>('[data-topo]');
if (topo) {
  let visivel = false;
  const checar = () => {
    const v = window.scrollY > 700;
    if (v !== visivel) topo.classList.toggle('visivel', (visivel = v));
  };
  window.addEventListener('scroll', checar, { passive: true });
  checar();
  topo.addEventListener('click', () => {
    const l = (window as any).__lenis as Lenis | null;
    if (l) l.scrollTo(0, { duration: 0.9 });
    else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
}

/* ---------- Transição entre páginas ---------- */
if (!reduce) {
  const html = document.documentElement;
  // remove a classe de chegada quando a animação termina
  if (html.classList.contains('cortina-chegada')) {
    setTimeout(() => html.classList.remove('cortina-chegada'), 560);
  }
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest?.('a');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.dataset.semTransicao !== undefined) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return; // âncora na mesma página
    if (url.pathname.startsWith('/admin')) return;
    e.preventDefault();
    try {
      sessionStorage.setItem('fx-cortina', '1');
    } catch {}
    html.classList.add('cortina-saida');
    // a próxima página já foi pré-carregada ao passar o mouse/tocar: troca rápido
    setTimeout(() => (location.href = url.href), 200);
  });
  // voltar/avançar do navegador (cache de página): tira a cortina
  addEventListener('pageshow', (e) => {
    if (e.persisted) html.classList.remove('cortina-saida', 'cortina-chegada');
  });
}

/* ---------- Header ---------- */
const header = document.querySelector<HTMLElement>('[data-header]');
const escuros = [...document.querySelectorAll<HTMLElement>('[data-dark]')];
// true quando uma faixa escura cobre a tela inteira: o fundo animado fica escondido e pode parar
let fundoCoberto = false;
const onScroll = () => {
  header?.classList.toggle('is-scrolled', window.scrollY > 12);
  const H = window.innerHeight;
  fundoCoberto = escuros.some((el) => {
    const r = el.getBoundingClientRect();
    return r.top <= 0 && r.bottom >= H;
  });
  if (!header || !escuros.length) return;
  // o header fica claro quando passa por cima de uma faixa escura
  const y = header.offsetHeight / 2;
  header.classList.toggle(
    'on-dark',
    escuros.some((el) => {
      const r = el.getBoundingClientRect();
      return r.top <= y && r.bottom >= y;
    }),
  );
};
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
// depois da cortina de chegada a página volta ao lugar: recalcula a cor do header
setTimeout(onScroll, 300);
setTimeout(onScroll, 850);

/* Mega menu */
const mega = document.querySelector<HTMLElement>('[data-mega]');
if (mega) {
  const btn = mega.querySelector('button')!;
  let t: number | undefined;
  const set = (open: boolean) => {
    mega.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  };
  btn.addEventListener('click', () => set(!mega.classList.contains('open')));
  if (finePointer) {
    mega.addEventListener('pointerenter', () => {
      clearTimeout(t);
      set(true);
    });
    mega.addEventListener('pointerleave', () => {
      t = window.setTimeout(() => set(false), 180);
    });
  }
  document.addEventListener('click', (e) => {
    if (!mega.contains(e.target as Node)) set(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') set(false);
  });
}

/* Menu do celular */
const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
toggle?.addEventListener('click', () => {
  const open = !document.body.classList.contains('menu-open');
  document.body.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  lockScroll(open);
});

/* ---------- Títulos revelados por palavra ---------- */
document.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
  let w = 0;
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const frag = document.createDocumentFragment();
      (node.textContent || '').split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.append(part);
          return;
        }
        const outer = document.createElement('span');
        outer.className = 'split-word';
        const inner = document.createElement('span');
        inner.textContent = part;
        inner.style.setProperty('--w', String(w++));
        outer.append(inner);
        frag.append(outer);
      });
      node.parentNode!.replaceChild(frag, node);
    } else if (node.nodeType === Node.ELEMENT_NODE && !(node as HTMLElement).matches('br')) {
      [...node.childNodes].forEach(walk);
    }
  };
  [...el.childNodes].forEach(walk);
  el.setAttribute('aria-label', el.textContent?.replace(/\s+/g, ' ').trim() || '');
  if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', 'none');
});

/* ---------- Entrada ao aparecer ---------- */
const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    });
  },
  { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
);
document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
document.querySelectorAll<HTMLElement>('[data-stagger]').forEach((group) => {
  [...group.children].forEach((c, i) => (c as HTMLElement).style.setProperty('--i', String(i)));
});

/* ---------- Números que contam ---------- */
const countIO = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target as HTMLElement;
      countIO.unobserve(el);
      const end = Number(el.dataset.count);
      if (reduce) {
        el.textContent = String(end);
        return;
      }
      const dur = 1400;
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / dur);
        el.textContent = String(Math.round(end * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  },
  { threshold: 0.6 },
);
document.querySelectorAll('[data-count]').forEach((el) => countIO.observe(el));

/* ---------- Luz que segue o mouse nos cards ---------- */
if (finePointer) {
  // no máximo uma atualização por quadro, e só no card que está sob o mouse
  let ev: PointerEvent | null = null;
  let pedido = 0;
  const luz = () => {
    pedido = 0;
    const e = ev;
    if (!e) return;
    const card = (e.target as HTMLElement).closest?.<HTMLElement>('.spot');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${Math.round(e.clientX - r.left)}px`);
    card.style.setProperty('--my', `${Math.round(e.clientY - r.top)}px`);
  };
  document.addEventListener(
    'pointermove',
    (e) => {
      ev = e;
      if (!pedido) pedido = requestAnimationFrame(luz);
    },
    { passive: true },
  );

  /* Botões magnéticos */
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.25;
      const y = (e.clientY - r.top - r.height / 2) * 0.35;
      b.style.transform = `translate(${x}px, ${y}px)`;
    });
    b.addEventListener('pointerleave', () => (b.style.transform = ''));
  });

  /* Inclinação 3D leve */
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      c.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateY(-4px)`;
    });
    c.addEventListener('pointerleave', () => (c.style.transform = ''));
  });
}

/* ---------- Feixes de luz correndo na grade do fundo ---------- */
const canvas = document.querySelector<HTMLCanvasElement>('[data-beams]');
if (canvas && !reduce && finePointer && efeitosCompletos) depoisDeCarregar(() => {
  const ctx = canvas.getContext('2d')!;
  const CELL = 96;
  let w = 0,
    h = 0,
    dpr = 1;
  type Beam = { horiz: boolean; line: number; pos: number; speed: number; len: number; dir: 1 | -1 };
  const beams: Beam[] = [];
  const resize = () => {
    dpr = 1; // linhas finas: resolução 1 basta e custa 4x menos em telas retina
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const spawn = (): Beam => {
    const horiz = Math.random() < 0.5;
    const lines = Math.floor((horiz ? h : w) / CELL);
    const dir = Math.random() < 0.5 ? 1 : -1;
    const span = horiz ? w : h;
    const len = 80 + Math.random() * 140;
    return {
      horiz,
      line: (1 + Math.floor(Math.random() * Math.max(1, lines - 1))) * CELL,
      pos: dir === 1 ? -len : span + len,
      speed: 1.2 + Math.random() * 2.2,
      len,
      dir,
    };
  };
  resize();
  window.addEventListener('resize', resize);
  const count = w < 700 ? 4 : 8;
  for (let i = 0; i < count; i++) {
    const b = spawn();
    b.pos = Math.random() * (b.horiz ? w : h);
    beams.push(b);
  }
  let running = true;
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) requestAnimationFrame(draw);
  });
  // 30 quadros por segundo bastam para os feixes e liberam a GPU para o 3D
  let ultimo = 0;
  function draw(t = 0) {
    if (!running) return;
    if (t - ultimo < 32) {
      requestAnimationFrame(draw);
      return;
    }
    const passo = ultimo ? Math.min(3, (t - ultimo) / 16.7) : 1;
    ultimo = t;
    if (fundoCoberto) {
      // faixa escura por cima: nada a desenhar (o canvas fica escondido)
      requestAnimationFrame(draw);
      return;
    }
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < beams.length; i++) {
      const b = beams[i];
      b.pos += b.speed * b.dir * passo;
      const span = b.horiz ? w : h;
      if ((b.dir === 1 && b.pos - b.len > span) || (b.dir === -1 && b.pos + b.len < 0)) {
        beams[i] = spawn();
        continue;
      }
      const tail = b.pos - b.len * b.dir;
      const g = b.horiz
        ? ctx.createLinearGradient(tail, 0, b.pos, 0)
        : ctx.createLinearGradient(0, tail, 0, b.pos);
      g.addColorStop(0, 'rgba(242,112,2,0)');
      g.addColorStop(0.85, 'rgba(255,138,43,0.55)');
      g.addColorStop(1, 'rgba(255,220,190,0.95)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (b.horiz) {
        ctx.moveTo(tail, b.line + 0.5);
        ctx.lineTo(b.pos, b.line + 0.5);
      } else {
        ctx.moveTo(b.line + 0.5, tail);
        ctx.lineTo(b.line + 0.5, b.pos);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,170,100,0.9)';
      ctx.beginPath();
      if (b.horiz) ctx.arc(b.pos, b.line + 0.5, 1.6, 0, Math.PI * 2);
      else ctx.arc(b.line + 0.5, b.pos, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
});

/* Ano/atalhos utilitários */
document.querySelectorAll<HTMLElement>('[data-scroll-to]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const id = a.dataset.scrollTo!;
    const t = document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(t, { offset: -90 }) : t.scrollIntoView({ behavior: 'smooth' });
  }),
);
