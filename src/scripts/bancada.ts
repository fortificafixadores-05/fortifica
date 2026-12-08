// Bancada de montagem (home): uma ligação aparafusada de verdade, em escala real (mm).
// O visitante aperta a porca: cada volta avança exatamente um passo de rosca da bitola escolhida,
// a porca empurra a arruela e fecha a folga entre as chapas, e depois de encostar um giro extra
// gera a pré-carga, mostrada no medidor. Dá para explodir o conjunto, cortar ao meio para ver a
// rosca trabalhando por dentro e tocar em cada peça para saber o que ela faz.
import {
  ACESFilmicToneMapping,
  BoxGeometry,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  PerspectiveCamera,
  Plane,
  PMREMGenerator,
  Raycaster,
  Scene,
  Shape,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
} from 'three';
import { adaptar } from '../three/desempenho';
import { arruela, estudio, materialAco, parafuso, porca } from '../three/pecas';

type Bitola = { nome: string; d: number; tpi: number };
const BITOLAS: Bitola[] = [
  { nome: '1/2"', d: 12.7, tpi: 13 },
  { nome: '5/8"', d: 15.875, tpi: 11 },
  { nome: '3/4"', d: 19.05, tpi: 10 },
  { nome: '7/8"', d: 22.225, tpi: 9 },
  { nome: '1"', d: 25.4, tpi: 8 },
];
const CHAPA = 16; // espessura de cada chapa (mm)
const FOLGA = 5; // folga inicial entre as chapas (mm)
const GIRO_IDEAL = 1 / 3; // volta extra depois de encostar
const GIRO_MAX = 1 / 2;

const INFO: Record<string, [string, string]> = {
  parafuso: ['Parafuso sextavado estrutural', 'Atravessa as chapas e recebe a carga. O corpo liso fica dentro das chapas e a rosca só onde a porca trabalha.'],
  chapa: ['Chapas da ligação', 'Partes da estrutura que o conjunto prende. A porca só começa a tensionar depois que a folga entre elas fecha.'],
  arruela: ['Arruela endurecida', 'Espalha a pressão da porca e protege a chapa enquanto a porca gira.'],
  porca: ['Porca sextavada pesada', 'Cada volta avança um passo de rosca. Depois de encostar, um giro curto estica o parafuso e cria a pré-carga.'],
  chave: ['Chave estrela', 'Arraste para os lados para girar, ou use os botões.'],
};

const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const celular = matchMedia('(max-width: 760px)').matches;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const suave = (a: number, b: number, k: number) => a + (b - a) * k;
const fmt = (v: number, c = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });

function chapaGeo(x0: number, x1: number, meia: number, rFuro: number) {
  const s = new Shape();
  const r = 6;
  s.moveTo(x0 + r, -meia);
  s.lineTo(x1 - r, -meia);
  s.quadraticCurveTo(x1, -meia, x1, -meia + r);
  s.lineTo(x1, meia - r);
  s.quadraticCurveTo(x1, meia, x1 - r, meia);
  s.lineTo(x0 + r, meia);
  s.quadraticCurveTo(x0, meia, x0, meia - r);
  s.lineTo(x0, -meia + r);
  s.quadraticCurveTo(x0, -meia, x0 + r, -meia);
  const furo = new Path();
  furo.absarc(0, 0, rFuro, 0, Math.PI * 2, true);
  s.holes.push(furo);
  const b = 0.8;
  const g = new ExtrudeGeometry(s, { depth: CHAPA - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 48 });
  g.rotateX(Math.PI / 2); // extrusão vira -y
  g.translate(0, -b, 0); // ocupa y ∈ [-CHAPA, 0]
  return g;
}

function marcar(o: Object3D, peca: string) {
  o.traverse((c) => (c.userData.peca = peca));
  return o;
}

