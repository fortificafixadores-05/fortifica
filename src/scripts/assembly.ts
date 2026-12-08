// Topo da Home: parafuso, arruela e porca se montam conforme a rolagem (renderizador do CATALOGO).
// @ts-ignore - módulo JS puro
import { createFastenerRenderer, TIMELINE_END } from './fastenerRenderer.js';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

const section = document.querySelector<HTMLElement>('[data-assembly]');
const canvas = section?.querySelector<HTMLCanvasElement>('canvas');
if (section && canvas) {
  const veil = section.querySelector<HTMLElement>('[data-veil]');
  const hint = section.querySelector<HTMLElement>('[data-hint]');
  const bar = section.querySelector<HTMLElement>('[data-progress]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointerOn = !reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let target = 0,
    current = 0,
    revealNow = 0;
  const pointer = { tx: 0, ty: 0, x: 0, y: 0, k: 0 };

  const apply = (progress: number, reveal: number) => {
    revealNow = reveal;
    const first = 1 - smooth((progress - 0.26) / 0.12);
    const second = smooth((progress - 0.42) / 0.12) * (1 - smooth((progress - 0.8) / 0.1));
    const third = smooth((progress - 0.86) / 0.1);
    section.style.setProperty('--phrase-0', first.toFixed(3));
    section.style.setProperty('--phrase-1', second.toFixed(3));
    section.style.setProperty('--phrase-2', third.toFixed(3));
    section.dataset.phase = first > 0.5 ? '0' : second > 0.5 ? '1' : third > 0.5 ? '2' : '';
    canvas.style.filter = `blur(${(reveal * 8).toFixed(2)}px) brightness(${(1 - 0.5 * reveal).toFixed(3)})`;
    canvas.style.transform = `scale(${1 + reveal * 0.06})`;
    if (veil) veil.style.opacity = (reveal * 0.6).toFixed(3);
    if (hint) hint.style.opacity = progress < 0.03 ? '1' : '0';
    if (bar) bar.style.transform = `scaleX(${progress.toFixed(4)})`;
  };

  const onScroll = () => {
    const vh = window.innerHeight;
    const range = Math.max(1, section.offsetHeight - vh);
    const scrolled = -section.getBoundingClientRect().top;
    const progress = reduce ? 1 : clamp01(scrolled / (range * 0.86));
    const reveal = reduce ? 0 : clamp01((scrolled - range * 0.86) / (range * 0.14));
    target = progress * TIMELINE_END;
    apply(progress, reveal);
  };
  onScroll();
  current = target;

  const ease = (a: number, b: number, r: number) => (Math.abs(b - a) < 1e-4 ? b : a + (b - a) * r);
  const renderer = createFastenerRenderer(canvas, () => {
    current = ease(current, target, 0.12);
    const k = pointerOn ? 1 - revealNow : 0;
    pointer.x = ease(pointer.x, pointer.tx, 0.08);
    pointer.y = ease(pointer.y, pointer.ty, 0.08);
    pointer.k = ease(pointer.k, k, 0.08);
    return { t: current, px: pointer.x, py: pointer.y, k: pointer.k };
  });

  if (!renderer) {
    section.classList.add('no-webgl');
    section.style.setProperty('--phrase-0', '1');
  } else {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    if (pointerOn) {
      window.addEventListener(
        'pointermove',
        (e) => {
          pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
          pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
        },
        { passive: true },
      );
    }
    window.addEventListener('pagehide', () => renderer.destroy(), { once: true });
  }
}
