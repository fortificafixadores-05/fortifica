// Modo de desempenho decidido no <head> (Base.astro): 'completo' | 'medio' | 'leve'.
// Os scripts de 3D e efeitos leem daqui para ficar mais baratos em máquinas fracas.
export type NivelFx = 'completo' | 'medio' | 'leve';

export const nivelFx = (): NivelFx => (document.documentElement.dataset.fx as NivelFx) || 'completo';
export const fxLeve = () => nivelFx() === 'leve';
/** medio ou leve: 3D sem antialias, resolução 1, menos peças, sem rolagem suave. */
export const fxEconomico = () => nivelFx() !== 'completo';

/**
 * O 3D travou mesmo na menor resolução: a próxima visita (por 14 dias) começa um modo abaixo.
 * Não mexe em escolha manual (?fx=...).
 */
export function rebaixarFx() {
  try {
    const salvo = JSON.parse(localStorage.getItem('fx-nivel') || 'null');
    if (salvo?.manual && salvo.ate > Date.now()) return;
    const n = nivelFx() === 'completo' ? 'medio' : 'leve';
    localStorage.setItem('fx-nivel', JSON.stringify({ n, ate: Date.now() + 14 * 864e5 }));
  } catch {}
}