export function iniciar(raiz: HTMLElement) {
  const canvas = raiz.querySelector<HTMLCanvasElement>('canvas')!;
  const q = <T extends Element>(s: string) => raiz.querySelector<T>(s)!;
  const elFase = q<HTMLElement>('[data-b-fase]');
  const elVoltas = q<HTMLElement>('[data-b-voltas]');
  const elAvanco = q<HTMLElement>('[data-b-avanco]');
  const elPasso = q<HTMLElement>('[data-b-passo]');
  const elGiro = q<HTMLElement>('[data-b-giro]');
  const elMedidor = q<HTMLElement>('[data-b-medidor]');
  const elCarga = q<HTMLElement>('[data-b-carga]');
  const elInfoT = q<HTMLElement>('[data-b-info-t]');
  const elInfoP = q<HTMLElement>('[data-b-info-p]');
  const range = q<HTMLInputElement>('[data-b-range]');

  const renderer = new WebGLRenderer({ canvas, antialias: !celular, alpha: true, powerPreference: 'high-performance' });
  const medir = adaptar(renderer, Math.min(devicePixelRatio, celular ? 1.4 : 1.6));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.localClippingEnabled = true;
  const scene = new Scene();
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(estudio(true), 0.02).texture;
  pm.dispose();
  const key = new DirectionalLight('#ffffff', 1.2);
  key.position.set(-3, 5, 6);
  scene.add(key);
  const rim = new DirectionalLight('#ff7a1a', 1.6);
  rim.position.set(5, -2, -6);
  scene.add(rim);
  const camera = new PerspectiveCamera(28, 1, 1, 5000);

  const corte = new Plane(new Vector3(0, 0, -1), 0);
  const planos: Plane[] = [];
  const mats: Material[] = [];
  const reg = <T extends Material>(m: T) => (mats.push(m), m);

  // ----- conjunto (eixo do parafuso = -y local; a raiz deita o eixo na horizontal, cabeça à esquerda)
  const raizCena = new Group();
  raizCena.rotation.z = Math.PI / 2;
  scene.add(raizCena);

  let b = BITOLAS[2];
  let pecas: {
    parafuso: Object3D;
    chapa1: Object3D;
    chapa2: Object3D;
    arruela: Object3D;
    porca: Object3D;
    chave: Object3D;
    L: number;
    e: number;
    h: number;
    passo: number;
    s0: number; // face da porca no início (encaixada na ponta)
  } | null = null;

  const matChapa = reg(new MeshStandardMaterial({ color: '#41464d', metalness: 0.55, roughness: 0.55, clippingPlanes: planos }));
  const matChave = reg(new MeshPhysicalMaterial({ color: '#6f747b', metalness: 1, roughness: 0.4, clearcoat: 0.4, envMapIntensity: 0.9, clippingPlanes: planos }));

  function montar() {
    if (pecas) {
      for (const o of [pecas.parafuso, pecas.chapa1, pecas.chapa2, pecas.arruela, pecas.porca, pecas.chave]) raizCena.remove(o);
    }
    const d = b.d;
    const passoMm = 25.4 / b.tpi;
    const passo = passoMm / d;
    const e = 0.17 * d; // arruela
    const h = 0.98 * d; // porca pesada
    const L = 2 * CHAPA + FOLGA + e + h + 3 * passoMm;
    const Lr = L - 2 * CHAPA * 0.82;

    const mP = reg(materialAco('zincado'));
    const p = parafuso({ comprimento: L / d, rosca: Lr / d, pesado: true, passo, material: mP });
    p.scale.setScalar(d);
    marcar(p, 'parafuso');

    const rFuro = (d + 1.6) / 2;
    const c1 = marcar(new Mesh(chapaGeo(-26, 70, 28, rFuro), matChapa), 'chapa');
    const c2 = marcar(new Mesh(chapaGeo(-70, 26, 28, rFuro), matChapa), 'chapa');

    const mA = reg(materialAco('zincado'));
    mA.color = new Color('#8f959c');
    mA.roughness = 0.4;
    mA.clippingPlanes = planos;
    const a = arruela({ externo: 2.05, espessura: 0.17, material: mA });
    a.scale.setScalar(d);
    marcar(a, 'arruela');

    const mN = reg(materialAco('zincado'));
    mN.clippingPlanes = planos;
    const n = porca({ pesada: true, passo, material: mN });
    n.scale.setScalar(d);
    marcar(n, 'porca');

    // chave estrela: anel em volta da porca + cabo, no plano perpendicular ao eixo
    const chave = new Group();
    const anel = new Mesh(new TorusGeometry(1.13, 0.17, 14, 48).rotateX(Math.PI / 2), matChave);
    const cabo = new Mesh(new BoxGeometry(2.8, 0.22, 0.42), matChave);
    cabo.position.x = 1.13 + 1.4;
    chave.add(anel, cabo);
    chave.scale.setScalar(d);
    marcar(chave, 'chave');

    raizCena.add(p, c1, c2, a, n, chave);
    pecas = { parafuso: p, chapa1: c1, chapa2: c2, arruela: a, porca: n, chave, L, e, h: h, passo: passoMm, s0: L - 2 * passoMm - h };
    elPasso.textContent = `${fmt(passoMm, 2)} mm · ${b.tpi} fios/pol`;
  }

  // ----- estado físico
  let giro = 0; // voltas dadas na porca
  let alvoGiro: number | null = null;
  let explodir = 0;
  let alvoExplodir = 0;
  let cortar = false;
  const voltasAteEncostar = () => (pecas ? (pecas.s0 - (2 * CHAPA + pecas.e)) / pecas.passo : 0);
  const giroMax = () => voltasAteEncostar() + GIRO_MAX;

  function aplicar() {
    if (!pecas) return;
    const P = pecas;
    const vEnc = voltasAteEncostar();
    const g = clamp(giro, 0, giroMax());
    // face da porca (do lado da cabeça), medida ao longo do eixo a partir da cabeça
    const sPorca = Math.max(P.s0 - g * P.passo, 2 * CHAPA + P.e);
    // a porca empurra a arruela e a chapa de baixo até fechar a folga
    const sArruela = Math.min(2 * CHAPA + FOLGA, sPorca - P.e);
    const folga = sArruela - 2 * CHAPA;
    const ex = explodir;
    const ease = ex * ex * (3 - 2 * ex);
    P.parafuso.position.y = ease * (P.L * 0.9 + 20);
    P.chapa1.position.y = 0;
    P.chapa2.position.y = -(CHAPA + folga) - ease * 14;
    P.arruela.position.y = -(sArruela + P.e) - ease * 34;
    const yPorca = -(sPorca + P.h) - ease * (P.L * 0.55 + 40);
    P.porca.position.y = yPorca;
    P.porca.rotation.y = -g * Math.PI * 2;
    P.chave.position.y = yPorca + P.h / 2;
    P.chave.rotation.y = -g * Math.PI * 2 + 0.6;
    P.chave.visible = ease < 0.4;
    P.chave.scale.setScalar(b.d * (1 - ease * 0.6));

    // leitura
    const extra = Math.max(0, g - vEnc);
    const carga = clamp(extra / GIRO_IDEAL, 0, 1);
    const fechando = Math.max(0, g - (P.s0 - (2 * CHAPA + FOLGA + P.e)) / P.passo);
    let fase = 'Encaixando a rosca';
    let est = 'base';
    if (fechando > 0 && extra <= 0) fase = 'Fechando a folga entre as chapas';
    if (extra > 0) fase = 'Tensionando o parafuso';
    if (extra > 0.001 && extra < 0.02) fase = 'Encostou: junta fechada';
    if (extra >= GIRO_IDEAL - 0.01) ((fase = 'Aperto ideal'), (est = 'ok'));
    if (extra > GIRO_IDEAL + 0.06) ((fase = 'Acima do ideal: pare de apertar'), (est = 'alto'));
    elFase.textContent = fase;
    raiz.dataset.estado = est;
    elVoltas.textContent = `${fmt(Math.min(g, vEnc), 1)} de ${fmt(vEnc, 1)}`;
    elAvanco.textContent = `${fmt((P.s0 - sPorca) , 1)} mm`;
    elGiro.textContent = `${Math.round(extra * 360)}°`;
    elCarga.textContent = `${Math.round(carga * 100)}%`;
    elMedidor.style.setProperty('--carga', String(clamp(extra / GIRO_MAX, 0, 1)));
    const pos = g / giroMax();
    if (document.activeElement !== range) range.value = String(Math.round(pos * 1000));
    range.setAttribute('aria-valuetext', `${fase}, ${Math.round(carga * 100)}% de pré-carga`);
  }

  // ----- câmera
  const alvo = new Vector3();
  let orb = 0.5;
  let orbAlvo = 0.5;
  let alt = 0.26;
  let altAlvo = 0.26;
  function ajustar() {
    const w = canvas.clientWidth;
    const hh = canvas.clientHeight;
    if (!w || !hh) return;
    renderer.setSize(w, hh, false);
    camera.aspect = w / hh;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(ajustar).observe(canvas);
  ajustar();

  function quadroCamera() {
    if (!pecas) return;
    const ex = explodir * explodir * (3 - 2 * explodir);
    // centro do conjunto em x (mundo): eixo local -y vira +x
    const ini = -ex * (pecas.L * 0.9 + 20);
    const fim = pecas.L + ex * (pecas.L * 0.55 + 40) + 8;
    alvo.set((ini + fim) / 2, 0, 0);
    const span = Math.max(fim - ini + 60, celular ? 120 : 200);
    const fovV = (camera.fov * Math.PI) / 180;
    const distV = (span * 0.62) / Math.tan(fovV / 2) / Math.max(camera.aspect, 0.6);
    const dist = Math.max(distV, ((celular ? 120 : 175) * 0.5) / Math.tan(fovV / 2));
    orb = suave(orb, orbAlvo, 0.08);
    alt = suave(alt, altAlvo, 0.08);
    camera.position.set(alvo.x + Math.sin(orb) * dist * Math.cos(alt), Math.sin(alt) * dist, Math.cos(orb) * dist * Math.cos(alt));
    camera.lookAt(alvo);
    // o corte acompanha a câmera: some a metade virada para quem olha
    const dir = camera.position.clone().sub(alvo).normalize();
    dir.y = 0;
    dir.normalize();
    corte.normal.copy(dir).negate();
    corte.constant = dir.dot(alvo);
  }

  // ----- interação: arrastar para os lados gira a porca, para cima/baixo inclina
  let arrastando = false;
  let px = 0;
  let py = 0;
  let moveu = false;
  canvas.addEventListener('pointerdown', (ev) => {
    arrastando = true;
    moveu = false;
    px = ev.clientX;
    py = ev.clientY;
    alvoGiro = null;
    if (alvoExplodir > 0) ((alvoExplodir = 0), atualizarBotoes());
    canvas.setPointerCapture(ev.pointerId);
    raiz.classList.add('girando');
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!arrastando) {
      pairar(ev);
      return;
    }
    const dx = ev.clientX - px;
    const dy = ev.clientY - py;
    if (Math.abs(dx) + Math.abs(dy) > 3) moveu = true;
    px = ev.clientX;
    py = ev.clientY;
    const pxPorVolta = celular ? 160 : 240;
    // a resistência cresce depois de encostar: fica mais "duro" de girar
    const dur = giro > voltasAteEncostar() ? 0.35 : 1;
    giro = clamp(giro + (dx / pxPorVolta) * dur, 0, giroMax());
    if (ev.pointerType === 'mouse') altAlvo = clamp(altAlvo + dy * 0.004, -0.35, 0.7);
  });
  const soltar = (ev: PointerEvent) => {
    if (!arrastando) return;
    arrastando = false;
    raiz.classList.remove('girando');
    if (!moveu) escolher(ev, true);
  };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', () => ((arrastando = false), raiz.classList.remove('girando')));
  canvas.addEventListener('pointerleave', () => {
    if (!fixo) mostrar(null);
  });
  canvas.addEventListener('keydown', (ev) => {
    const passo = ev.shiftKey ? 1 : 1 / 24;
    if (ev.key === 'ArrowRight') giro = clamp(giro + passo, 0, giroMax());
    else if (ev.key === 'ArrowLeft') giro = clamp(giro - passo, 0, giroMax());
    else return;
    alvoGiro = null;
    ev.preventDefault();
  });
  range.addEventListener('input', () => {
    alvoGiro = null;
    alvoExplodir = 0;
    giro = (Number(range.value) / 1000) * giroMax();
    atualizarBotoes();
  });

  // ----- escolher peça (toque/clique) e destaque ao passar o mouse
  const ray = new Raycaster();
  const ponto = new Vector2();
  let fixo: string | null = null;
  let atual: string | null = null;
  function pecaEm(ev: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    ponto.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ponto, camera);
    const hits = ray.intersectObject(raizCena, true).filter((h) => h.object.visible && (!cortar || corte.distanceToPoint(h.point) >= 0 || h.object.userData.peca === 'parafuso'));
    return (hits[0]?.object.userData.peca as string | undefined) ?? null;
  }
  function mostrar(p: string | null) {
    if (p === atual) return;
    atual = p;
    raizCena.traverse((o) => {
      const m = (o as Mesh).material as MeshStandardMaterial | undefined;
      if (m && 'emissive' in m) m.emissive.set(p && o.userData.peca === p ? '#3a1a00' : '#000000');
    });
    const [t, d] = INFO[p ?? ''] ?? ['Toque numa peça', 'Gire a porca arrastando para os lados ou use os botões. Toque numa peça para ver o que ela faz.'];
    elInfoT.textContent = t;
    elInfoP.textContent = d;
    canvas.style.cursor = p ? 'pointer' : 'ew-resize';
  }
  function pairar(ev: PointerEvent) {
    if (ev.pointerType !== 'mouse' || fixo) return;
    mostrar(pecaEm(ev));
  }
  function escolher(ev: PointerEvent, clique: boolean) {
    const p = pecaEm(ev);
    if (clique) fixo = p && fixo !== p ? p : null;
    atual = '__';
    mostrar(fixo ?? p);
  }

  // ----- botões
  const btApertar = q<HTMLButtonElement>('[data-b-apertar]');
  const btSoltar = q<HTMLButtonElement>('[data-b-soltar]');
  const btExplodir = q<HTMLButtonElement>('[data-b-explodir]');
  const btCorte = q<HTMLButtonElement>('[data-b-corte]');
  function atualizarBotoes() {
    btExplodir.setAttribute('aria-pressed', String(alvoExplodir > 0));
    btCorte.setAttribute('aria-pressed', String(cortar));
  }
  btApertar.addEventListener('click', () => {
    alvoExplodir = 0;
    alvoGiro = voltasAteEncostar() + GIRO_IDEAL;
    atualizarBotoes();
  });
  btSoltar.addEventListener('click', () => {
    alvoExplodir = 0;
    alvoGiro = 0;
    atualizarBotoes();
  });
  btExplodir.addEventListener('click', () => {
    alvoExplodir = alvoExplodir > 0 ? 0 : 1;
    if (alvoExplodir) alvoGiro = 0;
    atualizarBotoes();
  });
  btCorte.addEventListener('click', () => {
    cortar = !cortar;
    planos.length = 0;
    if (cortar) planos.push(corte);
    mats.forEach((m) => (m.needsUpdate = true));
    orbAlvo = cortar ? 0.12 : 0.5;
    atualizarBotoes();
  });
  raiz.querySelectorAll<HTMLButtonElement>('[data-b-bitola]').forEach((bt) =>
    bt.addEventListener('click', () => {
      const nova = BITOLAS.find((x) => x.nome === bt.dataset.bBitola);
      if (!nova || nova === b) return;
      const frac = giro / Math.max(giroMax(), 0.001);
      b = nova;
      raiz.querySelectorAll('[data-b-bitola]').forEach((o) => o.setAttribute('aria-pressed', String(o === bt)));
      montar();
      planos.length = 0;
      if (cortar) planos.push(corte);
      mats.forEach((m) => (m.needsUpdate = true));
      giro = frac * giroMax();
      atual = '__';
      mostrar(fixo);
    }),
  );

  montar();
  mostrar(null);
  atualizarBotoes();
  aplicar();

  // ----- laço (só roda com a seção na tela)
  let visivel = false;
  let raf = 0;
  let ant = performance.now();
  let ocioso = 0;
  const loop = (t: number) => {
    const dt = Math.min(0.05, (t - ant) / 1000);
    medir((t - ant) / 1000);
    ant = t;
    if (alvoGiro !== null) {
      const vel = giro > voltasAteEncostar() - 0.02 ? 0.5 : 4.5; // voltas/s; mais lento no aperto final
      const dif = alvoGiro - giro;
      const passo = Math.sign(dif) * Math.min(Math.abs(dif), vel * dt * (reduz ? 4 : 1));
      giro += passo;
      if (Math.abs(alvoGiro - giro) < 1e-4) alvoGiro = null;
    }
    explodir = clamp(explodir + Math.sign(alvoExplodir - explodir) * dt * (reduz ? 6 : 1.4), 0, 1);
    if (!arrastando && !celular) {
      // leve respiração da câmera quando ninguém mexe
      ocioso += dt;
      orbAlvo = (cortar ? 0.12 : 0.5) + Math.sin(ocioso * 0.25) * 0.08;
    } else ocioso = 0;
    aplicar();
    quadroCamera();
    renderer.render(scene, camera);
    raf = visivel && !document.hidden ? requestAnimationFrame(loop) : 0;
  };
  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    if (visivel && !raf) {
      ant = performance.now();
      raf = requestAnimationFrame(loop);
    }
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && visivel && !raf) {
      ant = performance.now();
      raf = requestAnimationFrame(loop);
    }
  });
  raiz.classList.add('pronta');
}

// monta só quando a seção chega perto da tela (não pesa na abertura da página)
const el = document.querySelector<HTMLElement>('[data-bancada]');
if (el) {
  const ok = (() => {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      return false;
    }
  })();
  if (ok) {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const go = () => iniciar(el);
        'requestIdleCallback' in window ? (window as any).requestIdleCallback(go, { timeout: 600 }) : setTimeout(go, 60);
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(el);
  } else el.classList.add('sem-3d');
}
