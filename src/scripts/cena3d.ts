// Cenas 3D das páginas internas (three.js):
//  - [data-cena="nuvem"]: fixadores flutuando no topo das páginas. Cada peça tem um "volume" (esfera)
//    e elas se empurram ao se encostar, sem atravessar umas às outras.
//  - [data-cena="peca"]: peça do produto. Muda de proporção com a bitola e o comprimento escolhidos
//    no formulário e mostra cotas finas com as medidas.
// A montagem espera a página terminar a transição, para a troca de aba não travar.
import {
  ACESFilmicToneMapping,
  Box3,
  DirectionalLight,
  Group,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three';
import { ACAB_3D, estudio } from '../three/pecas';
import { SPECS, medida, montarPeca, specDe, type Medida, type Spec } from '../three/catalogo3d';
import { adaptar } from '../three/desempenho';
import { dimensoes, type Dim } from '../three/dimensoes';
import { simular, type Corpo } from '../three/fisica';
import { fxEconomico, fxLeve } from './fx';

const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const celular = matchMedia('(max-width: 760px)').matches;

function suporta() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Roda quando o navegador estiver livre (depois da cortina de transição). */
export const depois = (fn: () => void, atraso = 520) =>
  setTimeout(() => ('requestIdleCallback' in window ? (window as any).requestIdleCallback(fn, { timeout: 800 }) : fn()), atraso);

const economico = fxEconomico();

function base(canvas: HTMLCanvasElement, quente: boolean, aoTravar?: () => void) {
  const renderer = new WebGLRenderer({ canvas, antialias: !celular && !economico, alpha: true, powerPreference: 'high-performance' });
  const medir = adaptar(renderer, Math.min(devicePixelRatio, quente ? (celular ? 1.2 : 1.3) : celular ? 1.4 : 1.6), undefined, aoTravar);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = quente ? 0.88 : 1.04;
  const scene = new Scene();
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(estudio(quente), 0.02).texture;
  pm.dispose();
  const key = new DirectionalLight('#ffffff', 1.1);
  key.position.set(-4, 6, 5);
  scene.add(key);
  if (quente) {
    const rim = new DirectionalLight('#ff7a1a', 2.2);
    rim.position.set(6, 2, -6);
    scene.add(rim);
  }
  const camera = new PerspectiveCamera(30, 1, 0.1, 4000);
  const ajustar = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(ajustar).observe(canvas);
  ajustar();
  return { renderer, scene, camera, medir };
}

/** `devagar`: quando devolve true a cena está calma e desenha a 30 quadros (metade do custo). */
/** `quadro(t, dt, real)`: dt limitado (física estável); `real` = tempo de verdade por quadro, para medir desempenho. */
function laco(alvo: Element, quadro: (t: number, dt: number, real: number) => void, devagar?: () => boolean) {
  let visivel = false;
  let raf = 0;
  let ant = performance.now();
  let n = 0;
  let fim = false;
  const loop = (t: number) => {
    raf = visivel && !document.hidden && !fim ? requestAnimationFrame(loop) : 0;
    if (fim) return;
    // cena calma: 30 quadros
    const passo = devagar?.() ? 2 : 1;
    if (++n % passo) return;
    const real = (t - ant) / 1000;
    const dt = Math.min(0.05, real);
    ant = t;
    quadro(t, dt, real / passo);
  };
  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    if (visivel && !raf) {
      ant = performance.now();
      raf = requestAnimationFrame(loop);
    }
  }).observe(alvo);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && visivel && !raf && !fim) {
      ant = performance.now();
      raf = requestAnimationFrame(loop);
    }
  });
  /** para de desenhar de vez */
  return () => {
    fim = true;
    cancelAnimationFrame(raf);
    raf = 0;
  };
}

const mouse = { x: 0, y: 0 };
let ultimoMovimento = 0;
addEventListener('pointermove', (e) => {
  mouse.x = e.clientX / innerWidth - 0.5;
  mouse.y = e.clientY / innerHeight - 0.5;
  ultimoMovimento = performance.now();
});
addEventListener('scroll', () => (ultimoMovimento = performance.now()), { passive: true });
/** Ninguém mexeu no mouse nem rolou a página há meio segundo. */
const calmo = () => performance.now() - ultimoMovimento > 500;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Centraliza o conteúdo do grupo na origem e devolve o tamanho. */
function centralizar(o: Object3D) {
  o.updateMatrixWorld(true);
  const box = new Box3().setFromObject(o);
  const c = box.getCenter(new Vector3());
  o.children.forEach((ch) => ch.position.sub(c));
  return box.getSize(new Vector3());
}

