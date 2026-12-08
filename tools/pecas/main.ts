// Gera as imagens do catálogo a partir dos modelos 3D (rodar com tools/render-pecas.mjs).
import { ACESFilmicToneMapping, Box3, DirectionalLight, Group, PerspectiveCamera, PMREMGenerator, Scene, SRGBColorSpace, Vector3, WebGLRenderer, Object3D } from 'three';
import { estudio } from '../../src/three/pecas';
import { SPECS, montarPeca } from '../../src/three/catalogo3d';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
const scene = new Scene();
const pmrem = new PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(estudio(), 0.01).texture;
const key = new DirectionalLight("#ffffff", 1.15);
key.position.set(-4, 6, 5);
const fill = new DirectionalLight('#dfe8ff', 0.6);
fill.position.set(5, -2, 3);
scene.add(key, fill);
const camera = new PerspectiveCamera(22, 1, 0.1, 200);

function montar(nome: string) {
  const s = SPECS[nome];
  const obj = montarPeca(s);
  if (s.tipo === 'parafuso') obj.rotation.set(0.25, -0.5, -0.72);
  else if (s.tipo === 'barra') obj.rotation.set(0.2, 0, -0.78);
  else if (s.tipo === 'porca') obj.rotation.set(0.62, 0.42, 0);
  else obj.rotation.set(0.88, 0.15, -0.22);
  const g = new Group();
  g.add(obj);
  return g;
}
let atual: Object3D | null = null;

function enquadrar(o: Object3D, margem = 1.03) {
  o.updateMatrixWorld(true);
  const box = new Box3().setFromObject(o);
  const c = box.getCenter(new Vector3());
  o.position.sub(c);
  const sz = box.getSize(new Vector3());
  const raio = Math.max(sz.x, sz.y) / 2;
  const dist = (raio * margem) / Math.tan((camera.fov * Math.PI) / 360);
  camera.position.set(0, 0, dist + sz.z);
  camera.lookAt(0, 0, 0);
}

(window as any).PECAS = Object.keys(SPECS);
(window as any).render = (nome: string) => {
  if (atual) scene.remove(atual);
  atual = montar(nome);
  scene.add(atual);
  enquadrar(atual);
  renderer.render(scene, camera);
  return canvas.toDataURL('image/png');
};
(window as any).pronto = true;
