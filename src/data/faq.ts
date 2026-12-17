/* Perguntas frequentes do site. Texto conferido com as normas citadas (ASTM F3125, A307, A193, A194, ASME B18, DIN 933/934, ISO 898-1).
 * Cada resposta é texto puro (vai igual para a página e para o JSON-LD FAQPage); o link é opcional. */
export type Pergunta = { id: string; p: string; r: string; link?: { href: string; label: string } };
export type GrupoFaq = { id: string; titulo: string; itens: Pergunta[] };

export const FAQ: GrupoFaq[] = [
  {
    id: 'escolha',
    titulo: 'Escolha do parafuso',
    itens: [
      {
        id: 'a325-x-a307',
        p: 'Qual a diferença entre parafuso A325 e A307?',
        r: 'O A325 é estrutural, de alta resistência: aço médio carbono temperado e revenido, com tração mínima de 120 ksi (cerca de 830 MPa) em todas as bitolas, de 1/2" a 1-1/2". É usado em ligações de estruturas metálicas. O A307 é de uso geral: aço baixo carbono, Grau A, com tração mínima de 60 ksi (cerca de 415 MPa), para ligações secundárias e fixação de equipamentos.',
        link: { href: '/informacoes/#a325-a307', label: 'Ver a comparação completa' },
      },
      {
        id: 'rosca-parcial-total',
        p: 'Preciso de rosca parcial ou rosca total?',
        r: 'Na rosca parcial o corpo liso fica no plano de corte da ligação, o que dá melhor desempenho ao cisalhamento: é o padrão em ligações estruturais. A rosca total tem rosca do começo ao fim e serve para pacotes de chapas finos e para quando o projeto pede rosca em todo o corpo. O projeto da ligação define qual usar.',
        link: { href: '/informacoes/#rosca', label: 'Rosca parcial x total' },
      },
      {
        id: 'classe-88',
        p: 'O que significam as classes 5.8 e 8.8 dos parafusos métricos?',
        r: 'O primeiro número vezes 100 é a tração nominal em MPa, e o primeiro vezes o segundo vezes 10 é o escoamento nominal em MPa (ISO 898-1). A classe 5.8 tem 500 MPa de tração e 400 MPa de escoamento. A classe 8.8 tem 800 MPa de tração e 640 MPa de escoamento, para cargas maiores.',
        link: { href: '/informacoes/#classes', label: 'Tabela das classes' },
      },
      {
        id: 'barra-1020-b7',
        p: 'Qual a diferença entre barra roscada SAE 1020 e ASTM A193 B7?',
        r: 'A SAE 1010/1020 é aço baixo carbono, para uso geral, como tirantes e fixações simples. A ASTM A193 B7 é aço cromo-molibdênio temperado e revenido, com tração mínima de 125 ksi (cerca de 860 MPa) e escoamento mínimo de 105 ksi (cerca de 725 MPa), usada em cargas maiores, flanges e equipamentos.',
        link: { href: '/produtos/barras-roscadas/', label: 'Ver as barras roscadas' },
      },
      {
        id: 'unc-metrica',
        p: 'Qual a diferença entre rosca polegada (UNC) e métrica?',
        r: 'Os parafusos ASTM em polegada usam rosca UNC, que é a rosca grossa padrão, medida em fios por polegada (o de 1/2" tem 13 fios por polegada). Os parafusos DIN usam rosca métrica, com o passo em milímetros (o M12 tem passo de 1,75 mm). Os dois não se encaixam: parafuso e porca precisam ser do mesmo sistema.',
      },
    ],
  },
  {
    id: 'conjunto',
    titulo: 'Conjunto, aperto e acabamento',
    itens: [
      {
        id: 'porca-arruela-a325',
        p: 'Qual porca e arruela uso com o parafuso A325?',
        r: 'O conjunto estrutural leva porca ASTM A194 grau 2H e arruela ASTM F436, com resistência compatível com o parafuso. No nosso catálogo, o conjunto A325 é parafuso A325 mais porca A194 2H mais arruela F436.',
        link: { href: '/informacoes/#conjuntos', label: 'Conjuntos recomendados' },
      },
      {
        id: 'porca-comum',
        p: 'Posso usar parafuso A325 com porca comum?',
        r: 'Não. Em ligação estrutural a porca precisa ter resistência compatível com a do parafuso. Uma porca de menor resistência pode ter a rosca arrancada antes de o parafuso chegar à carga prevista.',
      },
      {
        id: 'aperto-a325',
        p: 'Como se aperta o parafuso A325?',
        r: 'Em ligações estruturais o aperto é por pré-carga, e não só por torque. O método mais usado é o do giro da porca, previsto na especificação de montagem (RCSC): primeiro o aperto ajustado e depois um giro adicional de 1/3 a 2/3 de volta, conforme o comprimento do parafuso. Siga sempre o que o projeto e o responsável pela montagem definirem.',
      },
      {
        id: 'acabamento',
        p: 'Qual acabamento escolher?',
        r: 'O galvanizado a fogo tem camada grossa de zinco e serve para áreas externas. O zincado branco tem camada fina e serve para áreas internas ou abrigadas. O enegrecido protege pouco e é para peças internas e máquinas. O natural (polido) é para ambientes secos ou peças que serão pintadas. O inox 304 resiste à corrosão por si só, para ambientes úmidos, litoral e indústria alimentícia.',
        link: { href: '/informacoes/#acabamentos', label: 'Acabamentos' },
      },
      {
        id: 'a325-zincado',
        p: 'O A325 pode ser zincado ou enegrecido?',
        r: 'Sim, fornecemos o A325 galvanizado a fogo, zincado e enegrecido. A norma ASTM F3125 prevê para o A325 a galvanização a fogo (ASTM F2329) ou a mecânica (ASTM B695); zincado eletrolítico e enegrecido dependem de acordo com quem especifica o projeto. Confirme com o projeto qual acabamento ele aceita antes de pedir.',
        link: { href: '/produtos/parafusos/astm-a325-rosca-parcial/', label: 'Ver o A325' },
      },
      {
        id: 'inox-aco',
        p: 'Posso misturar parafuso inox com porca de aço carbono?',
        r: 'Não é recomendado. Com umidade, metais diferentes formam um par galvânico e o aço carbono corrói mais rápido. Use parafuso, porca e arruela do mesmo material. Em peças de inox, lubrifique a rosca na montagem para evitar o engripamento.',
        link: { href: '/produtos/parafusos/rosca-total-inox-304/', label: 'Linha inox 304' },
      },
    ],
  },
  {
    id: 'pedido',
    titulo: 'Pedido e códigos',
    itens: [
      {
        id: 'o-que-informar',
        p: 'O que informar para pedir um orçamento?',
        r: 'Informe o tipo e a norma (por exemplo, parafuso A325 rosca parcial), a bitola, o comprimento, o acabamento e a quantidade. O comprimento do parafuso sextavado é medido da face de apoio da cabeça até a ponta. Você pode montar a lista no site ou mandar pelo WhatsApp.',
        link: { href: '/orcamento/', label: 'Montar orçamento' },
      },
      {
        id: 'polegada-mm',
        p: 'Como converto polegada em milímetro?',
        r: 'Uma polegada tem 25,4 mm. Assim, 1/2" são 12,70 mm, 5/8" são 15,88 mm, 3/4" são 19,05 mm e 1" são 25,40 mm.',
        link: { href: '/informacoes/#bitolas', label: 'Tabela de bitolas' },
      },
      {
        id: 'peso',
        p: 'O site informa o peso das peças?',
        r: 'Sim. A página de cada medida mostra o peso aproximado por cento de peças, e o orçamento soma o peso total da lista. É um valor calculado pela geometria da norma, para referência de frete e de planejamento. O peso real varia um pouco de lote para lote.',
        link: { href: '/produtos/', label: 'Ver o catálogo' },
      },
      {
        id: 'codigo',
        p: 'Como funciona o código dos itens?',
        r: 'O código segue o padrão tipo, norma, bitola, comprimento e banho. Por exemplo, P325-12-112-F é parafuso (P) A325, de 1/2" (12) por 1-1/2" (112), galvanizado a fogo (F). O tipo é P para parafuso, B para barra, C para porca e A para arruela. O banho é F para galvanizado a fogo, Z para zincado, E para enegrecido, N para natural e I para inox.',
      },
    ],
  },
];

export const todasPerguntas = FAQ.flatMap((g) => g.itens);

export const faqLd = (itens: Pergunta[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: itens.map((q) => ({
    '@type': 'Question',
    name: q.p,
    acceptedAnswer: { '@type': 'Answer', text: q.r },
  })),
});
