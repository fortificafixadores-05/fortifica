// Qualidade adaptativa: se o computador não aguenta 60 quadros, a cena baixa a resolução
// (e o que mais for passado em `aoBaixar`) até ficar fluida, em vez de travar a página.
import type { WebGLRenderer } from 'three';

export function adaptar(renderer: WebGLRenderer, inicio: number, aoBaixar?: (nivel: number) => void) {
  // nunca abaixo de 1 (resolução nativa da tela): abaixo disso a peça fica borrada
  const niveis = [inicio, Math.max(1, inicio * 0.8), 1].filter((v, i, a) => a.indexOf(v) === i && v <= inicio);
  let nivel = 0;
  let media = 1 / 60;
  let lentos = 0;
  let quadros = 0;
  renderer.setPixelRatio(niveis[0]);
  return (dt: number) => {
    if (dt <= 0 || dt > 0.25) return; // aba voltou do fundo: ignora
    quadros++;
    media += (dt - media) * 0.08;
    if (quadros < 30) return; // espera os shaders compilarem
    lentos = media > 1 / 42 ? lentos + 1 : 0;
    if (lentos > 45 && nivel < niveis.length - 1) {
      nivel++;
      renderer.setPixelRatio(niveis[nivel]);
      const c = renderer.domElement;
      renderer.setSize(c.clientWidth, c.clientHeight, false);
      aoBaixar?.(nivel);
      lentos = 0;
      media = 1 / 60;
    }
  };
}