// ---------------------------------------------------------------- nuvem de peças (com colisão)
function nuvem(canvas: HTMLCanvasElement) {
  const sec = canvas.closest<HTMLElement>('section') ?? canvas;
  let parar = () => {};
  const { renderer, scene, camera, medir } = base(canvas, true, () => {
    // travou: as peças decorativas somem (o topo da página fica só com o fundo)
    parar();
    sec.classList.remove('cena-pronta');
    canvas.style.display = 'none';
    renderer.dispose();
  });
  camera.position.set(0, 0, 16);

  const destaqueNome = canvas.dataset.destaque;
  const nomes = Object.keys(SPECS);
  const grupo = new Group();
  scene.add(grupo);
  const corpos: Corpo[] = [];

  let destaque: Group | null = null;
  if (destaqueNome && specDe(destaqueNome)) {
    const g = new Group();
    g.add(montarPeca(specDe(destaqueNome)!, true));
    const sz = centralizar(g);
    const pivo = new Group();
    pivo.add(g);
    pivo.scale.setScalar(6 / Math.max(sz.x, sz.y, sz.z));
    pivo.rotation.set(0.5, 0, -0.6);
    destaque = pivo;
    grupo.add(pivo);
    corpos.push({ obj: pivo, v: new Vector3(), w: new Vector3(), r: 2.6, fixo: true });
  }

  // as peças entram uma por quadro, para não travar a página
  const n = celular || economico ? 4 : 7;
  const fila: number[] = Array.from({ length: n }, (_, i) => i);
  const criar = (i: number) => {
    const nome = destaqueNome && i % 2 === 0 ? destaqueNome.replace(/\.[a-z]+$/, '') : nomes[(i * 5) % nomes.length];
    const g = new Group();
    g.add(montarPeca(SPECS[nome] ?? SPECS['parafuso-a325-rp'], true));
    const sz = centralizar(g);
    const esc = rnd(0.5, 0.95);
    g.scale.setScalar(esc);
    const r = (Math.max(sz.x, sz.y, sz.z) / 2) * esc * 0.85;
    // posição livre: tenta até não encostar em ninguém
    for (let k = 0; k < 30; k++) {
      g.position.set(rnd(-3, 9), rnd(-5, 5), rnd(-14, destaque ? -3 : 1));
      if (corpos.every((c) => c.obj.position.distanceTo(g.position) > c.r + r)) break;
    }
    g.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
    grupo.add(g);
    corpos.push({ obj: g, v: new Vector3(rnd(-0.25, 0.25), rnd(-0.2, 0.2), rnd(-0.1, 0.1)), w: new Vector3(rnd(-0.4, 0.4), rnd(-0.4, 0.4), rnd(-0.3, 0.3)), r });
  };
  const limites = { x: [-4, 11] as [number, number], y: [-6.5, 6.5] as [number, number], z: [-16, 2] as [number, number] };

  const sm = { x: 0, y: 0 };
  parar = laco(sec, (t, dt, real) => {
    medir(real);
    if (fila.length) criar(fila.shift()!);
    const r = sec.getBoundingClientRect();
    const rol = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
    sm.x += (mouse.x - sm.x) * 0.05;
    sm.y += (mouse.y - sm.y) * 0.05;
    camera.position.set(0.8 + sm.x * 1.6, -sm.y * 1.1 - rol * 2, 16);
    camera.lookAt(0.8, -rol * 1.5, 0);
    if (celular) grupo.position.set(3.2, 3.2, -7);
    else grupo.position.x = 5.2;
    if (destaque) {
      destaque.rotation.y = (reduz ? 0 : t * 0.00022) + rol * 2.4;
      destaque.rotation.x = 0.5 + (reduz ? 0 : Math.sin(t * 0.0004) * 0.08);
    }
    if (!reduz) simular(corpos, dt, limites);
    renderer.render(scene, camera);
  }, () => calmo() && !fila.length);
  sec.classList.add('cena-pronta');
}

