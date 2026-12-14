/* Dados do empreendimento — tudo que a construtora edita fica aqui. */
window.EMP = (() => {
  const img = (n, ext = 'jpg') => ({ src: `assets/img/${n}.${ext}`, sm: `assets/img/${n}-sm.${ext}`, hd: `assets/img/${n}-2x.${ext}` });

  const config = {
    construtora: 'Lumen Incorporadora',
    nome: 'Maré Residence',
    endereco: 'Av. Beira-Mar, 2.400',
    entrega: 'Dez/2028',
    reservaHoras: 48,
    pinDemo: '1234'
  };

  /* Tipologias. ambientes[].x/y = posição do ponto na planta 3D (% da imagem). */
  const tipos = {
    t1: {
      id: 't1', nome: '1 dormitório', curto: '1 dorm', area: 54, suites: 1, vagas: 1, base: 640000, andares: [1, 3],
      resumo: 'Loft integrado com suíte, banho com banheira e terraço ajardinado voltado para a cidade e o mar.',
      planta: null,
      ambientes: [
        { nome: 'Living integrado', desc: 'Sala, jantar e cozinha', ang: 104, ...img('a1-living') },
        { nome: 'Suíte', desc: 'Closet aberto e vista panorâmica', ang: 72, ...img('a1-suite') },
        { nome: 'Banho', desc: 'Banheira e box em vidro', ang: 158, ...img('a1-banho') },
        { nome: 'Terraço', desc: 'Jardim suspenso e deck', ang: 226, ...img('a1-terraco') }
      ]
    },
    t2: {
      id: 't2', nome: '2 dormitórios', curto: '2 dorms', area: 92, suites: 2, vagas: 1, base: 1090000, andares: [4, 6],
      resumo: 'Duas suítes, living com ilha gourmet e varanda contínua de frente para a praia.',
      planta: { ...img('a2-planta'), hd: 'assets/img/a2-planta-2x.jpg', ai: true, bg: '#edece8' },
      ambientes: [
        { nome: 'Living e cozinha', desc: 'Ilha gourmet integrada ao estar', ang: 96, x: 41, y: 61, ...img('a2-living') },
        { nome: 'Suíte master', desc: 'Closet e banho privativo', ang: 58, x: 25, y: 44, ...img('a2-suite') },
        { nome: 'Varanda', desc: 'Deck com vista para a praia', ang: 121, x: 84, y: 55, ...img('a2-varanda') }
      ]
    },
    t3: {
      id: 't3', nome: '3 dormitórios', curto: '3 dorms', area: 146, suites: 3, vagas: 2, base: 1890000, andares: [7, 10],
      resumo: 'Três suítes, escritório, sala de TV e varanda gourmet que abraça o living, com o mar à frente.',
      planta: { ...img('a3-planta'), hd: 'assets/img/a3-planta-2x.jpg', ai: true, bg: '#eeede8' },
      ambientes: [
        { nome: 'Living e jantar', desc: 'Estar circular com mesa para oito', ang: 88, x: 37, y: 64, ...img('a3-living') },
        { nome: 'Sala de TV', desc: 'Ambiente reservado com marcenaria', ang: 212, x: 33, y: 35, ...img('a3-tv') },
        { nome: 'Escritório', desc: 'Biblioteca com vista', ang: 274, x: 20, y: 47, ...img('a3-escritorio') },
        { nome: 'Suíte master', desc: 'Closet, banho duplo e varanda', ang: 39, x: 83, y: 37, ...img('a3-suite') },
        { nome: 'Varanda gourmet', desc: 'Frente mar, com churrasqueira', ang: 131, x: 17, y: 72, ...img('a3-varanda') }
      ]
    },
    cob: {
      id: 'cob', nome: 'Cobertura', curto: 'Cobertura', area: 328, suites: 4, vagas: 4, base: 6200000, andares: [11, 11],
      resumo: 'Duplex com piscina privativa de borda infinita, lounge e suíte master debruçada sobre o mar.',
      planta: { ...img('cob-planta'), hd: 'assets/img/cob-planta-2x.jpg', ai: true, bg: '#f2edea' },
      ambientes: [
        { nome: 'Living', desc: 'Estar integrado ao deck da piscina', ang: 112, x: 44, y: 64, ...img('cob-living') },
        { nome: 'Piscina privativa', desc: 'Borda infinita voltada para a praia', ang: 92, x: 70, y: 60, ...img('cob-piscina') },
        { nome: 'Suíte master', desc: 'Acesso direto à piscina', ang: 64, x: 77, y: 35, ...img('cob-suite') },
        { nome: 'Banho master', desc: 'Banheira esculpida em mármore', ang: 141, x: 64, y: 21, ...img('cob-banho') },
        { nome: 'Lounge', desc: 'Home theater e bar', ang: 248, x: 35, y: 50, ...img('cob-lounge') }
      ]
    }
  };
  const tipoDoAndar = n => Object.values(tipos).find(t => n >= t.andares[0] && n <= t.andares[1]);

  /* Andares sobre a fachada (fachada-2.jpg, 2296×1760: foto original 1536×1152 colada em ox,oy).
     Coordenadas na foto original. l1–l2 = ala oeste, r1–r2 = ala leste; entre elas fica o jardim vertical. */
  const fachada = { w: 2296, h: 1760, ox: 380, oy: 340, fw: 1536, fh: 1152 };
  const faixas = [ // do 1º andar (embaixo) ao 11º (cobertura)
    [844, 896, 455, 770, 890, 1100], [788, 844, 450, 760, 900, 1110], [736, 788, 460, 755, 900, 1095],
    [680, 736, 455, 750, 880, 1100], [628, 680, 455, 700, 830, 1100], [572, 628, 445, 685, 830, 1110],
    [516, 572, 450, 670, 840, 1095], [460, 516, 445, 675, 860, 1110], [404, 460, 450, 695, 885, 1095],
    [348, 404, 455, 720, 895, 1095], [292, 348, 450, 730, 895, 1110]
  ];
  const andares = faixas.map(([y1, y2, l1, l2, r1, r2], i) => ({ n: i + 1, cob: i === 10, y1, y2, l1, l2, r1, r2 }));

  const alas = [
    { f: '1', pos: 'Ala oeste · mar e cidade', premio: 0 },
    { f: '2', pos: 'Ala leste · frente mar', premio: 0.03 }
  ];
  const unidades = [];
  andares.forEach(a => {
    const t = tipoDoAndar(a.n);
    alas.forEach(al => {
      const preco = t.base * (1 + (a.n - t.andares[0]) * 0.018 + al.premio);
      unidades.push({ id: `${a.n}0${al.f}`, andar: a.n, tipo: t.id, final: al.f, pos: al.pos, preco: Math.round(preco / 1000) * 1000 });
    });
  });

  /* Equipe de vendas de exemplo */
  const equipe = [
    { id: 'marina', nome: 'Marina Alves', creci: 'CRECI 48.210-F', papel: 'corretor' },
    { id: 'rafael', nome: 'Rafael Costa', creci: 'CRECI 51.902-F', papel: 'corretor' },
    { id: 'juliana', nome: 'Juliana Prado', creci: 'CRECI 39.774-F', papel: 'corretor' },
    { id: 'carlos', nome: 'Carlos Menezes', creci: 'Gerente comercial', papel: 'gestor' }
  ];

  return { config, tipos, andares, unidades, equipe, fachada };
})();
