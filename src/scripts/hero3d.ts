// Home: ligação viga-pilar em 3D (Three.js). Na rolagem, parafusos entram pela chapa de
// topo, arruelas e porcas sobem girando por trás, e a câmera dá a volta na peça.
import {
  ACESFilmicToneMapping,
  Box3,
  Color,
  DirectionalLight,
  Fog,
  FrontSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
} from 'three';
import { adaptar } from '../three/desempenho';
import { fxEconomico, fxLeve } from './fx';
import { simular, type Corpo } from '../three/fisica';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { arruela, estudio, materialAco, parafuso, porca, texturaEscovada } from '../three/pecas';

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
  // aparelho modesto (poucos núcleos ou pouca memória): começa com menos pixels e menos peças soltas
  const fraco = (navigator.hardwareConcurrency || 8) <= 4 || ((navigator as any).deviceMemory || 8) <= 4;
  // ---------- frases, barra e contador: dependem só da rolagem (servem com ou sem 3D)
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const faixa = (a: number, b: number, p: number) => clamp((p - a) / (b - a));
  const suave = (t: number) => t * t * (3 - 2 * t);
  const saida = (t: number) => 1 - Math.pow(1 - t, 3);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const bar = sec.querySelector<HTMLElement>('[data-progress]');
  const hint = sec.querySelector<HTMLElement>('[data-hint]');
  const status = sec.querySelector<HTMLElement>('[data-status]');
  const progresso = () => {
    const r = sec.getBoundingClientRect();
    const total = sec.offsetHeight - innerHeight;
    return total > 0 ? clamp(-r.top / total) : 1;
  };
  // conjunto i fica pronto quando a porca termina de subir (mesma linha do tempo do 3D)
  const prontosEm = (p: number) => Array.from({ length: 6 }, (_, i) => 0.14 + i * 0.075).filter((ini) => faixa(ini + 0.09, ini + 0.17, p) >= 1).length;
  const textos = (p: number) => {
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

  // ---------- modo leve: imagem da própria cena 3D no lugar do canvas (aberta → montada na rolagem)
  let leveLigado = false;
  const modoLeve = () => {
    if (leveLigado) return;
    leveLigado = true;
    sec.classList.add('hero-leve');
    let pedido = 0;
    const atualizar = () => {
      pedido = 0;
      const p = reduz ? 1 : progresso();
      textos(p);
      sec.style.setProperty('--montada', suave(faixa(0.12, 0.6, p)).toFixed(3));
      if (status) status.textContent = `${prontosEm(p)}/6`;
    };
    addEventListener('scroll', () => pedido || (pedido = requestAnimationFrame(atualizar)), { passive: true });
    addEventListener('resize', () => pedido || (pedido = requestAnimationFrame(atualizar)), { passive: true });
    atualizar();
  };

  if (!suporta()) sec.classList.add('no-webgl');
  else if (fxLeve()) modoLeve();
  else {
    // monta o 3D depois que a página já apareceu: o título e os botões respondem na hora
    // e a montagem pesada (geometria com rosca, ambiente, sombras) não trava o primeiro toque.
    // monta logo que o código chega (sem esperar as imagens da página): o 3D aparece na hora.
    requestAnimationFrame(() => setTimeout(iniciar, 0));
  }

  // devolve a vez ao navegador entre as etapas da montagem: nenhuma etapa trava a página por muito tempo
  const pausa = () => new Promise<void>((r) => setTimeout(r, 0));

  async function iniciar() {
    const economico = fxEconomico();
    const renderer = new WebGLRenderer({ canvas, antialias: !celular && !economico, alpha: true, powerPreference: 'high-performance' });
    // travou mesmo na menor resolução: para o 3D e mostra a imagem da cena (modo leve)
    let parado = false;
    const medir = adaptar(renderer, Math.min(devicePixelRatio, celular ? 1.25 : 1.4), undefined, () => {
      parado = true;
      cancelAnimationFrame(raf);
      raf = 0;
      modoLeve();
      renderer.dispose();
    });
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;

    const scene = new Scene();
    const fundo = new Color('#141518');
    scene.fog = new Fog(fundo, 20, 56);
    const pmrem = new PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(estudio(true), 0.02).texture;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    // a luz e a estrutura não se mexem e as peças soltas não fazem sombra: o mapa de sombra
    // só precisa ser refeito quando os parafusos/porcas da montagem andam (rolagem).
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    const camera = new PerspectiveCamera(32, 1, 0.1, 120);

    await pausa();
    // ---------- materiais: aço pintado (perfis), chapa galvanizada e fixadores zincados
    const rugPerfil = texturaEscovada(21);
    rugPerfil.repeat.set(3, 3);
    // perfis e chapa ocupam quase a tela toda: material "Standard" (mesmo metal, sem a camada de
    // verniz quase invisível do Physical) custa bem menos por pixel na placa de vídeo.
    const perfil = new MeshStandardMaterial({
      color: '#4a4f57',
      metalness: 0.45,
      roughness: 0.6,
      roughnessMap: rugPerfil,
      bumpMap: rugPerfil,
      bumpScale: 0.6,
    });
    const chapa = new MeshStandardMaterial({
      color: '#8b9097',
      metalness: 0.85,
      roughness: 0.42,
      roughnessMap: texturaEscovada(5),
      envMapIntensity: 0.9,
    });
    const aco = materialAco('zincado', 2);
    aco.side = FrontSide;

    await pausa();
    // ---------- estrutura: pilar (I) + viga (I) + chapa de topo
    const estrutura = new Group();
    scene.add(estrutura);
    const caixa = (w: number, h: number, d: number, m: Material, x = 0, y = 0, z = 0) => {
      const mesh = new Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(0.03, w / 4, h / 4, d / 4)), m);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      estrutura.add(mesh);
      return mesh;
    };
    const H = 18;
    caixa(3.4, H, 0.26, perfil, 0, 0, 1.45);
    caixa(3.4, H, 0.26, perfil, 0, 0, -1.45);
    caixa(0.2, H, 2.64, perfil, 0, 0, 0);
    const zChapa = 1.58 + 0.16;
    caixa(3.0, 4.6, 0.32, chapa, 0, 0, zChapa);
    const L = 7.5;
    const zViga = zChapa + 0.16 + L / 2;
    caixa(2.6, 0.24, L, perfil, 0, 1.75, zViga);
    caixa(2.6, 0.24, L, perfil, 0, -1.75, zViga);
    caixa(0.18, 3.26, L, perfil, 0, 0, zViga);
    caixa(1.5, 0.18, 2.64, perfil, 0.85, 1.75, 0);
    caixa(1.5, 0.18, 2.64, perfil, -0.85, 1.75, 0);
    caixa(1.5, 0.18, 2.64, perfil, 0.85, -1.75, 0);
    caixa(1.5, 0.18, 2.64, perfil, -0.85, -1.75, 0);

    await pausa();
    // ---------- conjuntos parafuso + arruela + porca (modelos com rosca de verdade)
    const D = 0.34; // diâmetro do parafuso na cena
    const sombra = (o: Object3D) => {
      o.traverse((m) => {
        m.castShadow = true;
        m.receiveShadow = true;
      });
      return o;
    };
    const moldeParafuso = parafuso({ comprimento: 3.4, rosca: 1.5, pesado: true, material: aco, leve: true });
    moldeParafuso.scale.setScalar(D);
    moldeParafuso.rotation.x = Math.PI / 2; // cabeça para +z
    const moldePorca = porca({ pesada: true, material: aco, leve: true });
    moldePorca.scale.setScalar(D);
    moldePorca.rotation.x = -Math.PI / 2; // corpo para -z
    const moldeArruela = arruela({ material: aco });
    moldeArruela.scale.setScalar(D);
    moldeArruela.rotation.x = -Math.PI / 2;
    const novo = (molde: Object3D) => {
      const g = new Group();
      g.add(sombra(molde.clone()));
      return g;
    };

    const zFace = zChapa + 0.16; // face externa da chapa
    const zTras = 1.45 - 0.13; // face interna da mesa do pilar
    const furos: [number, number][] = [
      // fileiras afastadas das mesas da viga e dos enrijecedores: cabeça e arruela não encostam no aço
      [-0.95, 1.1],
      [0.95, 1.1],
      [-0.95, 0],
      [0.95, 0],
      [-0.95, -1.1],
      [0.95, -1.1],
    ];
    type Conjunto = { parafuso: Group; arruela: Group; porca: Group };
    const conjuntos: Conjunto[] = furos.map(([x, y]) => {
      const p = novo(moldeParafuso);
      p.position.set(x, y, zFace);
      const a = novo(moldeArruela);
      a.position.set(x, y, zTras - 0.06);
      const n = novo(moldePorca);
      n.position.set(x, y, zTras - 0.36);
      estrutura.add(p, a, n);
      return { parafuso: p, arruela: a, porca: n };
    });

    await pausa();
    // ---------- peças soltas ao fundo: com volume e colisão, uma não atravessa a outra
    const soltas = new Group();
    scene.add(soltas);
    const corpos: Corpo[] = [];
    const nSoltas = celular ? (fraco ? 4 : 5) : economico ? 5 : 9;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const tam = new Vector3();
    for (let i = 0; i < nSoltas; i++) {
      const tipo = i % 3;
      const g = novo(tipo === 0 ? moldeParafuso : tipo === 1 ? moldePorca : moldeArruela);
      g.traverse((m) => (m.castShadow = false));
      const esc = rnd(1.6, 3);
      g.scale.setScalar(esc);
      g.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
      new Box3().setFromObject(g).getSize(tam);
      const r = Math.max(tam.x, tam.y, tam.z) * 0.45;
      const lado = i % 2 ? 1 : -1;
      for (let k = 0; k < 40; k++) {
        g.position.set(lado * rnd(7, 18), rnd(-8, 8), rnd(-28, -8));
        if (corpos.every((c) => c.obj.position.distanceTo(g.position) > c.r + r)) break;
      }
      soltas.add(g);
      corpos.push({ obj: g, r, v: new Vector3(rnd(-0.3, 0.3), rnd(-0.3, 0.3), rnd(-0.15, 0.15)), w: new Vector3(rnd(-0.35, 0.35), rnd(-0.35, 0.35), rnd(-0.25, 0.25)) });
    }
    const limites = { x: [-20, 20] as [number, number], y: [-10, 10] as [number, number], z: [-30, -6] as [number, number] };
    // a ligação do centro também é um obstáculo
    corpos.push({ obj: estrutura, r: 6, v: new Vector3(), w: new Vector3(), fixo: true });

    await pausa();
    // ---------- luzes: chave fria com sombra + contraluz laranja
    scene.add(new HemisphereLight('#c9d2dc', '#1c1a18', 0.25));
    const chave = new DirectionalLight('#ffffff', 2.0);
    chave.position.set(7, 10, 12);
    chave.castShadow = true;
    chave.shadow.mapSize.setScalar(economico ? 512 : 1024);
    chave.shadow.camera.left = -6;
    chave.shadow.camera.right = 6;
    chave.shadow.camera.top = 6;
    chave.shadow.camera.bottom = -6;
    chave.shadow.camera.near = 2;
    chave.shadow.camera.far = 40;
    chave.shadow.bias = -0.0004;
    chave.shadow.normalBias = 0.02;
    chave.shadow.radius = 4;
    scene.add(chave);
    const recorte = new DirectionalLight('#ff7a1a', 2.6);
    recorte.position.set(-10, 4, -12);
    scene.add(recorte);
    const brilho = new PointLight('#ff6a00', 22, 26, 1.6);
    brilho.position.set(-4, -3, 6);
    scene.add(brilho);

    // ---------- tamanho
    let sujo = true; // o canvas foi limpo (mudou de tamanho): precisa desenhar de novo
    const ajustar = () => {
      sujo = true;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    new ResizeObserver(ajustar).observe(canvas);
    ajustar();

    // ---------- linha do tempo
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    if (matchMedia('(pointer: fine)').matches) {
      addEventListener('pointermove', (e) => {
        mouse.x = e.clientX / innerWidth - 0.5;
        mouse.y = e.clientY / innerHeight - 0.5;
      });
    }

    let p = reduz ? 1 : progresso();
    const alvo = new Vector3();
    const v = new Vector3();

    let tAnt = 0;
    let pSombra = -1;
    // true enquanto a rolagem ou o mouse ainda mexem na cena (aí desenha a 60 quadros)
    let mexendo = true;
    const quadro = (t: number) => {
      const pAlvo = reduz ? 1 : progresso();
      p += (pAlvo - p) * 0.12;
      if (Math.abs(p - pSombra) > 0.0005) {
        renderer.shadowMap.needsUpdate = true;
        pSombra = p;
      }
      mexendo = Math.abs(pAlvo - p) > 0.0005 || Math.abs(mouse.x - mouse.sx) + Math.abs(mouse.y - mouse.sy) > 0.002;

      // montagem
      let prontos = 0;
      conjuntos.forEach((c, i) => {
        const ini = 0.14 + i * 0.075;
        const b = saida(faixa(ini, ini + 0.1, p));
        const w = saida(faixa(ini + 0.07, ini + 0.12, p));
        const n = faixa(ini + 0.09, ini + 0.17, p);
        c.parafuso.position.z = zFace + (1 - b) * 9;
        c.parafuso.visible = b > 0.001;
        c.arruela.position.z = zTras - (1 - w) * 4;
        c.arruela.visible = w > 0.001;
        c.porca.position.z = zTras - 0.06 - (1 - saida(n)) * 5;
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
      if (!reduz) simular(corpos, Math.min(0.05, (t - (tAnt || t)) / 1000), limites);
      tAnt = t;
      soltas.position.y = -p * 6;
      brilho.intensity = 30 + Math.sin(t * 0.0012) * 8;

      renderer.render(scene, camera);

      textos(p);
    };

    // só desenha quando a seção está na tela
    let visivel = true;
    let raf = 0;
    let tQ = 0;
    let n = 0;
    let quietos = 0;
    const loop = (t: number) => {
      if (parado) return;
      raf = visivel ? requestAnimationFrame(loop) : 0;
      // movimento reduzido (opção do sistema): a cena fica montada e parada. Depois de assentar,
      // só desenha de novo se o mouse mexer ou a tela mudar de tamanho (antes eram 30 quadros/s à toa).
      if (reduz) {
        const mexe = sujo || Math.abs(mouse.x - mouse.sx) + Math.abs(mouse.y - mouse.sy) > 0.002;
        quietos = mexe ? 0 : quietos + 1;
        sujo = false;
        if (quietos > 6) {
          tQ = 0;
          return;
        }
      }
      // parada (ninguém rolando): as peças soltas flutuam devagar, 30 quadros bastam.
      // (15 quadros parecia travado para o Vitor, 16/12)
      const passo = mexendo ? 1 : 2;
      if (++n % passo) return;
      if (tQ) medir((t - tQ) / 1000 / passo);
      tQ = t;
      quadro(t);
    };
    new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      if (visivel && !raf) raf = requestAnimationFrame(loop);
    }).observe(sec!);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (visivel && !raf) raf = requestAnimationFrame(loop);
    });
    // compila os shaders em paralelo (sem congelar a página) antes do primeiro quadro
    try {
      await renderer.compileAsync(scene, camera);
    } catch {}
    raf = requestAnimationFrame(loop);
    sec!.classList.add('is-ready');
  }
}
