// Cenas 3D das páginas internas (three.js):
//  - [data-cena="nuvem"]: fixadores flutuando em profundidade no topo das páginas, com destaque
//    girando (data-destaque = imagem da peça) e reação ao mouse e à rolagem.
//  - [data-cena="peca"]: visualizador da peça do produto (data-peca), gira sozinho e com o arrasto.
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
import { estudio } from '../three/pecas';
import { SPECS, montarPeca, specDe } from '../three/catalogo3d';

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

function base(canvas: HTMLCanvasElement, quente: boolean) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, celular ? 1.5 : 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  const scene = new Scene();
  scene.environment = new PMREMGenerator(renderer).fromScene(estudio(quente), 0.02).texture;
  const key = new DirectionalLight('#ffffff', 1.4);
  key.position.set(-4, 6, 5);
  scene.add(key);
  if (quente) {
    const rim = new DirectionalLight('#ff7a1a', 2.6);
    rim.position.set(6, 2, -6);
    scene.add(rim);
  }
  const camera = new PerspectiveCamera(30, 1, 0.1, 200);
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
  return { renderer, scene, camera };
}

function laco(alvo: Element, quadro: (t: number) => void) {
  let visivel = false;
  let raf = 0;
  const loop = (t: number) => {
    quadro(t);
    raf = visivel && !document.hidden ? requestAnimationFrame(loop) : 0;
  };
  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    if (visivel && !raf) raf = requestAnimationFrame(loop);
  }).observe(alvo);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && visivel && !raf) raf = requestAnimationFrame(loop);
  });
}

const mouse = { x: 0, y: 0 };
addEventListener('pointermove', (e) => {
  mouse.x = e.clientX / innerWidth - 0.5;
  mouse.y = e.clientY / innerHeight - 0.5;
});

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function centralizar(o: Object3D) {
  o.updateMatrixWorld(true);
  const box = new Box3().setFromObject(o);
  const c = box.getCenter(new Vector3());
  o.children.forEach((ch) => ch.position.sub(c));
  return box.getSize(new Vector3());
}

// ---------------------------------------------------------------- nuvem de peças
function nuvem(canvas: HTMLCanvasElement) {
  const sec = canvas.closest<HTMLElement>('section') ?? canvas;
  const { renderer, scene, camera } = base(canvas, true);
  camera.position.set(0, 0, 16);

  const destaqueNome = canvas.dataset.destaque;
  const nomes = Object.keys(SPECS);
  const grupo = new Group();
  scene.add(grupo);

  // peça em destaque (páginas de linha): grande, girando devagar
  let destaque: Object3D | null = null;
  if (destaqueNome && specDe(destaqueNome)) {
    const g = new Group();
    g.add(montarPeca(specDe(destaqueNome)!, false));
    const sz = centralizar(g);
    const pivo = new Group();
    pivo.add(g);
    pivo.scale.setScalar(6.2 / Math.max(sz.x, sz.y, sz.z));
    pivo.rotation.set(0.5, 0, -0.6);
    destaque = pivo;
    grupo.add(pivo);
  }

  const n = celular ? 7 : 14;
  const soltas: Group[] = [];
  for (let i = 0; i < n; i++) {
    const nome = destaqueNome && i % 2 === 0 ? destaqueNome.replace(/\.[a-z]+$/, '') : nomes[(i * 5) % nomes.length];
    const g = new Group();
    g.add(montarPeca(SPECS[nome] ?? SPECS['parafuso-a325-rp'], true));
    centralizar(g);
    const esc = rnd(0.45, 1.1);
    g.scale.setScalar(esc);
    g.position.set(rnd(-2, 12), rnd(-5.5, 5.5), rnd(-22, destaque ? -4 : 2));
    g.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
    g.userData = { v: new Vector3(rnd(-0.4, 0.4), rnd(-0.4, 0.4), rnd(-0.3, 0.3)), y0: g.position.y, f: rnd(0, 6) };
    soltas.push(g);
    grupo.add(g);
  }

  const sm = { x: 0, y: 0 };
  laco(sec, (t) => {
    const r = sec.getBoundingClientRect();
    const rol = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
    sm.x += (mouse.x - sm.x) * 0.05;
    sm.y += (mouse.y - sm.y) * 0.05;
    const desloc = celular ? 0 : 5.2;
    camera.position.set(desloc * 0.15 + sm.x * 1.8, -sm.y * 1.2 - rol * 2, 16);
    camera.lookAt(desloc * 0.15, -rol * 1.5, 0);
    if (celular) grupo.position.set(3.2, 3.2, -7);
    else grupo.position.x = desloc;
    const k = reduz ? 0 : 1;
    if (destaque) {
      destaque.rotation.y = t * 0.00025 * k + rol * 2.4;
      destaque.rotation.x = 0.5 + Math.sin(t * 0.0004) * 0.08 * k;
    }
    soltas.forEach((g) => {
      g.rotation.x += g.userData.v.x * 0.01 * k;
      g.rotation.y += g.userData.v.y * 0.01 * k;
      g.position.y = g.userData.y0 + Math.sin(t * 0.0004 + g.userData.f) * 0.5 * k + rol * 3;
    });
    renderer.render(scene, camera);
  });
  sec.classList.add('cena-pronta');
}

// ---------------------------------------------------------------- peça do produto
function peca(canvas: HTMLCanvasElement) {
  const spec = specDe(canvas.dataset.peca ?? '');
  if (!spec) return;
  const caixa = canvas.parentElement!;
  const { renderer, scene, camera } = base(canvas, false);
  const g = new Group();
  g.add(montarPeca(spec, false));
  const sz = centralizar(g);
  const pivo = new Group();
  pivo.add(g);
  pivo.scale.setScalar(4.2 / Math.max(sz.x, sz.y, sz.z));
  const inclin = spec.tipo === 'porca' || spec.tipo === 'arruela' ? 0.75 : 0.25;
  const giroZ = spec.tipo === 'parafuso' || spec.tipo === 'barra' ? -0.75 : 0;
  scene.add(pivo);
  camera.position.set(0, 0, 9.5);
  camera.lookAt(0, 0, 0);

  let ang = 0.6;
  let vel = reduz ? 0 : 0.004;
  let arrasto: { x: number; a: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    arrasto = { x: e.clientX, a: ang };
    canvas.setPointerCapture(e.pointerId);
    caixa.classList.add('arrastando');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!arrasto) return;
    const nv = arrasto.a + (e.clientX - arrasto.x) * 0.012;
    vel = (nv - ang) * 0.6;
    ang = nv;
  });
  const soltar = () => {
    arrasto = null;
    caixa.classList.remove('arrastando');
  };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);

  laco(caixa, () => {
    if (!arrasto) {
      ang += vel;
      vel += ((reduz ? 0 : 0.004) - vel) * 0.04;
    }
    pivo.rotation.set(inclin, 0, giroZ);
    pivo.rotateOnWorldAxis(new Vector3(0, 1, 0), ang);
    renderer.render(scene, camera);
  });
  caixa.classList.add('peca-pronta');
}

if (suporta()) {
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-cena="nuvem"]').forEach(nuvem);
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-cena="peca"]').forEach(peca);
}
