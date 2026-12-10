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

function base(canvas: HTMLCanvasElement, quente: boolean) {
  const renderer = new WebGLRenderer({ canvas, antialias: !celular, alpha: true, powerPreference: 'high-performance' });
  const medir = adaptar(renderer, Math.min(devicePixelRatio, quente ? (celular ? 1.2 : 1.3) : celular ? 1.4 : 1.6));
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
function laco(alvo: Element, quadro: (t: number, dt: number) => void, devagar?: () => boolean) {
  let visivel = false;
  let raf = 0;
  let ant = performance.now();
  let pular = false;
  const loop = (t: number) => {
    raf = visivel && !document.hidden ? requestAnimationFrame(loop) : 0;
    if (devagar?.() && (pular = !pular)) return;
    const dt = Math.min(0.05, (t - ant) / 1000);
    ant = t;
    quadro(t, dt);
  };
  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    if (visivel && !raf) {
      ant = performance.now();
      raf = requestAnimationFrame(loop);
    }
  }).observe(alvo);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && visivel && !raf) {
      ant = performance.now();
      raf = requestAnimationFrame(loop);
    }
  });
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
  const { renderer, scene, camera, medir } = base(canvas, true);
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
  const n = celular ? 4 : 7;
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
  laco(sec, (t, dt) => {
    medir(dt);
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

type Cota = { a: Vector3; b: Vector3; texto: string; lado: number; fora?: -1 | 1 }; // fora: lado para onde o texto sai se não couber

function peca(canvas: HTMLCanvasElement) {
  const spec = specDe(canvas.dataset.peca ?? '');
  if (!spec) return;
  const caixa = canvas.parentElement!;
  const { renderer, scene, camera, medir } = base(canvas, false);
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
  let tamanho = 1;
  let tamanhoAlvo = 1;
  let maior = 0;

  const montar = (m: Medida | null, dim?: Dim) => {
    giro.clear();
    const g = new Group();
    g.add(montarPeca(spec, false, m, dim, acabAtual()));
    const sz = centralizar(g);
    giro.add(g);
    g.updateMatrixWorld(true);
    const box = new Box3().setFromObject(g);
    const ext = Math.max(sz.x, sz.y, sz.z);
    // enquadramento entre a peça atual e a maior já vista: a troca de medida aparece no tamanho
    maior = Math.max(maior, ext);
    tamanhoAlvo = Math.sqrt(ext * maior);
    cotas = [];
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
      cotas.push({ a: new Vector3(rc + gap, -h2, 0), b: new Vector3(rc + gap, h2, 0), texto: `Altura ${pol ? `${pol.altura} (${mmTxt(dim.altura)})` : mmTxt(dim.altura)}`, lado: 1 });
      cotas.push({ a: new Vector3(-r, h2, 0), b: new Vector3(r, h2, 0), texto: `Furo Ø ${nomeD}`, lado: 1 });
      cotas.push({ a: new Vector3(-dim.chave / 2, h2 + gap, 0), b: new Vector3(dim.chave / 2, h2 + gap, 0), texto: `Largura (chave) ${pol ? `${pol.chave} (${mmTxt(dim.chave)})` : mmTxt(dim.chave)}`, lado: -1 });
      cotas.push({ a: new Vector3(-rc, -h2 - gap, 0), b: new Vector3(rc, -h2 - gap, 0), texto: `Largura geral ${mmTxt(dim.cantos)} (entre cantos)`, lado: 1 });
    } else if (dim?.tipo === 'arruela') {
      const e2 = dim.esp / 2;
      const gap = Math.max(2, m.d * 0.25);
      const esp = dim.espMin !== undefined ? `${mmTxt(dim.espMin).replace(' mm', '')} a ${mmTxt(dim.espMax!)}` : mmTxt(dim.esp);
      cotas.push({ a: new Vector3(-dim.ext / 2, e2 + gap, 0), b: new Vector3(dim.ext / 2, e2 + gap, 0), texto: `Ø externo ${mmTxt(dim.ext)}`, lado: -1 });
      cotas.push({ a: new Vector3(-dim.int / 2, -e2 - gap, 0), b: new Vector3(dim.int / 2, -e2 - gap, 0), texto: `Ø interno ${mmTxt(dim.int)}`, lado: 1, fora: 1 });
      cotas.push({ a: new Vector3(dim.ext / 2 + gap, -e2, 0), b: new Vector3(dim.ext / 2 + gap, e2, 0), texto: `Espessura ${esp}`, lado: 1, fora: 1 });
    } else {
      const y = box.max.y + Math.max(2, m.d * 0.2);
      cotas.push({ a: new Vector3(-r, y, 0), b: new Vector3(r, y, 0), texto: `Para parafuso Ø ${nomeD}`, lado: -1 });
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
  const desenharCotas = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const proj = (p: Vector3) => {
      v.copy(p).applyMatrix4(pivo.matrixWorld).project(camera);
      return [(v.x * 0.5 + 0.5) * w, (-v.y * 0.5 + 0.5) * h] as const;
    };
    let html = '';
    for (const c of cotas) {
      const [x1, y1] = proj(c.a);
      const [x2, y2] = proj(c.b);
      const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      const leg = ang > 90 || ang < -90 ? ang + 180 : ang;
      const nx = -(y2 - y1);
      const ny = x2 - x1;
      const nl = Math.hypot(nx, ny) || 1;
      const tx = (nx / nl) * 5;
      const ty = (ny / nl) * 5;
      const s = c.lado * (Math.abs(ang) > 90 ? -1 : 1);
      let mx = (x1 + x2) / 2 + (nx / nl) * 11 * s;
      let my = (y1 + y2) / 2 + (ny / nl) * 11 * s;
      // texto maior que a cota: sai pela ponta indicada, para não encavalar com a vizinha
      const seg = Math.hypot(x2 - x1, y2 - y1) || 1;
      const larg = c.texto.length * 6.7;
      if (c.fora && larg + 14 > seg) {
        const ux = (x2 - x1) / seg;
        const uy = (y2 - y1) / seg;
        const k = c.fora * (seg / 2 + larg / 2 + 10);
        mx += ux * k;
        my += uy * k;
        const [ex, ey] = c.fora > 0 ? [x2, y2] : [x1, y1];
        const fx = ex + ux * c.fora * (larg + 16);
        const fy = ey + uy * c.fora * (larg + 16);
        html += `<line class="guia" x1="${ex.toFixed(1)}" y1="${ey.toFixed(1)}" x2="${fx.toFixed(1)}" y2="${fy.toFixed(1)}"/>`;
      }
      html += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/><line x1="${(x1 - tx).toFixed(1)}" y1="${(y1 - ty).toFixed(1)}" x2="${(x1 + tx).toFixed(1)}" y2="${(y1 + ty).toFixed(1)}"/><line x1="${(x2 - tx).toFixed(1)}" y1="${(y2 - ty).toFixed(1)}" x2="${(x2 + tx).toFixed(1)}" y2="${(y2 + ty).toFixed(1)}"/><text x="${mx.toFixed(1)}" y="${my.toFixed(1)}" transform="rotate(${leg.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)})">${c.texto}</text>`;
    }
    svg.innerHTML = html;
  };

  laco(caixa, (_, dt) => {
    medir(dt);
    if (!arrasto) {
      ang += vel * dt;
      vel += ((reduz ? 0 : 0.35) - vel) * Math.min(1, dt * 1.5);
      incl += (0 - incl) * Math.min(1, dt * 2);
    }
    tamanho += (tamanhoAlvo - tamanho) * Math.min(1, dt * 6);
    giro.rotation.y = ang;
    pivo.rotation.x = pose[spec.tipo][0] + incl;
    const dist = (tamanho * 0.66) / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, 0, dist + tamanho);
    camera.near = dist * 0.05;
    camera.far = dist * 10;
    camera.updateProjectionMatrix();
    camera.lookAt(0, 0, 0);
    pivo.updateMatrixWorld(true);
    renderer.render(scene, camera);
    desenharCotas();
  });
  caixa.classList.add('peca-pronta');
}

if (suporta()) {
  depois(() => {
    document.querySelectorAll<HTMLCanvasElement>('canvas[data-cena="peca"]').forEach(peca);
    document.querySelectorAll<HTMLCanvasElement>('canvas[data-cena="nuvem"]').forEach(nuvem);
  });
}