// ---------------------------------------------------------------- peça do produto com cotas
const fracao = (pol: number) => {
  const dez = Math.round(pol * 16);
  const int = Math.floor(dez / 16);
  let num = dez % 16;
  let den = 16;
  while (num && num % 2 === 0) {
    num /= 2;
    den /= 2;
  }
  return num ? `${int ? int + '-' : ''}${num}/${den}"` : `${int}"`;
};
const mmTxt = (mm: number) => `${(Math.round(mm * 10 + 1e-6) / 10).toLocaleString('pt-BR')} mm`;
/** Métrico: só mm. Polegada: fração e mm, ex. 1-1/2" (38,1 mm). */
const fmt = (mm: number, m: Medida) => (m.metrico ? mmTxt(mm) : `${fracao(mm / 25.4)} (${mmTxt(mm)})`);

// fora: ponta por onde o texto sai se não couber; dentro: a cota passa por cima da peça (furo, Ø externo)
type Cota = { a: Vector3; b: Vector3; texto: string; lado: number; fora?: -1 | 1; dentro?: boolean };
type P2 = [number, number];
/** Retângulo girado do texto (4 cantos). */
const retangulo = (cx: number, cy: number, ux: number, uy: number, w: number, h: number): P2[] => {
  const ax = (ux * w) / 2, ay = (uy * w) / 2, bx = (-uy * h) / 2, by = (ux * h) / 2;
  return [[cx - ax - bx, cy - ay - by], [cx + ax - bx, cy + ay - by], [cx + ax + bx, cy + ay + by], [cx - ax + bx, cy - ay + by]];
};
/** Polígonos convexos se encostam? (eixos separadores) */
const cruzam = (a: P2[], b: P2[]) => {
  for (const pol of [a, b]) {
    for (let i = 0; i < pol.length; i++) {
      const [x1, y1] = pol[i];
      const [x2, y2] = pol[(i + 1) % pol.length];
      const nx = y1 - y2, ny = x2 - x1;
      let amin = Infinity, amax = -Infinity, bmin = Infinity, bmax = -Infinity;
      for (const [x, y] of a) { const d = x * nx + y * ny; amin = Math.min(amin, d); amax = Math.max(amax, d); }
      for (const [x, y] of b) { const d = x * nx + y * ny; bmin = Math.min(bmin, d); bmax = Math.max(bmax, d); }
      if (amax < bmin || bmax < amin) return false;
    }
  }
  return true;
};
/** Fecho convexo (cadeia monótona). */
const fecho = (pts: P2[]): P2[] => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const x = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P2[] = [], hi: P2[] = [];
  for (const q of p) { while (lo.length >= 2 && x(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (hi.length >= 2 && x(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
};
// fonte mono: cada letra ocupa 0,6 em + o espaçamento de 0,04 em
const LETRA = 0.645;

function peca(canvas: HTMLCanvasElement) {
  const spec = specDe(canvas.dataset.peca ?? '');
  if (!spec) return;
  const caixa = canvas.parentElement!;
  let parar = () => {};
  const { renderer, scene, camera, medir } = base(canvas, false, () => {
    // travou: volta para a foto renderizada da peça (que já está embaixo do canvas)
    parar();
    caixa.classList.remove('peca-pronta');
    canvas.style.display = 'none';
    svg.remove();
    renderer.dispose();
  });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('cotas');
  svg.setAttribute('aria-hidden', 'true');
  caixa.appendChild(svg);

  const pivo = new Group(); // inclinação da vitrine
  const giro = new Group(); // giro em torno do próprio eixo (as cotas ficam paradas)
  pivo.add(giro);
  scene.add(pivo);
  const pose: Record<Spec['tipo'], [number, number, number]> = {
    parafuso: [0.18, 0, -0.72],
    barra: [0.18, 0, -0.78],
    porca: [0.62, 0, 0],
    arruela: [0.85, 0, -0.1],
  };
  pivo.rotation.set(...pose[spec.tipo]);

  let cotas: Cota[] = [];
  // contorno da peça girando no próprio eixo: fatias em y com o maior raio de cada uma
  let fatias: { y0: number; y1: number; r: number }[] = [];
  let escolha: number[] = []; // posição escolhida para cada texto (mantida para não pular de lugar)
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let tamanho = 1;
  let tamanhoAlvo = 1;
  let maior = 0;

  const montar = (m: Medida | null, dim?: Dim) => {
    giro.clear();
    const g = new Group();
    g.add(montarPeca(spec, false, m, dim, acabAtual()));
    const sz = centralizar(g);
    // caixa medida com a peça ainda solta: em coordenadas da própria peça, sem a inclinação da vitrine
    // (medida depois de entrar no giro, a caixa saía torta e as cotas desalinhavam ao trocar a medida)
    g.updateMatrixWorld(true);
    const box = new Box3().setFromObject(g);
    const ext = Math.max(sz.x, sz.y, sz.z);
    // enquadramento entre a peça atual e a maior já vista: a troca de medida aparece no tamanho
    maior = Math.max(maior, ext);
    tamanhoAlvo = Math.sqrt(ext * maior);
    cotas = [];
    escolha = [];
    {
      const N = 18;
      const rs = new Array(N).fill(0);
      const p = new Vector3();
      const h = box.max.y - box.min.y || 1;
      g.traverse((o: any) => {
        const pos = (o as any).geometry?.attributes?.position;
        if (!pos) return;
        const passo = Math.max(1, Math.floor(pos.count / 4000));
        for (let i = 0; i < pos.count; i += passo) {
          p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          const k = Math.min(N - 1, Math.max(0, Math.floor(((p.y - box.min.y) / h) * N)));
          rs[k] = Math.max(rs[k], Math.hypot(p.x, p.z));
        }
      });
      fatias = rs.map((r, k) => ({ y0: box.min.y + (h * k) / N, y1: box.min.y + (h * (k + 1)) / N, r }));
    }
    giro.add(g);
    if (!m) return;
    const r = m.d / 2;
    const off = (spec.tipo === 'parafuso' ? 1.05 : 0.75) * m.d + Math.max(2, m.d * 0.3);
    const nomeD = m.metrico ? 'M' + m.d : fmt(m.d, m);
    if (spec.tipo === 'parafuso' && m.L) {
      const ponta = box.min.y;
      const cab = ponta + m.L;
      if (m.rosca !== undefined && m.rosca < m.L - 0.5) {
        const fimRosca = ponta + m.rosca;
        cotas.push({ a: new Vector3(off, ponta, 0), b: new Vector3(off, fimRosca, 0), texto: `Rosca ${mmTxt(m.rosca)}`, lado: 1, fora: -1 });
        cotas.push({ a: new Vector3(off, fimRosca, 0), b: new Vector3(off, cab, 0), texto: `Corpo liso ${mmTxt(m.L - m.rosca)}`, lado: 1, fora: 1 });
        cotas.push({ a: new Vector3(-off, ponta, 0), b: new Vector3(-off, cab, 0), texto: `Comprimento ${fmt(m.L, m)}`, lado: -1 });
      } else {
        cotas.push({ a: new Vector3(off, ponta, 0), b: new Vector3(off, cab, 0), texto: `Comprimento ${fmt(m.L, m)} · rosca total`, lado: 1 });
      }
      const yD = ponta - Math.max(3, m.d * 0.55);
      cotas.push({ a: new Vector3(-r, yD, 0), b: new Vector3(r, yD, 0), texto: `Ø ${nomeD}`, lado: -1 });
    } else if (spec.tipo === 'barra') {
      const L = m.L ? (m.L >= 1000 ? `${String(m.L / 1000).replace('.', ',')} m` : fmt(m.L, m)) : 'sob consulta';
      cotas.push({ a: new Vector3(off, box.min.y, 0), b: new Vector3(off, box.max.y, 0), texto: `Barra de ${L} (trecho)`, lado: 1 });
      const yD = box.min.y - Math.max(3, m.d * 0.55);
      cotas.push({ a: new Vector3(-r, yD, 0), b: new Vector3(r, yD, 0), texto: `Ø ${nomeD}`, lado: -1 });
    } else if (dim?.tipo === 'porca') {
      const h2 = dim.altura / 2;
      const rc = dim.cantos / 2;
      const gap = Math.max(2, m.d * 0.25);
      const pol = dim.pol;
      cotas.push({ a: new Vector3(rc + gap, -h2, 0), b: new Vector3(rc + gap, h2, 0), texto: `${pol ? `${pol.altura} (${mmTxt(dim.altura)})` : mmTxt(dim.altura)}`, lado: 1 });
      cotas.push({ a: new Vector3(-r, h2, 0), b: new Vector3(r, h2, 0), texto: `Furo Ø ${nomeD}`, lado: 1, dentro: true });
      cotas.push({ a: new Vector3(-dim.chave / 2, h2 + gap, 0), b: new Vector3(dim.chave / 2, h2 + gap, 0), texto: `Largura (chave) ${pol ? `${pol.chave} (${mmTxt(dim.chave)})` : mmTxt(dim.chave)}`, lado: -1, dentro: true });
      cotas.push({ a: new Vector3(-rc, -h2 - gap, 0), b: new Vector3(rc, -h2 - gap, 0), texto: `Largura geral ${mmTxt(dim.cantos)} (entre cantos)`, lado: 1, dentro: true });
    } else if (dim?.tipo === 'arruela') {
      const e2 = dim.esp / 2;
      const gap = Math.max(2, m.d * 0.25);
      const esp = dim.espMin !== undefined ? `${mmTxt(dim.espMin).replace(' mm', '')} a ${mmTxt(dim.espMax!)}` : mmTxt(dim.esp);
      cotas.push({ a: new Vector3(-dim.ext / 2, e2 + gap, 0), b: new Vector3(dim.ext / 2, e2 + gap, 0), texto: `Ø externo ${mmTxt(dim.ext)}`, lado: -1, dentro: true });
      cotas.push({ a: new Vector3(-dim.int / 2, -e2 - gap, 0), b: new Vector3(dim.int / 2, -e2 - gap, 0), texto: `Ø interno ${mmTxt(dim.int)}`, lado: 1, fora: 1, dentro: true });
      cotas.push({ a: new Vector3(dim.ext / 2 + gap, -e2, 0), b: new Vector3(dim.ext / 2 + gap, e2, 0), texto: `Espessura ${esp}`, lado: 1, fora: 1 });
    } else {
      const y = box.max.y + Math.max(2, m.d * 0.2);
      cotas.push({ a: new Vector3(-r, y, 0), b: new Vector3(r, y, 0), texto: `Para parafuso Ø ${nomeD}`, lado: -1, dentro: true });
    }
  };

  // medida inicial e trocas vindas do formulário
  const form = document.querySelector<HTMLFormElement>('[data-config]');
  const ler = () => {
    if (!form) return null;
    const fd = new FormData(form);
    return medida(String(fd.get('diametro') || ''), String(fd.get('comprimento') || ''), spec);
  };
  // material da peça acompanha o acabamento escolhido
  const acabAtual = () => (form ? ACAB_3D[String(new FormData(form).get('acabamento') || '')] : undefined);
  const dimAtual = () => (form ? dimensoes(canvas.dataset.peca ?? '', String(new FormData(form).get('diametro') || '')) : undefined);
  montar(ler(), dimAtual());
  tamanho = tamanhoAlvo;
  let pendente: number | undefined;
  form?.addEventListener('change', () => {
    clearTimeout(pendente);
    pendente = window.setTimeout(() => montar(ler(), dimAtual()), 40);
  });

  // giro sozinho em torno do próprio eixo; arrastar gira e inclina
  let ang = 0;
  let vel = reduz ? 0 : 0.35;
  let incl = 0;
  let arrasto: { x: number; y: number; a: number; i: number; t: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    arrasto = { x: e.clientX, y: e.clientY, a: ang, i: incl, t: performance.now() };
    canvas.setPointerCapture(e.pointerId);
    caixa.classList.add('arrastando');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!arrasto) return;
    const nv = arrasto.a + (e.clientX - arrasto.x) * 0.012;
    const agora = performance.now();
    vel = ((nv - ang) / Math.max(0.008, (agora - arrasto.t) / 1000)) * 0.6;
    arrasto.t = agora;
    ang = nv;
    incl = Math.max(-0.9, Math.min(0.9, arrasto.i + (e.clientY - arrasto.y) * 0.008));
  });
  const soltar = () => {
    arrasto = null;
    caixa.classList.remove('arrastando');
  };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);

  const v = new Vector3();
  const media = caixa.closest('.pdp-media') ?? caixa;
  const ligadas = () => media.classList.contains('com-medidas');
  /** Área livre do quadro: abaixo das etiquetas e acima do botão e da régua. */
  const livre = (w: number, h: number) => {
    const cx = caixa.getBoundingClientRect();
    let topo = 10;
    let fundo = h - 10;
    for (const el of media.querySelectorAll<HTMLElement>('.pdp-tags, .pdp-hint')) {
      const r = el.getBoundingClientRect();
      if (r.height && getComputedStyle(el).opacity !== '0') topo = Math.max(topo, r.bottom - cx.top + 8);
    }
    const obst: P2[][] = [];
    for (const el of media.querySelectorAll<HTMLElement>('[data-mostrar-medidas], .pdp-ruler')) {
      const r = el.getBoundingClientRect();
      if (!r.height) continue;
      const x0 = r.left - cx.left - 4, x1 = r.right - cx.left + 4, y0 = r.top - cx.top - 4, y1 = r.bottom - cx.top + 4;
      obst.push([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
      fundo = Math.min(fundo, y0 - 4);
    }
    return { x0: 10, x1: w - 10, y0: topo, y1: Math.max(topo + 40, fundo), obst };
  };
  let area = livre(1, 1);
  let fonte = 11;
  let areaT = 0;

  type Feito = { html: string; caixa: P2[] };
  const desenharCotas = (agora: number) => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    if (agora - areaT > 500) {
      area = livre(w, h);
      fonte = parseFloat(getComputedStyle(svg).fontSize) || 11;
      areaT = agora;
    }
    const ALTO = fonte * 1.2;
    const proj = (p: Vector3): P2 => {
      v.copy(p).applyMatrix4(pivo.matrixWorld).project(camera);
      return [(v.x * 0.5 + 0.5) * w, (-v.y * 0.5 + 0.5) * h];
    };
    // contorno da peça na tela
    const pecas: P2[][] = [];
    const q = new Vector3();
    for (const f of fatias) {
      if (!f.r) continue;
      const pts: P2[] = [];
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        for (const y of [f.y0, f.y1]) pts.push(proj(q.set(Math.cos(a) * f.r, y, Math.sin(a) * f.r)));
      }
      pecas.push(fecho(pts));
    }
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    const somar = (pts: P2[]) => {
      for (const [x, y] of pts) {
        bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y);
      }
    };
    pecas.forEach(somar);

    // linhas de todas as cotas primeiro (os textos fogem delas)
    const linhas = cotas.map((c) => {
      const p1 = proj(c.a);
      const p2 = proj(c.b);
      somar([p1, p2]);
      return [p1, p2] as const;
    });
    const faixas: P2[][] = linhas.map(([[x1, y1], [x2, y2]]) => {
      const l = Math.hypot(x2 - x1, y2 - y1) || 1;
      const nx = (-(y2 - y1) / l) * 2, ny = ((x2 - x1) / l) * 2;
      return [[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]];
    });
    const fora = (pts: P2[]) => {
      let d = 0;
      for (const [x, y] of pts) d += Math.max(0, area.x0 - x, x - area.x1) + Math.max(0, area.y0 - y, y - area.y1);
      return d;
    };

    const textos: P2[][] = [];
    let html = '';
    // as cotas mais curtas escolhem lugar primeiro: as compridas têm mais espaço para se ajeitar
    const ordem = cotas.map((_, i) => i).sort((a, b) => {
      const [[a1, a2], [a3, a4]] = linhas[a];
      const [[b1, b2], [b3, b4]] = linhas[b];
      return Math.hypot(a3 - a1, a4 - a2) - Math.hypot(b3 - b1, b4 - b2);
    });
    ordem.forEach((i) => {
      const c = cotas[i];
      const [[x1, y1], [x2, y2]] = linhas[i];
      const seg = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ux = (x2 - x1) / seg;
      const uy = (y2 - y1) / seg;
      const nx = -uy, ny = ux;
      // o texto sempre se lê da esquerda para a direita
      const vira = ux < -1e-3 || (Math.abs(ux) <= 1e-3 && uy > 0);
      const tx = vira ? -ux : ux, ty = vira ? -uy : uy;
      const leg = (Math.atan2(ty, tx) * 180) / Math.PI;
      const larg = c.texto.length * LETRA * fonte + 6;
      const s = c.lado * (Math.abs(Math.atan2(y2 - y1, x2 - x1)) > Math.PI / 2 ? -1 : 1);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const afast = ALTO / 2 + 4;
      // candidatas: ao lado da linha (dos dois lados) ou para fora das pontas, com linha guia
      const cand: { cx: number; cy: number; guia?: [P2, P2]; desvio?: number; custo: number }[] = [];
      const longo = larg + 12 > seg;
      for (const lado of [s, -s]) {
        for (const linha of [0, 1]) {
          const d = afast + linha * (ALTO + 3);
          cand.push({ cx: mx + nx * d * lado, cy: my + ny * d * lado, custo: (lado === s ? 0 : 3) + linha * 5 + (longo ? 6 + (larg - seg) * 0.05 : 0) });
        }
      }
      for (const ponta of c.fora === -1 ? [-1, 1] : [1, -1]) {
        const [ex, ey] = ponta > 0 ? [x2, y2] : [x1, y1];
        for (const desvio of [0, ALTO / 2 + 3, -(ALTO / 2 + 3)]) {
          const k = 10 + larg / 2;
          const cx = ex + ux * ponta * k + nx * desvio, cy = ey + uy * ponta * k + ny * desvio;
          cand.push({ cx, cy, guia: [[ex, ey], [ex + ux * ponta * 8, ey + uy * ponta * 8]], desvio, custo: 4 + (desvio ? 2 : 0) + (ponta === (c.fora ?? 1) ? 0 : 1) - (longo ? 2 : 0) });
        }
      }
      let melhor = 0;
      let melhorCusto = Infinity;
      const custos = cand.map((k) => {
        const r = retangulo(k.cx, k.cy, tx, ty, larg, ALTO);
        let custo = k.custo;
        for (const t of textos) if (cruzam(r, t)) custo += 100;
        for (const o of area.obst) if (cruzam(r, o)) custo += 60;
        faixas.forEach((f, j) => { if (j !== i && cruzam(r, f)) custo += 25; });
        if (!c.dentro) for (const p of pecas) if (cruzam(r, p)) { custo += 12; break; }
        custo += fora(r) * 0.8;
        return custo;
      });
      custos.forEach((custo, k) => { if (custo < melhorCusto) { melhorCusto = custo; melhor = k; } });
      // fica onde estava se a troca não ganhar com folga (evita o texto pulando enquanto gira)
      const antes = escolha[i];
      if (antes !== undefined && antes !== melhor && custos[antes] <= melhorCusto + 4) melhor = antes;
      escolha[i] = melhor;
      const k = cand[melhor];
      const r = retangulo(k.cx, k.cy, tx, ty, larg, ALTO);
      textos.push(r);
      somar(r);
      const f1 = (n: number) => n.toFixed(1);
      const tk = 5;
      html += `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}"/><line x1="${f1(x1 - nx * tk)}" y1="${f1(y1 - ny * tk)}" x2="${f1(x1 + nx * tk)}" y2="${f1(y1 + ny * tk)}"/><line x1="${f1(x2 - nx * tk)}" y1="${f1(y2 - ny * tk)}" x2="${f1(x2 + nx * tk)}" y2="${f1(y2 + ny * tk)}"/>`;
      if (k.guia) {
        const [[gx, gy]] = k.guia;
        const dir = Math.sign((k.cx - gx) * ux + (k.cy - gy) * uy) || 1;
        const dv = k.desvio ?? 0;
        // a guia segue o prolongamento da cota até a ponta do texto (o texto fica na linha ou logo ao lado)
        const fimx = k.cx - nx * dv + ux * dir * (dv ? larg / 2 : -(larg / 2 - 2));
        const fimy = k.cy - ny * dv + uy * dir * (dv ? larg / 2 : -(larg / 2 - 2));
        html += `<line class="guia" x1="${f1(gx)}" y1="${f1(gy)}" x2="${f1(fimx)}" y2="${f1(fimy)}"/>`;
      }
      html += `<text x="${f1(k.cx)}" y="${f1(k.cy)}" transform="rotate(${leg.toFixed(1)} ${f1(k.cx)} ${f1(k.cy)})">${c.texto}</text>`;
    });
    svg.innerHTML = html;

    // enquadramento: com as medidas à mostra, afasta e centraliza até tudo caber na área livre
    let zAlvo = 1, pxAlvo = 0, pyAlvo = 0;
    if (ligadas() && cotas.length && isFinite(bx0)) {
      const aw = area.x1 - area.x0, ah = area.y1 - area.y0;
      const bw = bx1 - bx0, bh = by1 - by0;
      const f = Math.min(aw / bw, ah / bh);
      zAlvo = Math.min(1.3, Math.max(0.25, Math.abs(f - 1) < 0.03 ? zoom : zoom * f));
      pxAlvo = panX + ((area.x0 + area.x1) / 2 - (bx0 + bx1) / 2);
      pyAlvo = panY + ((area.y0 + area.y1) / 2 - (by0 + by1) / 2);
    }
    return { zAlvo, pxAlvo, pyAlvo };
  };
  let ajuste = { zAlvo: 1, pxAlvo: 0, pyAlvo: 0 };

  parar = laco(caixa, (_, dt, real) => {
    medir(real);
    if (!arrasto) {
      ang += vel * dt;
      vel += ((reduz ? 0 : 0.35) - vel) * Math.min(1, dt * 1.5);
      incl += (0 - incl) * Math.min(1, dt * 2);
    }
    tamanho += (tamanhoAlvo - tamanho) * Math.min(1, dt * 6);
    const suave = Math.min(1, dt * 5);
    zoom += (ajuste.zAlvo - zoom) * suave;
    panX += (ajuste.pxAlvo - panX) * suave;
    panY += (ajuste.pyAlvo - panY) * suave;
    giro.rotation.y = ang;
    pivo.rotation.x = pose[spec.tipo][0] + incl;
    const tg = Math.tan((camera.fov * Math.PI) / 360);
    const dist = (tamanho * 0.66) / tg;
    const z = (dist + tamanho) / zoom;
    // deslocamento em pixels vira deslocamento da câmera no plano da peça
    const porPx = (2 * z * tg) / (canvas.clientHeight || 1);
    const ox = -panX * porPx, oy = panY * porPx;
    camera.position.set(ox, oy, z);
    camera.near = z * 0.05;
    camera.far = z * 10;
    camera.updateProjectionMatrix();
    camera.lookAt(ox, oy, 0);
    pivo.updateMatrixWorld(true);
    renderer.render(scene, camera);
    ajuste = desenharCotas(performance.now());
  });
  caixa.classList.add('peca-pronta');
}

if (suporta()) {
  const pecas = document.querySelectorAll<HTMLCanvasElement>('canvas[data-cena="peca"]');
  const nuvens = document.querySelectorAll<HTMLCanvasElement>('canvas[data-cena="nuvem"]');
  if (fxLeve()) {
    // máquina fraca: a foto renderizada da peça fica; o 3D só monta se a pessoa pedir.
    // As peças decorativas do topo das páginas ficam desligadas.
    pecas.forEach((c) => {
      const caixa = c.parentElement!;
      const bt = document.createElement('button');
      bt.type = 'button';
      bt.className = 'ver-3d';
      bt.textContent = 'Girar em 3D';
      bt.addEventListener('click', () => {
        bt.remove();
        peca(c);
      });
      caixa.appendChild(bt);
      caixa.classList.add('com-ver-3d');
    });
  } else {
    // a peça do produto primeiro; as decorativas numa folga seguinte (duas montagens no mesmo
    // instante seguravam a página por mais de 1 s em notebook fraco)
    depois(() => {
      pecas.forEach(peca);
      depois(() => nuvens.forEach(nuvem), pecas.length ? 400 : 0);
    });
  }
}
