// Qualidade adaptativa: se o computador não aguenta 60 quadros, a cena baixa a resolução
// (e o que mais for passado em `aoBaixar`) até ficar fluida, em vez de travar a página.
// Se somar 3 s de quadros abaixo de 20 por segundo, `aoTravar` é chamado uma vez
// (a cena pode trocar o 3D por imagem) e a próxima visita já começa num modo mais leve.
import type { WebGLRenderer } from 'three';
import { fxEconomico, rebaixarFx } from '../scripts/fx';

export function adaptar(renderer: WebGLRenderer, inicio: number, aoBaixar?: (nivel: number) => void, aoTravar?: () => void) {
  // modo econômico (máquina fraca): já começa na resolução nativa da tela
  if (fxEconomico()) inicio = Math.min(inicio, 1);
  // nunca abaixo de 1 (resolução nativa da tela): abaixo disso a peça fica borrada
  const niveis = [inicio, Math.max(1, inicio * 0.8), 1].filter((v, i, a) => a.indexOf(v) === i && v <= inicio);
  let nivel = 0;
  let media = 1 / 60;
  let lentos = 0;
  let quadros = 0;
  let desistiu = false;
  renderer.setPixelRatio(niveis[0]);
  let tempo = 0;
  let tempoTravado = 0;
  return (dt: number) => {
    if (dt <= 0 || dt > 1) return; // aba voltou do fundo: ignora
    quadros++;
    tempo += dt;
    media += (dt - media) * 0.08;
    // travou mesmo (máquina muito fraca, ex.: placa de vídeo por software): conta por tempo,
    // porque a 4 quadros por segundo a contagem por quadros levaria meio minuto
    if (tempo > 2 && dt > 1 / 20) tempoTravado += dt;
    else if (dt < 1 / 30) tempoTravado = Math.max(0, tempoTravado - dt * 2);
    if (tempoTravado > 3 && !desistiu) {
      desistiu = true;
      rebaixarFx();
      aoTravar?.();
      return;
    }
    if (dt > 0.25 || quadros < 30) return; // espera os shaders compilarem
    lentos = media > 1 / 42 ? lentos + 1 : 0;
    if (lentos > 45 && nivel < niveis.length - 1) {
      nivel++;
      renderer.setPixelRatio(niveis[nivel]);
      const c = renderer.domElement;
      renderer.setSize(c.clientWidth, c.clientHeight, false);
      aoBaixar?.(nivel);
      lentos = 0;
      media = 1 / 60;
      return;
    }
  };
}
