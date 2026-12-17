/* Páginas por setor (/setores/<slug>/). Só linhas que já estão no catálogo. */
import type { Pergunta } from './faq';
import { todasPerguntas } from './faq';

export type Setor = {
  slug: string;
  nome: string;
  titulo: string; // título da página (H1)
  seo: string; // descrição para busca
  lead: string;
  quando: string; // parágrafo "como escolher"
  produtos: { id: string; nota: string }[];
  dicas: string[];
  perguntas: string[]; // ids de FAQ reaproveitados
};

export const SETORES: Setor[] = [
  {
    slug: 'estruturas-metalicas',
    nome: 'Estruturas metálicas',
    titulo: 'Parafusos para estruturas metálicas e galpões.',
    seo: 'Parafusos ASTM A325, porcas A194 2H, arruelas F436 e A307 para estruturas metálicas, galpões e ligações estruturais. Galvanizado a fogo, rosca parcial e total.',
    lead: 'Conjuntos estruturais ASTM para ligações de vigas, pilares, terças e contraventos, com a medida e o acabamento que o projeto pede.',
    quando:
      'Nas ligações que transmitem esforço, o projeto estrutural define a classe do parafuso, o acabamento e o tipo de aperto. O A325 é o parafuso estrutural de alta resistência e vai sempre acompanhado de porca A194 2H e arruela F436. Para ligações secundárias, como terças, correntes e fixação de acessórios, o A307 costuma atender.',
    produtos: [
      { id: 'a325-rp', nota: 'Ligações estruturais. O corpo liso fica no plano de corte.' },
      { id: 'a325-rt', nota: 'Pacotes de chapas finos, quando o projeto pede rosca total.' },
      { id: 'a194-2h', nota: 'Porca pesada que acompanha o A325.' },
      { id: 'f436', nota: 'Arruela estrutural endurecida do conjunto A325.' },
      { id: 'a307', nota: 'Ligações secundárias, terças e acessórios.' },
      { id: 'barra-b7', nota: 'Barra roscada A193 B7 de 1 m, para tirantes e fixações de maior carga.' },
    ],
    dicas: [
      'Parafuso, porca e arruela do mesmo conjunto: A325 com A194 2H e F436.',
      'Em áreas externas, a norma prevê para o A325 a galvanização a fogo; confirme com o projeto se ele aceita outros acabamentos.',
      'O aperto do A325 é por pré-carga (giro da porca), conforme o projeto e a especificação de montagem.',
      'Mande a lista de materiais do projeto: a equipe confere bitola, comprimento e acabamento.',
    ],
    perguntas: ['a325-x-a307', 'porca-arruela-a325', 'aperto-a325'],
  },
  {
    slug: 'construcao-civil',
    nome: 'Construção civil',
    titulo: 'Fixadores para construção civil e obras.',
    seo: 'Parafusos A307, barra roscada SAE 1020, porcas A563 e arruelas para construção civil e obras. Galvanizado a fogo, zincado e natural, com orçamento pelo WhatsApp.',
    lead: 'Parafusos, barras roscadas, porcas e arruelas para formas, andaimes, fixações e montagens de obra, em polegada e métrico.',
    quando:
      'Em obra, o mais comum é o uso geral: parafusos A307 e DIN 933, barra roscada cortada na medida e porcas e arruelas do mesmo sistema de rosca. O acabamento depende de onde a peça fica: galvanizado a fogo para áreas externas, zincado para áreas abrigadas e natural quando a peça será pintada ou embutida.',
    produtos: [
      { id: 'a307', nota: 'Uso geral em polegada: fixações e montagens.' },
      { id: 'a563', nota: 'Porca sextavada para parafusos A307 e barras.' },
      { id: 'a994-lisa', nota: 'Arruela lisa em polegada.' },
      { id: 'barra-1020', nota: 'Barra roscada SAE 1020 em 1 m e 3 m, para tirantes e fixações.' },
      { id: 'parafuso-din933-5-8', nota: 'Parafuso métrico de rosca inteira, classe 5.8.' },
      { id: 'porca-din934-5-8', nota: 'Porca métrica para o parafuso 5.8.' },
    ],
    dicas: [
      'Barra roscada de 1 m e 3 m: corte na medida da obra e use porca e arruela do mesmo diâmetro.',
      'Área externa pede galvanizado a fogo; zincado é para áreas internas ou abrigadas.',
      'Não misture rosca polegada com métrica: parafuso e porca precisam ser do mesmo sistema.',
      'Informe bitola, comprimento e quantidade: o orçamento já soma o peso para o frete.',
    ],
    perguntas: ['acabamento', 'unc-metrica', 'peso'],
  },
  {
    slug: 'industria-e-manutencao',
    nome: 'Indústria e manutenção',
    titulo: 'Fixadores para indústria e manutenção.',
    seo: 'Parafusos DIN 933 classe 8.8, porcas DIN 934, arruelas DIN 125 e barras roscadas para indústria, máquinas e manutenção industrial. Métrico e polegada.',
    lead: 'Fixadores métricos DIN para máquinas, equipamentos e manutenção, em classe 8.8 e 5.8.',
    quando:
      'Máquinas e equipamentos costumam usar parafusos métricos DIN 933, de rosca inteira, em classe 8.8 para as cargas maiores e 5.8 para o uso geral. O conjunto completo leva porca DIN 934 da classe certa (classe 8 para o 8.8) e arruela DIN 125. Para flanges e equipamentos de maior carga, a barra roscada ASTM A193 B7 é a opção.',
    produtos: [
      { id: 'parafuso-din933-8-8', nota: 'Rosca inteira, classe 8.8, para máquinas e estruturas.' },
      { id: 'porca-din934-8-8', nota: 'Porca classe 8, para o parafuso 8.8.' },
      { id: 'arruela-din125', nota: 'Arruela lisa métrica.' },
      { id: 'parafuso-din933-5-8', nota: 'Classe 5.8 para cargas moderadas.' },
      { id: 'porca-din934-5-8', nota: 'Porca classe 6, para o parafuso 5.8.' },
      { id: 'barra-b7', nota: 'Barra roscada A193 B7 para flanges e cargas maiores.' },
    ],
    dicas: [
      'Use a porca da classe certa: classe 8 com parafuso 8.8; classe 5 ou 6 com parafuso 5.8.',
      'Confira o passo da rosca: o M12 padrão tem passo de 1,75 mm.',
      'Para reposição, guarde o código do item: ele diz tipo, norma, bitola, comprimento e banho.',
      'Tem uma lista de manutenção recorrente? Mande pelo WhatsApp que a equipe monta o orçamento.',
    ],
    perguntas: ['classe-88', 'unc-metrica', 'codigo'],
  },
  {
    slug: 'ambientes-corrosivos',
    nome: 'Ambientes úmidos e corrosivos',
    titulo: 'Fixadores inox 304 para ambientes úmidos.',
    seo: 'Parafusos, porcas, arruelas e barras roscadas em inox 304 para indústria alimentícia, áreas úmidas, litoral e ambientes corrosivos. Polegada, rosca total.',
    lead: 'Parafusos, porcas, arruelas e barras em inox 304 para áreas molhadas, indústria alimentícia e ambientes onde o aço carbono enferruja.',
    quando:
      'O inox 304 resiste à corrosão pelo próprio material, sem depender de revestimento, e por isso é usado em áreas molhadas, cozinhas industriais, equipamentos de alimentos e bebidas e construções perto do mar. Em ambientes com muito cloreto, como beira-mar e piscinas, o projeto pode pedir outra liga, que deve ser definida por quem especifica a obra.',
    produtos: [
      { id: 'parafuso-inox', nota: 'Parafuso sextavado de rosca total em inox 304.' },
      { id: 'porca-inox', nota: 'Porca sextavada em inox 304.' },
      { id: 'arruela-inox', nota: 'Arruela lisa em inox 304.' },
      { id: 'barra-inox', nota: 'Barra roscada em inox 304.' },
    ],
    dicas: [
      'Use parafuso, porca e arruela de inox: misturar com aço carbono acelera a corrosão do aço.',
      'Lubrifique a rosca na montagem para evitar o engripamento do inox.',
      'O inox não precisa de galvanização, mas tem resistência mecânica menor que a dos parafusos de aço de alta resistência, como o A325.',
      'Dúvida sobre o ambiente? Descreva a aplicação pelo WhatsApp.',
    ],
    perguntas: ['inox-aco', 'acabamento', 'o-que-informar'],
  },
];

export const setorPorSlug = (s: string) => SETORES.find((x) => x.slug === s);
export const perguntasDoSetor = (s: Setor): Pergunta[] =>
  s.perguntas.map((id) => todasPerguntas.find((q) => q.id === id)).filter((q): q is Pergunta => !!q);
