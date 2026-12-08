// Física simples para peças soltas: cada peça é uma esfera que anda, gira e quica nas outras.
// Evita que um parafuso atravesse uma porca ou outra peça.
import { Vector3, type Object3D } from 'three';

export type Corpo = { obj: Object3D; v: Vector3; w: Vector3; r: number; fixo?: boolean };
type Faixa = [number, number];

const d = new Vector3();
const rel = new Vector3();

export function simular(corpos: Corpo[], dt: number, limites: { x: Faixa; y: Faixa; z: Faixa }) {
  for (const c of corpos) {
    if (c.fixo) continue;
    c.obj.position.addScaledVector(c.v, dt);
    c.obj.rotation.x += c.w.x * dt;
    c.obj.rotation.y += c.w.y * dt;
    c.obj.rotation.z += c.w.z * dt;
    // paredes macias: a peça volta para dentro da área
    for (const k of ['x', 'y', 'z'] as const) {
      const [a, b] = limites[k];
      if (c.obj.position[k] < a + c.r) c.v[k] += (a + c.r - c.obj.position[k]) * 0.8 * dt;
      if (c.obj.position[k] > b - c.r) c.v[k] -= (c.obj.position[k] - (b - c.r)) * 0.8 * dt;
    }
    // velocidade mínima, para a cena não parar
    const s = c.v.length();
    if (s < 0.08) c.v.multiplyScalar(s > 0 ? 0.08 / s : 0);
    if (s > 0.6) c.v.multiplyScalar(0.6 / s);
  }
  // colisão esfera-esfera: separa e devolve o impulso (choque elástico)
  for (let i = 0; i < corpos.length; i++) {
    for (let j = i + 1; j < corpos.length; j++) {
      const a = corpos[i];
      const b = corpos[j];
      if (a.fixo && b.fixo) continue;
      d.subVectors(b.obj.position, a.obj.position);
      const dist = d.length() || 0.0001;
      const min = a.r + b.r;
      if (dist >= min) continue;
      d.divideScalar(dist);
      const fora = min - dist;
      if (a.fixo) b.obj.position.addScaledVector(d, fora);
      else if (b.fixo) a.obj.position.addScaledVector(d, -fora);
      else {
        a.obj.position.addScaledVector(d, -fora / 2);
        b.obj.position.addScaledVector(d, fora / 2);
      }
      const vr = rel.subVectors(b.v, a.v).dot(d);
      if (vr < 0) {
        if (a.fixo) b.v.addScaledVector(d, -2 * vr);
        else if (b.fixo) a.v.addScaledVector(d, 2 * vr);
        else {
          a.v.addScaledVector(d, vr);
          b.v.addScaledVector(d, -vr);
        }
        // o choque troca o sentido do giro
        if (!a.fixo) a.w.multiplyScalar(-0.85);
        if (!b.fixo) b.w.multiplyScalar(-0.85);
      }
    }
  }
}
