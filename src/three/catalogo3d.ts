// Modelo 3D de cada imagem do catálogo (mesmo nome do arquivo em src/assets/produtos).
import { Group, type Object3D } from 'three';
import { arruela, barraRoscada, materialAco, parafuso, porca, type Acabamento } from './pecas';

export type Spec = { tipo: 'parafuso' | 'barra' | 'porca' | 'arruela'; acab?: Acabamento; rosca?: number; pesado?: boolean; comprimento?: number };

export const SPECS: Record<string, Spec> = {
  'parafuso-a325-rp': { tipo: 'parafuso', pesado: true, comprimento: 4.6, rosca: 1.7, acab: 'zincado' },
  'parafuso-a325-rt': { tipo: 'parafuso', pesado: true, comprimento: 4.6, acab: 'zincado' },
  'parafuso-a307': { tipo: 'parafuso', comprimento: 4.6, acab: 'zincado' },
  'parafuso-din933-58': { tipo: 'parafuso', comprimento: 4.6, acab: 'zincado' },
  'parafuso-din933-88': { tipo: 'parafuso', comprimento: 4.6, acab: 'zincado' },
  'parafuso-inox-304': { tipo: 'parafuso', comprimento: 4.6, acab: 'inox' },
  'barra-1020': { tipo: 'barra', acab: 'zincado' },
  'barra-b7': { tipo: 'barra', acab: 'zincado' },
  'barra-inox-304': { tipo: 'barra', acab: 'inox' },
  'porca-a194-2h': { tipo: 'porca', pesado: true, acab: 'zincado' },
  'porca-a563': { tipo: 'porca', pesado: true, acab: 'zincado' },
  'porca-din934-58': { tipo: 'porca', acab: 'zincado' },
  'porca-din934-88': { tipo: 'porca', acab: 'zincado' },
  'porca-inox-304': { tipo: 'porca', acab: 'inox' },
  'arruela-f436': { tipo: 'arruela', acab: 'galvanizado' },
  'arruela-a994': { tipo: 'arruela', acab: 'galvanizado' },
  'arruela-din125': { tipo: 'arruela', acab: 'zincado' },
  'arruela-inox-304': { tipo: 'arruela', acab: 'inox' },
};

export const specDe = (arquivo: string): Spec | undefined => SPECS[arquivo.replace(/\.[a-z]+$/i, '')];

/** Peça centrada na origem, eixo principal em y. */
export function montarPeca(s: Spec, leve = false): Object3D {
  const mat = materialAco(s.acab ?? 'zincado');
  let obj: Object3D;
  if (s.tipo === 'parafuso') {
    obj = parafuso({ comprimento: s.comprimento, rosca: s.rosca, pesado: s.pesado, material: mat, leve });
    obj.position.y = (s.comprimento ?? 4.6) / 2 - 0.3;
  } else if (s.tipo === 'barra') {
    obj = barraRoscada({ comprimento: 8, material: mat });
  } else if (s.tipo === 'porca') {
    obj = porca({ pesada: s.pesado, material: mat, leve });
    obj.position.y = -0.45;
  } else {
    mat.roughness = 0.4;
    mat.color.set('#9ea4ab');
    mat.clearcoat = 0.6;
    mat.clearcoatRoughness = 0.15;
    obj = arruela({ material: mat });
    obj.position.y = -0.085;
  }
  const g = new Group();
  g.add(obj);
  return g;
}
