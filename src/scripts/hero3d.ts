// Home: ligação viga-pilar em 3D (Three.js). Na rolagem, parafusos entram pela chapa de
// topo, arruelas e porcas sobem girando por trás, e a câmera dá a volta na peça.
import {
  ACESFilmicToneMapping,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  Path,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  RepeatWrapping,
  Scene,
  Shape,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const sec = document.querySelector<HTMLElement>('[data-hero3d]');

function suporta() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

if (sec) {
  const canvas = sec.querySelector<HTMLCanvasElement>('canvas')!;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const celular = matchMedia('(max-width: 960px)').matches;
  if (!suporta()) sec.classList.add('no-webgl');
  else iniciar();

  function iniciar() {
    const renderer = new WebGLRenderer({ canvas, antialias: !celular, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, celular ? 1.5 : 1.8));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new Scene();
    const fundo = new Color('#17181b');
    scene.fog = new Fog(fundo, 20, 56);
    const pmrem = new PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new PerspectiveCamera(32, 1, 0.1, 120);

    // ---------- materiais
    const listras = (() => {
      const c = document.createElement('canvas');
      c.width = 8;
      c.height = 64;
      const g = c.getContext('2d')!;
      g.fillStyle = '#808080';
      g.fillRect(0, 0, 8, 64);
      for (let y = 0; y < 64; y += 8) {
        const gr = g.createLinearGradient(0, y, 0, y + 8);
        gr.addColorStop(0, '#202020');
        gr.addColorStop(0.5, '#f0f0f0');
        gr.addColorStop(1, '#202020');
        g.fillStyle = gr;
        g.fillRect(0, y, 8, 8);
      }
      const t = new CanvasTexture(c);
      t.wrapS = t.wrapT = RepeatWrapping;
      t.repeat.set(1, 7);
      return t;
    })();

    const aco = new MeshStandardMaterial({ color: '#d4d8dd', metalness: 1, roughness: 0.28 });
    const rosca = new MeshStandardMaterial({ color: '#c9ced4', metalness: 1, roughness: 0.38, bumpMap: listras, bumpScale: 2.2 });
    const zinco = new MeshStandardMaterial({ color: '#b9bfc6', metalness: 1, roughness: 0.34 });
    const perfil = new MeshStandardMaterial({ color: '#3b3f46', metalness: 0.55, roughness: 0.5 });
    const chapa = new MeshStandardMaterial({ color: '#e0661a', metalness: 0.35, roughness: 0.45 });

    // ---------- estrutura: pilar (I) + viga (I) + chapa de topo
    const estrutura = new Group();
    scene.add(estrutura);
    const caixa = (w: number, h: number, d: number, m: Material, x = 0, y = 0, z = 0) => {
      const mesh = new Mesh(new BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z);
      estrutura.add(mesh);
      return mesh;
    };
    const H = 18;
    // pilar: mesas viradas para +z / -z
    caixa(3.4, H, 0.26, perfil, 0, 0, 1.45);
    caixa(3.4, H, 0.26, perfil, 0, 0, -1.45);
    caixa(0.2, H, 2.64, perfil, 0, 0, 0);
    // chapa de topo da viga, encostada na mesa do pilar
    const zChapa = 1.58 + 0.16;
    caixa(3.0, 4.6, 0.32, chapa, 0, 0, zChapa);
    // viga saindo em +z
    const L = 7.5;
    const zViga = zChapa + 0.16 + L / 2;
    caixa(2.6, 0.24, L, perfil, 0, 1.75, zViga);
    caixa(2.6, 0.24, L, perfil, 0, -1.75, zViga);
    caixa(0.18, 3.26, L, perfil, 0, 0, zViga);
    // enrijecedores do pilar
    caixa(1.5, 0.18, 2.64, perfil, 0.85, 1.75, 0);
    caixa(1.5, 0.18, 2.64, perfil, -0.85, 1.75, 0);
    caixa(1.5, 0.18, 2.64, perfil, 0.85, -1.75, 0);
    caixa(1.5, 0.18, 2.64, perfil, -0.85, -1.75, 0);

    // ---------- conjuntos parafuso + arruela + porca
    const hexHead = new CylinderGeometry(0.34, 0.34, 0.24, 6).rotateX(Math.PI / 2);
    const corpo = new CylinderGeometry(0.17, 0.17, 0.75, 28).rotateX(Math.PI / 2);
    const fio = new CylinderGeometry(0.17, 0.17, 0.75, 28, 1, true).rotateX(Math.PI / 2);
    const arruelaGeo = (() => {
      const s = new Shape().absarc(0, 0, 0.36, 0, Math.PI * 2, false);
      s.holes.push(new Path().absarc(0, 0, 0.19, 0, Math.PI * 2, true));
      return new ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false, curveSegments: 36 });
    })();
    const porcaGeo = (() => {
      const s = new Shape();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
        const x = Math.cos(a) * 0.34;
        const y = Math.sin(a) * 0.34;
        if (k === 0) s.moveTo(x, y);
        else s.lineTo(x, y);
      }
      s.closePath();
      s.holes.push(new Path().absarc(0, 0, 0.17, 0, Math.PI * 2, true));
      return new ExtrudeGeometry(s, { depth: 0.28, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 24 });
    })();

    const zFace = zChapa + 0.16; // face externa da chapa
    const zTras = 1.45 - 0.13; // face interna da mesa do pilar
    const furos: [number, number][] = [
      [-0.95, 1.45],
      [0.95, 1.45],
      [-0.95, 0],
      [0.95, 0],
      [-0.95, -1.45],
      [0.95, -1.45],
    ];
    type Conjunto = { parafuso: Group; arruela: Mesh; porca: Mesh; ancora: Vector3 };
    const conjuntos: Conjunto[] = furos.map(([x, y]) => {
      const parafuso = new Group();
      const cabeca = new Mesh(hexHead, aco);
      cabeca.position.z = 0.12;
      const liso = new Mesh(corpo, aco);
      liso.position.z = -0.375;
      const roscado = new Mesh(fio, rosca);
      roscado.position.z = -1.12;
      parafuso.add(cabeca, liso, roscado);
      parafuso.position.set(x, y, zFace);
      const arruela = new Mesh(arruelaGeo, zinco);
      arruela.position.set(x, y, zTras - 0.06);
      const porca = new Mesh(porcaGeo, zinco);
      porca.position.set(x, y, zTras - 0.06 - 0.3);
      estrutura.add(parafuso, arruela, porca);
      return { parafuso, arruela, porca, ancora: new Vector3(x, y, zFace) };
    });

    // ---------- peças soltas ao fundo (profundidade)
    const soltas = new Group();
    scene.add(soltas);
    const nSoltas = celular ? 10 : 22;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    for (let i = 0; i < nSoltas; i++) {
      const g = new Group();
      const tipo = i % 3;
      if (tipo === 0) {
        const c = new Mesh(hexHead, aco);
        c.position.z = 0.12;
        const s1 = new Mesh(corpo, aco);
        s1.position.z = -0.375;
        const s2 = new Mesh(fio, rosca);
        s2.position.z = -1.12;
        g.add(c, s1, s2);
      } else if (tipo === 1) g.add(new Mesh(porcaGeo, zinco));
      else g.add(new Mesh(arruelaGeo, zinco));
      const esc = rnd(1.4, 3.2);
      g.scale.setScalar(esc);
      const lado = i % 2 ? 1 : -1;
      g.position.set(lado * rnd(7, 20), rnd(-9, 9), rnd(-30, -6));
      g.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
      g.userData.v = new Vector3(rnd(-0.3, 0.3), rnd(-0.3, 0.3), rnd(-0.2, 0.2));
      g.userData.y0 = g.position.y;
      g.userData.f = rnd(0, 6);
      soltas.add(g);
    }

    // ---------- luzes: chave fria + contraluz laranja
    scene.add(new HemisphereLight('#c9d2dc', '#24201c', 0.35));
    const chave = new DirectionalLight('#ffffff', 2.2);
    chave.position.set(8, 12, 14);
    scene.add(chave);
    const recorte = new DirectionalLight('#ff7a1a', 3.2);
    recorte.position.set(-10, 4, -12);
    scene.add(recorte);
    const brilho = new PointLight('#ff6a00', 40, 26, 1.6);
    brilho.position.set(-4, -3, 6);
    scene.add(brilho);

    // ---------- textos que acompanham as peças
    const rotulos = [...sec.querySelectorAll<HTMLElement>('[data-tag]')];
    const alvoRotulo: Record<string, Vector3> = {
      parafuso: new Vector3(0.95, 1.45, zFace + 0.25),
      arruela: new Vector3(-0.95, -1.45, zTras - 0.03),
      porca: new Vector3(0.95, 0, zTras - 0.5),
    };

    // ---------- tamanho
    const ajustar = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    new ResizeObserver(ajustar).observe(canvas);
    ajustar();

    // ---------- linha do tempo
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const faixa = (a: number, b: number, p: number) => clamp((p - a) / (b - a));
    const suave = (t: number) => t * t * (3 - 2 * t);
    const saida = (t: number) => 1 - Math.pow(1 - t, 3);
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;

    const bar = sec.querySelector<HTMLElement>('[data-progress]');
    const hint = sec.querySelector<HTMLElement>('[data-hint]');
    const status = sec.querySelector<HTMLElement>('[data-status]');
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    if (matchMedia('(pointer: fine)').matches) {
      addEventListener('pointermove', (e) => {
        mouse.x = e.clientX / innerWidth - 0.5;
        mouse.y = e.clientY / innerHeight - 0.5;
      });
    }

    const progresso = () => {
      const r = sec.getBoundingClientRect();
      const total = sec.offsetHeight - innerHeight;
      return total > 0 ? clamp(-r.top / total) : 1;
    };

    let p = reduz ? 1 : progresso();
    const alvo = new Vector3();
    const v = new Vector3();

    const quadro = (t: number) => {
      const pAlvo = reduz ? 1 : progresso();
      p += (pAlvo - p) * 0.12;

      // montagem
      let prontos = 0;
      conjuntos.forEach((c, i) => {
        const ini = 0.14 + i * 0.075;
        const b = saida(faixa(ini, ini + 0.1, p));
        const w = saida(faixa(ini + 0.07, ini + 0.12, p));
        const n = faixa(ini + 0.09, ini + 0.17, p);
        c.parafuso.position.z = zFace + (1 - b) * 9;
        c.parafuso.visible = b > 0.001;
        c.arruela.position.z = zTras - 0.06 - (1 - w) * 4;
        c.arruela.visible = w > 0.001;
        c.porca.position.z = zTras - 0.36 - (1 - saida(n)) * 5;
        c.porca.rotation.z = (1 - n) * Math.PI * 6;
        c.porca.visible = n > 0.001;
        if (n >= 1) prontos++;
      });
      if (status) status.textContent = `${prontos}/6`;

      // câmera: aberta e de frente → gira para trás do pilar → recua mostrando a ligação inteira
      const ang = mix(0.75, -0.95, suave(faixa(0.05, 0.62, p))) + mix(0, 0.55, suave(faixa(0.7, 1, p)));
      const raio = (mix(19, 10, suave(faixa(0, 0.4, p))) + mix(0, 5, suave(faixa(0.72, 1, p)))) * (celular ? 1.75 : 1);
      const alt = mix(4.5, 2.2, suave(faixa(0, 0.5, p))) + mix(0, 2.5, suave(faixa(0.72, 1, p)));
      mouse.sx += (mouse.x - mouse.sx) * 0.05;
      mouse.sy += (mouse.y - mouse.sy) * 0.05;
      const cx = Math.sin(ang) * raio + mouse.sx * 1.6;
      const cz = Math.cos(ang) * raio + 1.8;
      camera.position.set(cx, alt - mouse.sy * 1.2, cz);
      // no desktop o texto fica à esquerda: a peça é deslocada para a direita
      const desloc = celular ? 0 : mix(-2.4, -1.4, faixa(0.7, 1, p));
      alvo.set(0, celular ? -2.6 : 0.2, 1.6);
      camera.lookAt(alvo);
      camera.translateX(desloc);

      // peças soltas flutuando
      soltas.children.forEach((g) => {
        g.rotation.x += g.userData.v.x * 0.01;
        g.rotation.y += g.userData.v.y * 0.01;
        g.position.y = g.userData.y0 + Math.sin(t * 0.0004 + g.userData.f) * 0.6 - p * 6;
      });
      brilho.intensity = 30 + Math.sin(t * 0.0012) * 8;

      renderer.render(scene, camera);

      // rótulos projetados na tela
      const mostrar = p > 0.68;
      rotulos.forEach((el) => {
        const pos = alvoRotulo[el.dataset.tag!];
        v.copy(pos).project(camera);
        const x = (v.x * 0.5 + 0.5) * canvas.clientWidth;
        const y = (-v.y * 0.5 + 0.5) * canvas.clientHeight;
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        el.classList.toggle('on', mostrar && v.z < 1);
      });

      // frases e barra
      const k0 = reduz ? 1 : 1 - suave(faixa(0.06, 0.13, p));
      const k1 = reduz ? 0 : suave(faixa(0.18, 0.26, p)) * (1 - suave(faixa(0.58, 0.66, p)));
      const k2 = reduz ? 0 : suave(faixa(0.72, 0.8, p));
      sec.style.setProperty('--phrase-0', k0.toFixed(3));
      sec.style.setProperty('--phrase-1', k1.toFixed(3));
      sec.style.setProperty('--phrase-2', k2.toFixed(3));
      sec.dataset.phase = k2 > 0.5 ? '2' : k0 > 0.5 ? '0' : '1';
      if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
      if (hint) hint.style.opacity = String(1 - faixa(0.01, 0.06, p));
    };

    // só desenha quando a seção está na tela
    let visivel = true;
    let raf = 0;
    const loop = (t: number) => {
      quadro(t);
      raf = visivel ? requestAnimationFrame(loop) : 0;
    };
    new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      if (visivel && !raf) raf = requestAnimationFrame(loop);
    }).observe(sec);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (visivel && !raf) raf = requestAnimationFrame(loop);
    });
    raf = requestAnimationFrame(loop);
    sec.classList.add('is-ready');
  }
}
