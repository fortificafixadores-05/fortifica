// "Monte seu conjunto" (home): o visitante escolhe o conjunto (A325, A307, DIN 933, inox...),
// bitola, comprimento e acabamento e vê parafuso + arruela + porca em medida real (mm, conforme a norma),
// alinhados no mesmo eixo. Um botão manda as três peças para o orçamento.
// Leve: um canvas só, monta quando chega perto da tela e só desenha enquanto algo se move.
import { ACESFilmicToneMapping, DirectionalLight, Group, PerspectiveCamera, PMREMGenerator, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from 'three';
import { adaptar } from '../three/desempenho';
import { arruela, estudio, materialAco, parafuso, porca, type Acabamento } from '../three/pecas';
import { medida, specDe, type Spec } from '../three/catalogo3d';
import { dimensoes, mm, type DimArruela, type DimPorca } from '../three/dimensoes';
import { addItem, flyToCart, productCode, toast } from './cart';

type Prod = { id: string; nome: string; rotulo: string; tipo: string; url: string; peca: string; img: string; base: string; diameters: string[]; lengths: string[] | null; variants: [string, string, string, string][] };
type Kit = { id: string; rotulo: string; nota: string; padrao: string; bitolas: string[]; acabamentos: string[]; partes: Prod[] };

const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const celular = matchMedia('(max-width: 760px)').matches;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const ACAB: Record<string, Acabamento> = { 'Galvanizado a Fogo': 'galvanizado', 'Zincado Branco': 'zincado', Enegrecido: 'preto', Polido: 'preto', 'Natural (Polido)': 'preto', 'Inox Polido': 'inox' };


const form_ = (r: HTMLElement) => r.querySelector<HTMLFormElement>('form')!;

function iniciar(raiz: HTMLElement) {
  const KITS = JSON.parse(raiz.dataset.kits!) as Kit[];
  let kit = KITS[0];
  let [pPar, pArr, pPor] = kit.partes;
  let sPar: Spec = specDe(pPar.peca) ?? { tipo: 'parafuso' };
  const caixaBit = raiz.querySelector<HTMLElement>('[data-c-bitolas]')!;
  const selA = form_(raiz).querySelector<HTMLSelectElement>('[name="acabamento"]')!;
  const canvas = raiz.querySelector<HTMLCanvasElement>('canvas')!;
  const form = raiz.querySelector<HTMLFormElement>('form')!;
  const selL = form.querySelector<HTMLSelectElement>('[name="comprimento"]')!;
  const qtd = form.querySelector<HTMLInputElement>('[name="qtd"]')!;
  const out = (k: string) => raiz.querySelector<HTMLElement>(`[data-c-${k}]`)!;

  // ----- 3D
  const renderer = new WebGLRenderer({ canvas, antialias: !celular, alpha: true, powerPreference: 'high-performance' });
  const medir = adaptar(renderer, Math.min(devicePixelRatio, celular ? 1.3 : 1.5));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  const scene = new Scene();
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(estudio(true), 0.02).texture;
  pm.dispose();
  const luz = new DirectionalLight('#ffffff', 1.3);
  luz.position.set(3, 5, 4);
  scene.add(luz);
  const camera = new PerspectiveCamera(26, 1, 1, 8000);

  const giro = new Group(); // arrastar gira o conjunto em volta do próprio eixo
  const eixo = new Group(); // eixo do parafuso na horizontal
  eixo.rotation.z = Math.PI / 2; // +y (cabeça) vai para a esquerda
  giro.add(eixo);
  giro.rotation.set(0.3, -0.3, 0);
  scene.add(giro);

  let pecas: { p: Group; a: Group; n: Group; L: number; d: number; passo: number; h: number; e: number } | null = null;
  let monta = 0; // 0 = peças separadas, 1 = montado
  let alvo = 1;
  let alvoRot = giro.rotation.y;
  let span = 100;
  const centro = new Vector3();

  const montar = () => {
    const fd = new FormData(form);
    const bit = String(fd.get('diametro'));
    const comp = String(fd.get('comprimento'));
    const acab = ACAB[String(fd.get('acabamento'))] ?? 'galvanizado';
    const m = medida(bit, comp, sPar);
    const daN = dimensoes(pArr.id, bit) as DimArruela | undefined;
    const dn = dimensoes(pPor.id, bit) as DimPorca | undefined;
    if (!m || !m.L || !dn) return;
    const d = m.d;
    // arruela sem tabela no cadastro (inox em polegada): proporção típica só para o desenho
    const da: DimArruela = daN ?? { tipo: 'arruela', norma: '', ext: d * 2.05, int: d * 1.1, esp: d * 0.17 };
    eixo.clear();
    const matP = materialAco(acab);
    const matA = materialAco(acab);
    matA.roughness = 0.42;
    const p = parafuso({ comprimento: m.L / d, rosca: (m.rosca ?? m.L) / d, pesado: sPar.pesado, material: matP, leve: true, passo: m.passo / d });
    p.scale.setScalar(d);
    const a = arruela({ material: matA, externo: da.ext / d, interno: da.int / d, espessura: da.esp / d });
    a.scale.setScalar(d);
    const n = porca({ pesada: specDe(pPor.peca)?.pesado, material: matP, leve: true, passo: m.passo / d, chave: dn.chave / d, altura: dn.altura / d });
    n.scale.setScalar(d);
    eixo.add(p, a, n);
    pecas = { p, a, n, L: m.L, d, passo: m.passo, h: dn.altura, e: da.esp };
    // enquadramento: do topo da cabeça até a porca separada
    const cab = d * 0.7;
    const fim = m.L + d * 1.6;
    span = cab + fim;
    eixo.position.x = -(fim - cab) / 2; // o meio do conjunto fica no centro do giro
    posicionar();
    enquadrar();

    // leitura das medidas
    const un = m.metrico ? ' mm' : '';
    out('par').textContent =
      m.rosca !== undefined && m.rosca < m.L - 0.5
        ? `${bit} × ${comp}${un} · rosca ${mm(m.rosca)} mm · corpo liso ${mm(m.L - m.rosca)} mm`
        : `${bit} × ${comp}${un} · rosca total`;
    out('arr').textContent = daN
      ? `Ø ext. ${mm(da.ext)} · Ø int. ${mm(da.int)} · esp. ${da.espMin !== undefined ? `${mm(da.espMin)}–${mm(da.espMax!)}` : mm(da.esp)} mm`
      : `para parafuso ${bit} · medidas sob consulta`;
    out('por').textContent = `altura ${mm(dn.altura)} · chave ${mm(dn.chave)} · entre cantos ${mm(dn.cantos)} mm`;
    out('sobra').textContent = `${mm(m.L - (dn.altura + da.esp + 3 * m.passo))} mm`;
  };

  // porca e arruela correm pelo eixo; a porca gira conforme avança (um passo por volta)
  const posicionar = () => {
    if (!pecas) return;
    const { a, n, L, d, passo, h, e } = pecas;
    const k = ease(monta);
    const yN = -L + 3 * passo; // montado: sobram 3 fios para fora da porca
    const sepN = d * 1.9;
    const sepA = d * 1.0;
    const nY = yN - (1 - k) * sepN;
    n.position.y = nY; // porca de y a y+h
    n.rotation.y = ((nY - yN) / passo) * Math.PI * 2 * 0.15;
    a.position.y = yN + h - (1 - k) * sepA;
    void e;
  };

  const resize = () => {
    const w = canvas.clientWidth;
    const hh = canvas.clientHeight;
    if (!w || !hh) return;
    renderer.setSize(w, hh, false);
    camera.aspect = w / hh;
    camera.updateProjectionMatrix();
    enquadrar();
  };
  const enquadrar = () => {
    const fov = (camera.fov * Math.PI) / 180;
    const dist = (span * 0.68) / Math.tan(fov / 2) / Math.max(camera.aspect, 0.55);
    giro.updateMatrixWorld(true);
    const c = centro.clone();
    c.x = -span * 0.06; // compensa a inclinação: o conjunto fica no meio do palco
    camera.position.set(c.x, c.y + dist * 0.05, dist);
    camera.lookAt(c);
    camera.near = dist / 20;
    camera.far = dist * 4;
    camera.updateProjectionMatrix();
  };

  // ----- laço: só roda enquanto há movimento
  let raf = 0;
  let ant = 0;
  const loop = (t: number) => {
    const dt = Math.min(0.05, ant ? (t - ant) / 1000 : 0.016);
    ant = t;
    medir(dt);
    let mexendo = false;
    if (monta !== alvo) {
      monta = clamp(monta + Math.sign(alvo - monta) * dt * (reduz ? 8 : 0.75), 0, 1);
      posicionar();
      mexendo = true;
    }
    const dr = alvoRot - giro.rotation.y;
    if (Math.abs(dr) > 1e-4) {
      giro.rotation.y += dr * Math.min(1, dt * 10);
      mexendo = true;
    }
    renderer.render(scene, camera);
    raf = mexendo || arrasto ? requestAnimationFrame(loop) : 0;
    if (!raf) ant = 0;
  };
  const pedir = () => {
    if (!raf) raf = requestAnimationFrame(loop);
  };

  // arrastar gira o conjunto
  let arrasto: { x: number; r: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    arrasto = { x: e.clientX, r: alvoRot };
    canvas.setPointerCapture(e.pointerId);
    pedir();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!arrasto) return;
    alvoRot = arrasto.r + (e.clientX - arrasto.x) * 0.008;
    pedir();
  });
  const solta = () => (arrasto = null);
  canvas.addEventListener('pointerup', solta);
  canvas.addEventListener('pointercancel', solta);

  // ----- formulário
  // Peça existe no sistema nessa combinação? (sem lista de variantes, vale tudo)
  const existe = (p: Prod, d: string, c: string | null, a: string) => !p.variants?.length || p.variants.some((v) => v[0] === d && (c === null || v[1] === c) && v[2] === a);
  const ajustarAcabamentos = () => {
    const bit = String(new FormData(form).get('diametro'));
    const ok = kit.acabamentos.filter((a) => [pPar, pArr, pPor].every((p) => existe(p, bit, p === pPar ? null : '', a)));
    const atual = selA.value;
    selA.innerHTML = ok.map((a) => `<option>${a}</option>`).join('');
    selA.value = ok.includes(atual) ? atual : ok[0] ?? '';
    selA.dispatchEvent(new Event('lista:atualizar'));
  };
  const preencherComprimentos = () => {
    const bit = String(new FormData(form).get('diametro'));
    const acabSel = selA.value;
    const ls = (pPar.lengths ?? []).filter((l) => existe(pPar, bit, l, acabSel));
    const Lmm = (l: string) => medida(bit, l, sPar)?.L ?? 0;
    const m0 = medida(bit, ls.at(-1) ?? '', sPar);
    const dn = dimensoes(pPor.id, bit) as DimPorca | undefined;
    const da = dimensoes(pArr.id, bit) as DimArruela | undefined;
    const d = m0?.d ?? 0;
    // menor comprimento que ainda deixa pega de um diâmetro: rosca parcial → rosca + d; total → porca + arruela + 3 fios + d
    const fixo = (dn?.altura ?? d) + (da?.esp ?? d * 0.17) + 3 * (m0?.passo ?? 0) + d;
    const minimo = Math.max(fixo, m0?.rosca !== undefined && sPar.rosca !== undefined ? (medida(bit, '8"', sPar)?.rosca ?? 0) + d : 0);
    const atual = selL.value;
    selL.innerHTML = ls.map((l) => `<option value="${l.replace(/"/g, '&quot;')}">${/^\d+$/.test(l) ? l + ' mm' : l}</option>`).join('');
    const padrao = ls.find((l) => Lmm(l) >= minimo - 1e-6) ?? ls.at(-1)!;
    selL.value = atual && ls.includes(atual) && Lmm(atual) >= minimo - 1e-6 ? atual : padrao;
    selL.dispatchEvent(new Event('lista:atualizar'));
  };
  const trocarKit = (id: string) => {
    kit = KITS.find((k) => k.id === id) ?? KITS[0];
    [pPar, pArr, pPor] = kit.partes;
    sPar = specDe(pPar.peca) ?? { tipo: 'parafuso' };
    caixaBit.innerHTML = kit.bitolas
      .map((n) => `<label class="b-chip"><input type="radio" name="diametro" value='${n}'${n === kit.padrao ? ' checked' : ''} /><span>${n}</span></label>`)
      .join('');
    const acAtual = selA.value;
    selA.innerHTML = kit.acabamentos.map((a) => `<option>${a}</option>`).join('');
    if (kit.acabamentos.includes(acAtual)) selA.value = acAtual;
    selA.dispatchEvent(new Event('lista:atualizar'));
    out('par-t').textContent = pPar.rotulo;
    out('arr-t').textContent = pArr.rotulo;
    out('por-t').textContent = pPor.rotulo;
    out('nota').textContent = kit.nota;
    selL.value = '';
    ajustarAcabamentos();
    preencherComprimentos();
  };
  form.addEventListener('change', (e) => {
    const alvoEl = e.target as HTMLElement;
    if (alvoEl.getAttribute('name') === 'kit') trocarKit((alvoEl as HTMLInputElement).value);
    if (alvoEl.getAttribute('name') === 'diametro') {
      ajustarAcabamentos();
      preencherComprimentos();
    }
    if (alvoEl.getAttribute('name') === 'acabamento') preencherComprimentos();
    if (alvoEl.getAttribute('name') === 'qtd') return;
    montar();
    monta = 0.35; // reencaixa a porca para mostrar a troca
    alvo = 1;
    pedir();
  });
  raiz.querySelector('[data-c-explodir]')!.addEventListener('click', (e) => {
    alvo = alvo === 1 ? 0 : 1;
    (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(alvo === 0));
    (e.currentTarget as HTMLElement).textContent = alvo === 0 ? 'Montar' : 'Separar';
    pedir();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const bit = String(fd.get('diametro'));
    const comp = String(fd.get('comprimento'));
    const acab = String(fd.get('acabamento'));
    const n = Math.max(1, Math.round(Number(qtd.value)) || 1);
    for (const p of [pPar, pArr, pPor]) {
      const c = p.tipo === 'parafuso' ? comp : '';
      addItem({
        id: p.id,
        nome: p.nome,
        tipo: p.tipo,
        url: p.url,
        img: p.img,
        diametro: bit,
        comprimento: c,
        acabamento: acab,
        qtd: n,
        codigo: productCode({ productType: p.tipo, baseCode: p.base, diameters: p.diameters, lengths: p.lengths, variants: p.variants }, bit, c, acab),
      });
    }
    flyToCart(canvas, pPar.img);
    toast(`${n} ${n > 1 ? 'conjuntos adicionados' : 'conjunto adicionado'} ao orçamento`);
  });

  ajustarAcabamentos();
  preencherComprimentos();
  montar();
  monta = 0;
  alvo = 0;
  new ResizeObserver(() => {
    resize();
    pedir();
  }).observe(canvas);
  // a montagem acontece quando o conjunto aparece na tela
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      alvo = 1;
      pedir();
    },
    { threshold: 0.45 },
  );
  io.observe(canvas);
  raiz.classList.add('pronta');
}

const el = document.querySelector<HTMLElement>('[data-conjunto]');
if (el) {
  const ok = (() => {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      return false;
    }
  })();
  if (!ok) el.classList.add('sem-3d');
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const go = () => {
        if (ok) iniciar(el);
      };
      'requestIdleCallback' in window ? (window as any).requestIdleCallback(go, { timeout: 600 }) : setTimeout(go, 60);
    },
    { rootMargin: '500px 0px' },
  );
  io.observe(el);
}
