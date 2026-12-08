// Home: desenho técnico de uma emenda parafusada que se monta conforme a rolagem.
const sec = document.querySelector<HTMLElement>('[data-hero]');

if (sec) {
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sets = [...sec.querySelectorAll<SVGGElement>('[data-set]')].map((g) => ({
    g,
    bolt: g.querySelector<SVGGElement>('[data-bolt]')!,
    washer: g.querySelector<SVGGElement>('[data-washer]')!,
    nut: g.querySelector<SVGGElement>('[data-nut]')!,
    tick: g.querySelector<SVGGElement>('[data-tick]')!,
    edges: [...g.querySelectorAll<SVGLineElement>('.nut-edge')],
    x: Number(g.querySelector<SVGGElement>('[data-nut]')!.dataset.x),
  }));
  const status = sec.querySelector<SVGTextElement>('[data-status]')!;
  const callouts = sec.querySelector<SVGGElement>('[data-callouts]')!;
  const bar = sec.querySelector<HTMLElement>('[data-progress]');
  const hint = sec.querySelector<HTMLElement>('[data-hint]');
  const drawing = sec.querySelector<HTMLElement>('[data-drawing]')!;

  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const faixa = (a: number, b: number, p: number) => clamp((p - a) / (b - a));
  const suave = (t: number) => t * t * (3 - 2 * t);
  const saida = (t: number) => 1 - Math.pow(1 - t, 3);

  // Arestas visíveis de um sextavado girando, vistas de lado.
  const arestas = (s: (typeof sets)[number], ang: number) => {
    s.edges.forEach((l, k) => {
      const a = ang + (k * Math.PI) / 3;
      const visivel = Math.sin(a) > 0.05;
      const x = s.x + 27 * Math.cos(a);
      l.setAttribute('x1', String(x));
      l.setAttribute('x2', String(x));
      l.style.opacity = visivel ? '1' : '0';
    });
  };

  let ultimo = -1;
  const pintar = (p: number) => {
    if (Math.abs(p - ultimo) < 0.0005) return;
    ultimo = p;
    let prontos = 0;
    sets.forEach((s, i) => {
      const ini = 0.1 + i * 0.12;
      const b = saida(faixa(ini, ini + 0.08, p));
      const w = saida(faixa(ini + 0.06, ini + 0.1, p));
      const n = faixa(ini + 0.09, ini + 0.17, p);
      s.bolt.style.transform = `translateY(${(1 - b) * -300}px)`;
      s.bolt.style.opacity = String(clamp(b * 3));
      s.washer.style.transform = `translateY(${(1 - w) * 150}px)`;
      s.washer.style.opacity = String(clamp(w * 3));
      s.nut.style.transform = `translateY(${(1 - saida(n)) * 170}px)`;
      s.nut.style.opacity = String(clamp(n * 4));
      arestas(s, (1 - n) * Math.PI * 5 + 0.5);
      const ativo = b > 0 && n < 1;
      s.g.classList.toggle('active', ativo);
      s.tick.classList.toggle('on', n >= 1);
      if (n >= 1) prontos++;
    });
    status.textContent = prontos === 4 ? 'PARAFUSOS 4/4 · TORQUE OK' : `PARAFUSOS ${prontos}/4`;
    callouts.classList.toggle('on', p > 0.66);

    const k0 = reduz ? 1 : 1 - suave(faixa(0.08, 0.16, p));
    const k1 = reduz ? 0 : suave(faixa(0.2, 0.28, p)) * (1 - suave(faixa(0.62, 0.7, p)));
    const k2 = reduz ? 0 : suave(faixa(0.74, 0.82, p));
    sec.style.setProperty('--phrase-0', k0.toFixed(3));
    sec.style.setProperty('--phrase-1', k1.toFixed(3));
    sec.style.setProperty('--phrase-2', k2.toFixed(3));
    sec.dataset.phase = k2 > 0.5 ? '2' : k0 > 0.5 ? '0' : '1';
    if (bar) bar.style.transform = `scaleX(${p})`;
    if (hint) hint.style.opacity = String(1 - faixa(0.02, 0.08, p));
  };

  const progresso = () => {
    const r = sec.getBoundingClientRect();
    const total = sec.offsetHeight - innerHeight;
    return total > 0 ? clamp(-r.top / total) : 1;
  };

  if (reduz) {
    pintar(1);
  } else {
    let pedido = false;
    const loop = () => {
      pedido = false;
      pintar(progresso());
    };
    const agenda = () => {
      if (!pedido) {
        pedido = true;
        requestAnimationFrame(loop);
      }
    };
    addEventListener('scroll', agenda, { passive: true });
    addEventListener('resize', agenda);
    pintar(progresso());

    // leve inclinação do desenho acompanhando o mouse
    if (matchMedia('(pointer: fine)').matches) {
      sec.addEventListener('pointermove', (e) => {
        const r = drawing.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        drawing.style.setProperty('--ry', `${(dx * 6).toFixed(2)}deg`);
        drawing.style.setProperty('--rx', `${(-dy * 5).toFixed(2)}deg`);
      });
      sec.addEventListener('pointerleave', () => {
        drawing.style.setProperty('--ry', '0deg');
        drawing.style.setProperty('--rx', '0deg');
      });
    }
  }
}
