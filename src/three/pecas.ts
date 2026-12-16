// Modelos 3D dos fixadores (parafuso, porca, arruela, barra roscada) com rosca helicoidal de verdade,
// cabeça sextavada com chanfro de 30° e materiais de aço. Usado pelas imagens do catálogo e pela home.
// Unidade: diâmetro nominal = 1.
import {
  BoxGeometry,
  MeshBasicMaterial,
  PlaneGeometry,
  Scene,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  RepeatWrapping,
  RingGeometry,
  SRGBColorSpace,
  Vector2,
  type Material,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------- texturas procedurais
function ruido(tam: number, semente: number, desenhar: (g: CanvasRenderingContext2D, r: () => number) => void) {
  let s = semente;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const c = document.createElement('canvas');
  c.width = c.height = tam;
  const g = c.getContext('2d')!;
  desenhar(g, r);
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Rugosidade com riscos finos de usinagem (escovado) e manchas leves. */
const cacheTex = new Map<number, CanvasTexture>();
export function texturaEscovada(semente = 3) {
  const c = cacheTex.get(semente);
  if (c) return c;
  const t = criarEscovada(semente);
  cacheTex.set(semente, t);
  return t;
}
function criarEscovada(semente: number) {
  return ruido(512, semente, (g, r) => {
    g.fillStyle = '#7a7a7a';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      const v = Math.floor(90 + r() * 90);
      g.strokeStyle = `rgba(${v},${v},${v},${0.08 + r() * 0.18})`;
      g.lineWidth = 0.5 + r() * 1.2;
      const y = r() * 512;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(512, y + (r() - 0.5) * 3);
      g.stroke();
    }
    for (let i = 0; i < 40; i++) {
      const x = r() * 512;
      const y = r() * 512;
      const rad = 20 + r() * 80;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      const v = r() > 0.5 ? 255 : 0;
      gr.addColorStop(0, `rgba(${v},${v},${v},0.07)`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  });
}

/** Grão fino de superfície (relevo): poros e microrrugosidade de peça zincada/galvanizada. */
let grao: CanvasTexture | null = null;
export function texturaGrao() {
  if (grao) return grao;
  grao = ruido(512, 29, (g, r) => {
    const img = g.createImageData(512, 512);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (r() - 0.5) * 70;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    // poros e pequenas marcas
    for (let i = 0; i < 1800; i++) {
      const v = r() > 0.5 ? 70 : 200;
      g.fillStyle = `rgba(${v},${v},${v},${0.25 + r() * 0.35})`;
      g.beginPath();
      g.arc(r() * 512, r() * 512, 0.6 + r() * 1.6, 0, TAU);
      g.fill();
    }
  });
  grao.repeat.set(4, 4);
  return grao;
}

/** Cor com manchas suaves (o zinco não tem tom perfeitamente uniforme). */
let manchas: CanvasTexture | null = null;
export function texturaManchas() {
  if (manchas) return manchas;
  manchas = ruido(512, 17, (g, r) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const x = r() * 512;
      const y = r() * 512;
      const rad = 10 + r() * 60;
      const v = Math.floor(200 + r() * 55);
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${v},${v},${Math.min(255, v + 3)},0.35)`);
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  });
  manchas.colorSpace = SRGBColorSpace;
  return manchas;
}

/** Cor com leves variações (zinco/galvanizado tem pequenas manchas). */
export function texturaZinco(semente = 11) {
  const t = ruido(512, semente, (g, r) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      const x = r() * 512;
      const y = r() * 512;
      const rad = 4 + r() * 26;
      const v = Math.floor(205 + r() * 50);
      g.fillStyle = `rgba(${v},${v},${Math.min(255, v + 4)},0.18)`;
      g.beginPath();
      g.arc(x, y, rad, 0, TAU);
      g.fill();
    }
  });
  t.colorSpace = SRGBColorSpace;
  return t;
}

export type Acabamento = 'zincado' | 'galvanizado' | 'enegrecido' | 'polido' | 'inox' | 'preto';

/** Acabamento do site (texto da opção) → material da peça 3D. */
export const ACAB_3D: Record<string, Acabamento> = {
  'Galvanizado a Fogo': 'galvanizado',
  'Zincado Branco': 'zincado',
  Enegrecido: 'enegrecido',
  Polido: 'polido',
  'Natural (Polido)': 'polido',
  'Inox Polido': 'inox',
};

// Aparência de cada acabamento (pesquisa 09/12 + descrição do Vitor):
// - galvanizado a fogo: camada grossa de zinco, cinza fosco e manchado (cristais), sem brilho;
// - zincado branco (eletrolítico): prata claro, levemente azulado, com verniz brilhante suave (16/12: mais claro que o galvanizado, menos brilho que o original);
// - enegrecido (óxido negro + óleo): preto uniforme com brilho acetinado de óleo;
// - polido (aço preto, sem revestimento, oleado): cinza-escuro de aço cru, meio fosco.
type Visual = { cor: string; rug: number; clear: number; clearRug: number; bump: number; env: number; manchas: 'leve' | 'forte' };
const VISUAL: Record<Acabamento, Visual> = {
  galvanizado: { cor: '#a7adb2', rug: 0.82, clear: 0, clearRug: 0.6, bump: 1.4, env: 0.75, manchas: 'forte' },
  zincado: { cor: '#d3d9e0', rug: 0.4, clear: 0.4, clearRug: 0.28, bump: 0.4, env: 0.9, manchas: 'leve' },
  enegrecido: { cor: '#1f2124', rug: 0.42, clear: 0.6, clearRug: 0.22, bump: 0.6, env: 0.9, manchas: 'leve' },
  polido: { cor: '#6b7076', rug: 0.48, clear: 0.15, clearRug: 0.4, bump: 0.8, env: 0.85, manchas: 'forte' },
  inox: { cor: '#d3d9e0', rug: 0.4, clear: 0.4, clearRug: 0.28, bump: 0.4, env: 0.9, manchas: 'leve' }, // igual ao zincado (pedido do Vitor, 16/12)
  preto: { cor: '#4a4e55', rug: 0.58, clear: 0, clearRug: 0.35, bump: 0.8, env: 0.9, manchas: 'leve' },
};

let manchasFortes: CanvasTexture | null = null;
function texturaManchasFortes() {
  if (!manchasFortes) manchasFortes = texturaZinco(23);
  return manchasFortes;
}

export function materialAco(acab: Acabamento = 'zincado', repetir = 1) {
  void repetir;
  const b = VISUAL[acab] ?? VISUAL.zincado;
  const m = new MeshPhysicalMaterial({
    color: new Color(b.cor),
    metalness: 1,
    roughness: b.rug,
    roughnessMap: texturaEscovada(),
    clearcoat: b.clear,
    clearcoatRoughness: b.clearRug,
    envMapIntensity: b.env,
    side: DoubleSide,
    // superfície real: tom manchado e grão fino em relevo (sem aspecto de plástico liso)
    map: b.manchas === 'forte' ? texturaManchasFortes() : texturaManchas(),
    bumpMap: texturaGrao(),
    bumpScale: b.bump,
  });
  return m;
}

// ---------------------------------------------------------------- rosca helicoidal
/**
 * Superfície roscada ao longo de +y, de y0 a y1. Perfil trapezoidal (ISO/UNC) com crista e raiz planas.
 * entradaInicio/entradaFim: chanfro de 45° nas pontas. saidaInicio: a rosca "nasce" do corpo liso.
 */
const cacheGeo = new Map<string, BufferGeometry>();
function memo<T extends object>(nome: string, o: T, criar: () => BufferGeometry) {
  const k = nome + JSON.stringify(o);
  let g = cacheGeo.get(k);
  if (!g) {
    g = criar();
    cacheGeo.set(k, g);
  }
  return g;
}
/** Coordenadas de textura (sem elas o grão e as manchas não aparecem na peça).
 *  cilíndrica: em volta do eixo y; plana: projeção de cima (faces planas). */
function mapearUV(g: BufferGeometry, modo: 'cil' | 'plana', escala = 1) {
  const p = g.getAttribute('position');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (modo === 'cil') {
      uv[i * 2] = ((Math.atan2(-z, x) + Math.PI) / TAU) * escala * 1.6;
      uv[i * 2 + 1] = (y / Math.PI) * 1.6;
    } else {
      uv[i * 2] = x / Math.PI + 0.5;
      uv[i * 2 + 1] = z / Math.PI + 0.5;
    }
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  return g;
}

export function geometriaRosca(o: Parameters<typeof criarRosca>[0]) {
  return memo('r', o, () => criarRosca(o));
}
function criarRosca(o: {
  r: number;
  passo: number;
  y0: number;
  y1: number;
  interna?: boolean;
  chanfroInicio?: boolean;
  chanfroFim?: boolean;
  saidaInicio?: boolean;
  seg?: number;
  porPasso?: number;
}) {
  const { r, passo, y0, y1 } = o;
  const prof = passo * 0.54;
  const rMin = r - prof;
  const N = o.seg ?? 120;
  const porPasso = o.porPasso ?? 20;
  const linhas = Math.max(2, Math.ceil(((y1 - y0) / passo) * porPasso));
  const pos = new Float32Array((N + 1) * (linhas + 1) * 3);
  const perfil = (t: number) => {
    // 0 = raiz, 1 = crista
    if (t < 0.125) return 1;
    if (t < 0.4375) return 1 - (t - 0.125) / 0.3125;
    if (t < 0.6875) return 0;
    return (t - 0.6875) / 0.3125;
  };
  let k = 0;
  for (let j = 0; j <= linhas; j++) {
    const y = y0 + ((y1 - y0) * j) / linhas;
    for (let i = 0; i <= N; i++) {
      const th = (TAU * i) / N;
      let f = (y / passo + th / TAU) % 1;
      if (f < 0) f += 1;
      let p = perfil(f);
      // suaviza levemente as quinas do perfil
      p = p * p * (3 - 2 * p) * 0.35 + p * 0.65;
      let rr: number;
      if (o.interna) {
        rr = rMin + prof * (1 - p) + prof * 0.12; // furo da porca: crista para dentro
      } else {
        rr = rMin + prof * p;
        if (o.saidaInicio) {
          const s = clamp((y - y0) / (passo * 1.6), 0, 1);
          rr = r - (r - rr) * s;
        }
        if (o.chanfroInicio) rr = Math.min(rr, rMin - passo * 0.05 + (y - y0));
        if (o.chanfroFim) rr = Math.min(rr, rMin - passo * 0.05 + (y1 - y));
      }
      pos[k++] = Math.cos(th) * rr;
      pos[k++] = y;
      pos[k++] = -Math.sin(th) * rr;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < linhas; j++) {
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i;
      const b = a + 1;
      const c = a + (N + 1);
      const d = c + 1;
      if (o.interna) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
  }
  let g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(idx);
  g = mergeVertices(g, 1e-5);
  g.computeVertexNormals();
  mapearUV(g, 'cil', 2 * o.r);
  return g;
}

// ---------------------------------------------------------------- sextavado com chanfro
/** Prisma sextavado (eixo y, de 0 a h) com chanfro cônico de 30° em cima e/ou embaixo. */
export function geometriaSextavado(o: { s: number; h: number; chanfroTopo?: boolean; chanfroBase?: boolean; seg?: number }) {
  const a0 = o.s / 2;
  const rc0 = a0 * 0.97;
  const geo = memo('h', o, () => criarSextavado(o));
  return { geo, rTopo: o.chanfroTopo ? rc0 : a0, rBase: o.chanfroBase ? rc0 : a0 };
}
function criarSextavado(o: { s: number; h: number; chanfroTopo?: boolean; chanfroBase?: boolean; seg?: number }) {
  const a = o.s / 2; // apótema
  const M = o.seg ?? 6 * 28;
  const rc = a * 0.97; // diâmetro onde o chanfro começa
  const k = 1 / Math.tan(Math.PI / 6); // 30°
  // linhas mais densas perto das bordas, onde o chanfro desenha os arcos
  const ys: number[] = [];
  const nB = 26;
  for (let i = 0; i <= nB; i++) ys.push(((a / Math.cos(Math.PI / 6) - rc) / k) * 1.15 * (i / nB));
  const yb = ys[ys.length - 1];
  const meio = o.h - 2 * yb;
  for (let i = 1; i < 4; i++) ys.push(yb + (meio * i) / 4);
  for (let i = nB; i >= 0; i--) ys.push(o.h - ((a / Math.cos(Math.PI / 6) - rc) / k) * 1.15 * (i / nB));
  const pos: number[] = [];
  for (const y of ys) {
    for (let i = 0; i <= M; i++) {
      const th = (TAU * i) / M;
      const loc = ((th + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6;
      let r = a / Math.cos(loc);
      if (o.chanfroTopo) r = Math.min(r, rc + (o.h - y) * k);
      if (o.chanfroBase) r = Math.min(r, rc + y * k);
      pos.push(Math.cos(th) * r, y, -Math.sin(th) * r);
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < ys.length - 1; j++) {
    for (let i = 0; i < M; i++) {
      const p = j * (M + 1) + i;
      const q = p + M + 1;
      idx.push(p, p + 1, q, p + 1, q + 1, q);
    }
  }
  let g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g = mergeVertices(g, 1e-5);
  g.computeVertexNormals();
  mapearUV(g, 'cil', 2 * a);
  return g;
}

/** Face plana sextavada (no plano y = 0), mesmos vértices do prisma; normal para baixo. */
function tampaSextavada(a: number, M = 6 * 28) {
  const pos: number[] = [0, 0, 0];
  for (let i = 0; i <= M; i++) {
    const th = (TAU * i) / M;
    const loc = ((th + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6;
    const r = a / Math.cos(loc);
    pos.push(Math.cos(th) * r, 0, -Math.sin(th) * r);
  }
  const idx: number[] = [];
  for (let i = 1; i <= M; i++) idx.push(0, i, i + 1);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  mapearUV(g, 'plana');
  return g;
}

// ---------------------------------------------------------------- peças
export type OpParafuso = {
  comprimento?: number; // corpo, em diâmetros
  rosca?: number; // comprimento roscado; = comprimento → rosca total
  pesado?: boolean; // cabeça estrutural (A325)
  passo?: number;
  material: Material;
  leve?: boolean; // menos polígonos (animações em tempo real)
};

/** Parafuso sextavado. Cabeça para +y, ponta em y = -comprimento. */
export function parafuso(o: OpParafuso) {
  const L = o.comprimento ?? 4.5;
  const Lr = Math.min(L, o.rosca ?? L);
  const passo = o.passo ?? 0.135;
  const s = o.pesado ? 1.625 : 1.5;
  const kc = o.pesado ? 0.63 : 0.65;
  const g = new Group();
  const voltas = Lr / passo;
  const q = o.leve ? { seg: 40, porPasso: 8 } : { seg: voltas > 50 ? 80 : 120, porPasso: Math.round(clamp(2400 / voltas, 6, 20)) };
  const cab = geometriaSextavado({ s, h: kc, chanfroTopo: true, seg: o.leve ? 6 * 20 : undefined });
  const cabeca = new Mesh(cab.geo, o.material);
  g.add(cabeca);
  const topo = new Mesh(new CircleGeometry(cab.rTopo + 0.002, 120).rotateX(-Math.PI / 2), o.material);
  topo.position.y = kc;
  g.add(topo);
  // face de apoio (arruela integrada) embaixo da cabeça
  const apoio = new Mesh(new CylinderGeometry(s * 0.47, s * 0.47, 0.035, 120), o.material);
  apoio.position.y = -0.0175;
  g.add(apoio);
  const fundo = new Mesh(tampaSextavada(s / 2), o.material);
  fundo.position.y = 0.0005;
  g.add(fundo);

  const liso = L - Lr;
  if (liso > 0.01) {
    const corpo = new Mesh(new CylinderGeometry(0.5, 0.5, liso, 120, 1, true), o.material);
    corpo.position.y = -liso / 2 - 0.035;
    g.add(corpo);
  }
  const yFim = -L;
  const yIni = -L + Lr - (liso > 0.01 ? 0.035 : 0.035);
  const rosca = new Mesh(
    geometriaRosca({ r: 0.5, passo, y0: yFim, y1: yIni, chanfroInicio: true, ...q }),
    o.material,
  );
  g.add(rosca);
  const ponta = new Mesh(new CircleGeometry(0.5 - passo * 0.6, 120).rotateX(Math.PI / 2), o.material);
  ponta.position.y = yFim;
  g.add(ponta);
  return g;
}

/** Barra roscada ao longo de y, centrada na origem. */
export function barraRoscada(o: { comprimento?: number; passo?: number; material: Material; leve?: boolean }) {
  const L = o.comprimento ?? 9;
  const passo = o.passo ?? 0.135;
  const g = new Group();
  const voltas = L / passo;
  g.add(
    new Mesh(
      geometriaRosca({
        r: 0.5,
        passo,
        y0: -L / 2,
        y1: L / 2,
        chanfroInicio: true,
        chanfroFim: true,
        seg: o.leve ? 40 : voltas > 50 ? 80 : 120,
        porPasso: o.leve ? 8 : Math.round(clamp(2400 / voltas, 6, 16)),
      }),
      o.material,
    ),
  );
  for (const y of [-L / 2, L / 2]) {
    const t = new Mesh(new CircleGeometry(0.5 - passo * 0.6, 120).rotateX(y < 0 ? Math.PI / 2 : -Math.PI / 2), o.material);
    t.position.y = y;
    g.add(t);
  }
  return g;
}

/** Porca sextavada (furo no eixo y), de y = 0 a y = altura. */
export function porca(o: { pesada?: boolean; passo?: number; material: Material; leve?: boolean; chave?: number; altura?: number }) {
  const s = o.chave ?? (o.pesada ? 1.625 : 1.5);
  const h = o.altura ?? (o.pesada ? 0.98 : 0.84);
  const passo = o.passo ?? 0.135;
  const g = new Group();
  const hex = geometriaSextavado({ s, h, chanfroTopo: true, chanfroBase: true, seg: o.leve ? 6 * 20 : undefined });
  g.add(new Mesh(hex.geo, o.material));
  const rFuro = 0.5 - passo * 0.54 + passo * 0.12;
  const esc = 0.07; // escareado da entrada do furo
  for (const [y, sinal] of [
    [h, 1],
    [0, -1],
  ] as const) {
    const face = new Mesh(new RingGeometry(rFuro + esc + 0.02, hex.rTopo + 0.002, 120, 1).rotateX(sinal > 0 ? -Math.PI / 2 : Math.PI / 2), o.material);
    face.position.y = y;
    g.add(face);
    // cone do escareado
    const pts = [new Vector2(rFuro + esc + 0.02, 0), new Vector2(rFuro + 0.04, -esc)];
    const cone = new Mesh(new LatheGeometry(sinal > 0 ? pts : pts.reverse(), 120), o.material);
    cone.material = o.material;
    if (sinal > 0) cone.position.y = y;
    else {
      cone.rotation.x = Math.PI;
      cone.position.y = y;
    }
    g.add(cone);
  }
  const furo = new Mesh(geometriaRosca({ r: 0.5, passo, y0: 0.06, y1: h - 0.06, interna: true, ...(o.leve ? { seg: 40, porPasso: 8 } : {}) }), o.material);
  g.add(furo);
  return g;
}

/** Arruela lisa (eixo y), de y = 0 a y = espessura. */
export function arruela(o: { externo?: number; interno?: number; espessura?: number; material: Material }) {
  const R = (o.externo ?? 2.05) / 2;
  const ri = (o.interno ?? 1.1) / 2;
  const e = o.espessura ?? 0.17;
  const q = 0.018; // arredondamento das quinas
  const pts: Vector2[] = [];
  const canto = (cx: number, cy: number, a0: number) => {
    for (let i = 0; i <= 5; i++) {
      const a = a0 + (i / 5) * (Math.PI / 2);
      pts.push(new Vector2(cx + Math.cos(a) * q, cy + Math.sin(a) * q));
    }
  };
  // contorno no sentido anti-horário visto de fora: furo embaixo → borda externa embaixo → em cima → furo em cima
  canto(ri + q, q, Math.PI);
  canto(R - q, q, -Math.PI / 2);
  canto(R - q, e - q, 0);
  canto(ri + q, e - q, Math.PI / 2);
  pts.push(pts[0].clone());
  let geo: BufferGeometry = new LatheGeometry(pts.reverse(), 160);
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  geo = mergeVertices(geo, 1e-5);
  geo.computeVertexNormals();
  mapearUV(geo, 'plana');
  const m = new Mesh(geo, o.material);
  (o.material as MeshPhysicalMaterial).side = DoubleSide;
  const g = new Group();
  g.add(m);
  return g;
}

/**
 * Estúdio fotográfico para reflexos: fundo escuro e softboxes brancas (como foto de catálogo).
 * Use com PMREMGenerator.fromScene(estudio()).
 */
export function estudio(quente = false) {
  const sc = new Scene();
  const sala = new Mesh(new BoxGeometry(30, 30, 30), new MeshBasicMaterial({ color: '#80858c', side: BackSide }));
  sc.add(sala);
  const luz = (w: number, h: number, x: number, y: number, z: number, cor: string, f = 1) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(f), side: DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    sc.add(m);
  };
  luz(18, 8, 0, 13, 2, '#ffffff', 2.0); // teto
  luz(6, 16, -13, 2, 4, '#ffffff', 1.7); // lateral esquerda
  luz(5, 16, 13, 1, -2, '#ffffff', 1.2); // lateral direita
  luz(16, 5, 0, -2, 13, '#f2f5f9', 1.0); // frente
  luz(16, 1.2, 0, 3.5, 13, '#101114', 1); // faixas escuras: dão o contraste do metal
  luz(1.4, 16, 9, 0, 9, '#101114', 1);
  luz(18, 6, 0, -13, 0, '#26282c', 1); // chão
  luz(6, 6, 6, 6, -13, quente ? '#ff7a1a' : '#ffffff', quente ? 2.4 : 1.0); // contra-luz
  return sc;
}
