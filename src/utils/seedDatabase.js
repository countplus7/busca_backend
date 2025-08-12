const User = require('../models/user.model');
const Property = require('../models/property.model');
const News = require('../models/news.model');
const Plan = require('../models/plan.model');
const { connectDB, disconnectDB } = require('../config/database');

// Dados do usuário administrador
const adminUser = {
  name: 'Admin Litoral',
  email: 'admin@litoral.com',
  password: 'senha123',
  phone: '(47) 99999-9999',
  city: 'Balneário Camboriú',
  userType: 'admin',
  isApproved: true,
};

// Dados do usuário corretor
const realtorUser = {
  name: 'Corretor Silva',
  email: 'corretor@litoral.com',
  password: 'senha123',
  phone: '(47) 88888-8888',
  city: 'Balneário Camboriú',
  userType: 'corretoria',
  isApproved: true,
  creci: '12345-SC',
};

// Lista de imóveis
const properties = [
  {
    title: 'Apartamento Vista Mar - Balneário Camboriú',
    description: 'Magnífico apartamento com vista panorâmica para o mar, localizado no coração de Balneário Camboriú. Totalmente mobiliado e decorado com materiais de alto padrão. Varanda gourmet com churrasqueira e vista para o mar.',
    availability: 'sale',
    category: 'apartment',
    photos: [
      'https://images.pexels.com/photos/1643384/pexels-photo-1643384.jpeg',
      'https://images.pexels.com/photos/2724749/pexels-photo-2724749.jpeg',
      'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg',
      'https://images.pexels.com/photos/1457842/pexels-photo-1457842.jpeg'
    ],
    videoLink: 'https://www.youtube.com/watch?v=example',
    bedrooms: 3,
    bathrooms: 2,
    livingRooms: 1,
    solarPosition: 'morning',
    totalArea: 120,
    usefulArea: 95,
    price: 850000,
    condominiumPrice: 800,
    address: {
      cep: '88330-000',
      street: 'Avenida Atlântica',
      number: '1500',
      neighborhood: 'Centro',
      city: 'Balneário Camboriú',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: ['Academia externa', 'Porteiro eletrônico', 'Piscina', 'Sauna', 'Espaço gourmet'],
    generalFeatures: ['Ar-condicionado', 'Varanda', 'Mobiliado', 'Vista para o mar', 'Churrasqueira'],
    proximityFeatures: ['Praia', 'Mercado', 'Farmácia', 'Shopping', 'Restaurantes'],
    tags: ['Financiamento', 'Exclusividade', 'Alto Padrão'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Casa em Condomínio Fechado - Itajaí',
    description: 'Casa moderna em condomínio fechado com área de lazer completa. Amplo jardim e piscina privativa. Segurança 24h e área de lazer completa no condomínio.',
    availability: 'rent',
    category: 'house',
    photos: [
      'https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg',
      'https://images.pexels.com/photos/1643384/pexels-photo-1643384.jpeg',
      'https://images.pexels.com/photos/1876045/pexels-photo-1876045.jpeg'
    ],
    bedrooms: 4,
    bathrooms: 3,
    livingRooms: 2,
    solarPosition: 'afternoon',
    totalArea: 300,
    usefulArea: 250,
    price: 4500,
    condominiumPrice: 300,
    address: {
      cep: '88302-000',
      street: 'Rua das Palmeiras',
      number: '123',
      neighborhood: 'Fazenda',
      city: 'Itajaí',
      state: 'SC'
    },
    addressVisibility: 'full_address',
    condominiumFeatures: ['Condomínio fechado', 'Playground', 'Portaria 24h', 'Salão de festas'],
    generalFeatures: ['Jardim', 'Churrasqueira', 'Garagem para 2 carros', 'Piscina privativa'],
    proximityFeatures: ['Escola', 'Mercado', 'Hospital', 'Farmácia'],
    tags: ['Proposta', 'Aceita Pet'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Cobertura Duplex no Centro - Florianópolis',
    description: 'Cobertura duplex com vista panorâmica para o mar e para a cidade. Terraço com piscina privativa e área gourmet. Imóvel exclusivo para clientes exigentes.',
    availability: 'sale',
    category: 'apartment',
    photos: [
      'https://images.pexels.com/photos/1571468/pexels-photo-1571468.jpeg',
      'https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg',
      'https://images.pexels.com/photos/1776574/pexels-photo-1776574.jpeg',
      'https://images.pexels.com/photos/1669799/pexels-photo-1669799.jpeg'
    ],
    videoLink: 'https://www.youtube.com/watch?v=example2',
    bedrooms: 5,
    bathrooms: 4,
    livingRooms: 2,
    solarPosition: 'morning',
    totalArea: 420,
    usefulArea: 380,
    price: 2850000,
    condominiumPrice: 1500,
    address: {
      cep: '88010-100',
      street: 'Rua Esteves Júnior',
      number: '500',
      neighborhood: 'Centro',
      city: 'Florianópolis',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: ['Academia', 'Piscina', 'Sauna', 'Espaço gourmet', 'Portaria 24h', 'Spa'],
    generalFeatures: ['Ar-condicionado central', 'Varanda', 'Mobiliado', 'Piscina privativa', 'Home theater', 'Closet'],
    proximityFeatures: ['Shopping', 'Restaurantes', 'Praia', 'Hospital', 'Escolas'],
    tags: ['Alto Padrão', 'Exclusividade', 'Vista Panorâmica'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Terreno com Vista para o Mar - Governador Celso Ramos',
    description: 'Terreno com vista panorâmica para o mar em condomínio fechado de alto padrão. Localização privilegiada e segurança 24h. Pronto para construir a casa dos seus sonhos.',
    availability: 'sale',
    category: 'terrain',
    photos: [
      'https://images.pexels.com/photos/247599/pexels-photo-247599.jpeg',
      'https://images.pexels.com/photos/37730/sunset-boat-sea-ship-37730.jpeg',
      'https://images.pexels.com/photos/2236674/pexels-photo-2236674.jpeg'
    ],
    bedrooms: 0,
    bathrooms: 0,
    livingRooms: 0,
    solarPosition: 'afternoon',
    totalArea: 800,
    usefulArea: 800,
    price: 550000,
    condominiumPrice: 200,
    address: {
      cep: '88190-000',
      street: 'Estrada Geral',
      number: 'S/N',
      neighborhood: 'Costeira',
      city: 'Governador Celso Ramos',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: ['Condomínio fechado', 'Segurança 24h', 'Acesso à praia privativa'],
    generalFeatures: ['Vista para o mar', 'Declive suave', 'Pronto para construir'],
    proximityFeatures: ['Praia', 'Trilhas ecológicas', 'Restaurantes'],
    tags: ['Financiamento', 'Oportunidade'],
    isActive: true,
    isFeatured: false,
  },
  {
    title: 'Apartamento Mobiliado - Itapema',
    description: 'Apartamento completamente mobiliado e decorado, pronto para morar ou alugar. Localizado a duas quadras da praia de Meia Praia, com vista lateral do mar.',
    availability: 'both',
    category: 'apartment',
    photos: [
      'https://images.pexels.com/photos/1457842/pexels-photo-1457842.jpeg',
      'https://images.pexels.com/photos/1571468/pexels-photo-1571468.jpeg',
      'https://images.pexels.com/photos/1743227/pexels-photo-1743227.jpeg'
    ],
    bedrooms: 2,
    bathrooms: 2,
    livingRooms: 1,
    solarPosition: 'morning',
    totalArea: 85,
    usefulArea: 75,
    price: 450000,
    condominiumPrice: 400,
    address: {
      cep: '88220-000',
      street: 'Avenida Nereu Ramos',
      number: '1200',
      neighborhood: 'Meia Praia',
      city: 'Itapema',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: ['Piscina', 'Churrasqueira coletiva', 'Salão de festas', 'Academia'],
    generalFeatures: ['Mobiliado', 'Ar-condicionado', 'Cozinha planejada', 'Sacada com churrasqueira'],
    proximityFeatures: ['Praia', 'Supermercado', 'Farmácia', 'Restaurantes'],
    tags: ['Financiamento', 'Pronto para morar'],
    isActive: true,
    isFeatured: false,
  },
  {
    title: 'Sobrado de Alto Padrão - Jurerê Internacional',
    description: 'Sobrado de alto padrão em Jurerê Internacional, com acabamentos premium e área de lazer completa. Localizado a poucos metros da praia, em uma das regiões mais valorizadas de Florianópolis.',
    availability: 'sale',
    category: 'sobrado',
    photos: [
      'https://images.pexels.com/photos/1438832/pexels-photo-1438832.jpeg',
      'https://images.pexels.com/photos/1396132/pexels-photo-1396132.jpeg',
      'https://images.pexels.com/photos/1080721/pexels-photo-1080721.jpeg',
      'https://images.pexels.com/photos/2099019/pexels-photo-2099019.jpeg'
    ],
    bedrooms: 5,
    bathrooms: 4,
    livingRooms: 3,
    solarPosition: 'morning',
    totalArea: 450,
    usefulArea: 380,
    price: 3200000,
    condominiumPrice: 0,
    address: {
      cep: '88053-700',
      street: 'Alameda César Nascimento',
      number: '350',
      neighborhood: 'Jurerê Internacional',
      city: 'Florianópolis',
      state: 'SC'
    },
    addressVisibility: 'full_address',
    condominiumFeatures: [],
    generalFeatures: ['Piscina privativa', 'Área gourmet', 'Jardim', 'Suítes', 'Home office', 'Closet'],
    proximityFeatures: ['Praia', 'Restaurantes', 'Beach clubs', 'Comércio'],
    tags: ['Alto Padrão', 'Exclusividade'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Casa na Praia - Bombinhas',
    description: 'Casa aconchegante a poucos metros da praia de Bombas. Ideal para família ou para temporada. Área externa com churrasqueira e chuveirão.',
    availability: 'both',
    category: 'house',
    photos: [
      'https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg',
      'https://images.pexels.com/photos/32870/pexels-photo.jpg',
      'https://images.pexels.com/photos/2351649/pexels-photo-2351649.jpeg'
    ],
    bedrooms: 3,
    bathrooms: 2,
    livingRooms: 1,
    solarPosition: 'afternoon',
    totalArea: 180,
    usefulArea: 150,
    price: 650000,
    condominiumPrice: 0,
    address: {
      cep: '88215-000',
      street: 'Rua Beija-Flor',
      number: '220',
      neighborhood: 'Bombas',
      city: 'Bombinhas',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: [],
    generalFeatures: ['Churrasqueira', 'Área externa', 'Garagem para 2 carros', 'Jardim'],
    proximityFeatures: ['Praia', 'Comércio local', 'Restaurantes'],
    tags: ['Aceita Permuta', 'Financiamento'],
    isActive: true,
    isFeatured: false,
  },
  {
    title: 'Sala Comercial no Centro - Balneário Camboriú',
    description: 'Sala comercial em localização estratégica no centro de Balneário Camboriú. Ideal para consultórios, escritórios ou serviços em geral. Prédio com elevador e segurança 24h.',
    availability: 'rent',
    category: 'salon',
    photos: [
      'https://images.pexels.com/photos/260931/pexels-photo-260931.jpeg',
      'https://images.pexels.com/photos/1170412/pexels-photo-1170412.jpeg',
      'https://images.pexels.com/photos/37347/office-sitting-room-executive-sitting.jpg'
    ],
    bedrooms: 0,
    bathrooms: 1,
    livingRooms: 1,
    solarPosition: 'morning',
    totalArea: 50,
    usefulArea: 50,
    price: 2000,
    condominiumPrice: 300,
    address: {
      cep: '88330-000',
      street: 'Avenida Brasil',
      number: '1250',
      neighborhood: 'Centro',
      city: 'Balneário Camboriú',
      state: 'SC'
    },
    addressVisibility: 'full_address',
    condominiumFeatures: ['Elevador', 'Segurança 24h', 'Recepção'],
    generalFeatures: ['Ar-condicionado', 'Internet fibra ótica', 'Piso de porcelanato'],
    proximityFeatures: ['Bancos', 'Restaurantes', 'Estacionamento público', 'Transporte público'],
    tags: ['Comercial', 'Centro'],
    isActive: true,
    isFeatured: false,
  },
  {
    title: 'Chácara com Lagos - Camboriú',
    description: 'Chácara com área verde preservada, dois lagos para pesca, pomar e casa sede. Local ideal para descanso e contato com a natureza, a apenas 15 minutos do centro de Balneário Camboriú.',
    availability: 'sale',
    category: 'chacara',
    photos: [
      'https://images.pexels.com/photos/259588/pexels-photo-259588.jpeg',
      'https://images.pexels.com/photos/130293/pexels-photo-130293.jpeg',
      'https://images.pexels.com/photos/125510/pexels-photo-125510.jpeg'
    ],
    bedrooms: 3,
    bathrooms: 2,
    livingRooms: 1,
    solarPosition: 'both',
    totalArea: 20000,
    usefulArea: 150,
    price: 950000,
    condominiumPrice: 0,
    address: {
      cep: '88340-000',
      street: 'Estrada Geral',
      number: 'S/N',
      neighborhood: 'Interior',
      city: 'Camboriú',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: [],
    generalFeatures: ['Lagos para pesca', 'Pomar', 'Área verde preservada', 'Casa sede', 'Nascente de água'],
    proximityFeatures: ['Cachoeiras', 'Trilhas', 'Estrada pavimentada'],
    tags: ['Área rural', 'Natureza', 'Aceita Permuta'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Apartamento no Brava Beach - Itajaí',
    description: 'Apartamento moderno no empreendimento Brava Beach, com vista para o mar e completa infraestrutura de lazer. Imóvel entregue com acabamentos de luxo e automação residencial.',
    availability: 'sale',
    category: 'apartment',
    photos: [
      'https://images.pexels.com/photos/276724/pexels-photo-276724.jpeg',
      'https://images.pexels.com/photos/1571462/pexels-photo-1571462.jpeg',
      'https://images.pexels.com/photos/2082087/pexels-photo-2082087.jpeg'
    ],
    videoLink: 'https://www.youtube.com/watch?v=example3',
    bedrooms: 3,
    bathrooms: 3,
    livingRooms: 1,
    solarPosition: 'afternoon',
    totalArea: 140,
    usefulArea: 110,
    price: 1250000,
    condominiumPrice: 900,
    address: {
      cep: '88306-701',
      street: 'Avenida Beira Mar',
      number: '2000',
      neighborhood: 'Praia Brava',
      city: 'Itajaí',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: ['Piscina com borda infinita', 'Academia', 'Spa', 'Sauna', 'Beach Tennis', 'Coworking'],
    generalFeatures: ['Automação residencial', 'Ar-condicionado central', 'Varanda gourmet', 'Vista para o mar'],
    proximityFeatures: ['Praia', 'Restaurantes gourmet', 'Supermercado'],
    tags: ['Alto Padrão', 'Frente Mar', 'Exclusividade'],
    isActive: true,
    isFeatured: true,
  },
  // Novos imóveis adicionados
  {
    title: 'Loft Moderno em Porto Belo',
    description: 'Loft com design contemporâneo e acabamentos premium. Cozinha integrada com bancada em mármore e equipamentos de última geração. Localizado em área nobre de Porto Belo, próximo a restaurantes e comércio.',
    availability: 'both',
    category: 'apartment',
    photos: [
      'https://images.pexels.com/photos/1918291/pexels-photo-1918291.jpeg',
      'https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg',
      'https://images.pexels.com/photos/1643384/pexels-photo-1643384.jpeg'
    ],
    bedrooms: 1,
    bathrooms: 1,
    livingRooms: 1,
    solarPosition: 'morning',
    totalArea: 75,
    usefulArea: 65,
    price: 520000,
    condominiumPrice: 350,
    address: {
      cep: '88210-000',
      street: 'Rua do Sol',
      number: '456',
      neighborhood: 'Centro',
      city: 'Porto Belo',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: ['Academia', 'Lavanderia coletiva', 'Coworking', 'Rooftop'],
    generalFeatures: ['Design premium', 'Cozinha integrada', 'Internet fibra ótica', 'Ar-condicionado'],
    proximityFeatures: ['Praia', 'Bares', 'Restaurantes', 'Marina'],
    tags: ['Design', 'Moderno', 'Investimento'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Mansão à Beira Mar - Balneário Camboriú',
    description: 'Imponente mansão em frente ao mar na Barra Sul, com vista panorâmica da orla e Ilha das Cabras. Acabamentos de luxo, elevador privativo e garagem para 6 carros. Área de lazer completa com piscina, spa e academia.',
    availability: 'sale',
    category: 'house',
    photos: [
      'https://images.pexels.com/photos/32870/pexels-photo.jpg',
      'https://images.pexels.com/photos/3935333/pexels-photo-3935333.jpeg',
      'https://images.pexels.com/photos/6969809/pexels-photo-6969809.jpeg'
    ],
    bedrooms: 6,
    bathrooms: 7,
    livingRooms: 3,
    solarPosition: 'both',
    totalArea: 780,
    usefulArea: 650,
    price: 15500000,
    condominiumPrice: 0,
    address: {
      cep: '88330-000',
      street: 'Avenida Atlântica',
      number: '5000',
      neighborhood: 'Barra Sul',
      city: 'Balneário Camboriú',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: [],
    generalFeatures: [
      'Frente mar', 
      'Elevador privativo', 
      'Spa', 
      'Academia', 
      'Adega climatizada',
      'Home cinema',
      'Sistema de automação residencial'
    ],
    proximityFeatures: ['Praia', 'Shopping', 'Restaurantes gourmet', 'Marina'],
    tags: ['Ultra luxo', 'Exclusividade', 'Frente mar'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Flat em Resort - Governador Celso Ramos',
    description: 'Flat integrado a resort de luxo com serviços completos de hotelaria e vista para o mar. Investimento com alta rentabilidade em pool de locação, em resort premiado internacionalmente.',
    availability: 'both',
    category: 'apartment',
    photos: [
      'https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg',
      'https://images.pexels.com/photos/271624/pexels-photo-271624.jpeg',
      'https://images.pexels.com/photos/2029719/pexels-photo-2029719.jpeg'
    ],
    videoLink: 'https://www.youtube.com/watch?v=example4',
    bedrooms: 1,
    bathrooms: 1,
    livingRooms: 1,
    solarPosition: 'afternoon',
    totalArea: 55,
    usefulArea: 45,
    price: 790000,
    condominiumPrice: 450,
    address: {
      cep: '88190-000',
      street: 'Rodovia SC-410',
      number: 'Km 2',
      neighborhood: 'Fazenda da Armação',
      city: 'Governador Celso Ramos',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: [
      'Resort 5 estrelas', 
      'Piscinas', 
      'Spa', 
      'Restaurantes', 
      'Campo de golfe',
      'Quadras de tênis',
      'Marina'
    ],
    generalFeatures: ['Vista para o mar', 'Serviço de quarto', 'Mobiliado', 'Ar-condicionado central'],
    proximityFeatures: ['Praia privativa', 'Trilhas ecológicas', 'Heliponto'],
    tags: ['Investimento', 'Pool hoteleiro', 'Alto retorno'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Prédio Comercial - Centro de Itajaí',
    description: 'Prédio comercial de 4 andares com localização privilegiada no centro comercial de Itajaí. Recém-reformado, com elevador, estacionamento e sistema de segurança completo.',
    availability: 'rent',
    category: 'salon',
    photos: [
      'https://images.pexels.com/photos/256150/pexels-photo-256150.jpeg',
      'https://images.pexels.com/photos/534220/pexels-photo-534220.jpeg',
      'https://images.pexels.com/photos/380769/pexels-photo-380769.jpeg'
    ],
    bedrooms: 0,
    bathrooms: 4,
    livingRooms: 4,
    solarPosition: 'both',
    totalArea: 450,
    usefulArea: 420,
    price: 18500,
    condominiumPrice: 1200,
    address: {
      cep: '88301-000',
      street: 'Rua Hercílio Luz',
      number: '400',
      neighborhood: 'Centro',
      city: 'Itajaí',
      state: 'SC'
    },
    addressVisibility: 'full_address',
    condominiumFeatures: ['Elevador', 'Estacionamento', 'Segurança 24h'],
    generalFeatures: ['Rede lógica estruturada', 'Sistema anti-incêndio', 'Geradores de emergência'],
    proximityFeatures: ['Bancos', 'Restaurantes', 'Fórum', 'Prefeitura', 'Porto'],
    tags: ['Comercial', 'Alto fluxo', 'Empresarial'],
    isActive: true,
    isFeatured: false,
  },
  {
    title: 'Studio Mobiliado - Centro de Florianópolis',
    description: 'Studio compacto e funcional, totalmente mobiliado e equipado, pronto para morar. Localização privilegiada, próximo a universidades, comércio e transporte público.',
    availability: 'rent',
    category: 'apartment',
    photos: [
      'https://images.pexels.com/photos/439391/pexels-photo-439391.jpeg',
      'https://images.pexels.com/photos/1643384/pexels-photo-1643384.jpeg',
      'https://images.pexels.com/photos/1571459/pexels-photo-1571459.jpeg'
    ],
    bedrooms: 0,
    bathrooms: 1,
    livingRooms: 1,
    solarPosition: 'morning',
    totalArea: 38,
    usefulArea: 35,
    price: 1800,
    condominiumPrice: 350,
    address: {
      cep: '88020-000',
      street: 'Rua Felipe Schmidt',
      number: '700',
      neighborhood: 'Centro',
      city: 'Florianópolis',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: ['Portaria 24h', 'Elevador', 'Academia'],
    generalFeatures: ['Mobiliado', 'Ar-condicionado', 'Internet fibra ótica', 'Smart TV'],
    proximityFeatures: ['Universidade', 'Shopping', 'Restaurantes', 'Terminal de ônibus'],
    tags: ['Estudante', 'Profissional', 'Investimento'],
    isActive: true,
    isFeatured: false,
  },
  // Segunda rodada de imóveis - adicionado em nova atualização
  {
    title: 'Penthouse Premium - Praia Brava, Itajaí',
    description: 'Penthouse de alto padrão com vista 360° para o mar e montanhas. Projeto arquitetônico exclusivo com terraço e piscina privativa. Acabamentos de luxo e sistema completo de automação residencial.',
    availability: 'sale',
    category: 'apartment',
    photos: [
      'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg',
      'https://images.pexels.com/photos/1918291/pexels-photo-1918291.jpeg',
      'https://images.pexels.com/photos/1428348/pexels-photo-1428348.jpeg'
    ],
    videoLink: 'https://www.youtube.com/watch?v=example5',
    bedrooms: 4,
    bathrooms: 5,
    livingRooms: 2,
    solarPosition: 'both',
    totalArea: 380,
    usefulArea: 320,
    price: 4800000,
    condominiumPrice: 1800,
    address: {
      cep: '88306-700',
      street: 'Avenida José Medeiros Vieira',
      number: '1200',
      neighborhood: 'Praia Brava',
      city: 'Itajaí',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: ['Piscina aquecida', 'Fitness center', 'Espaço gourmet', 'Wine bar', 'Segurança 24h'],
    generalFeatures: ['Terraço', 'Piscina privativa', 'Automação completa', 'Elevador privativo', 'Vista 360°'],
    proximityFeatures: ['Praia', 'Restaurantes estrelados', 'Comércio de luxo', 'Heliponto'],
    tags: ['Ultra premium', 'Vista mar', 'Exclusivo'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Fazenda Produtiva - Região Rural de Camboriú',
    description: 'Propriedade rural com 35 hectares, incluindo área de preservação permanente, pastagens e lavoura. Casa sede em estilo colonial com 4 quartos, casa de caseiro, galpão para maquinário, estábulos e açudes.',
    availability: 'sale',
    category: 'chacara',
    photos: [
      'https://images.pexels.com/photos/235725/pexels-photo-235725.jpeg',
      'https://images.pexels.com/photos/259526/pexels-photo-259526.jpeg',
      'https://images.pexels.com/photos/248880/pexels-photo-248880.jpeg'
    ],
    bedrooms: 4,
    bathrooms: 3,
    livingRooms: 2,
    solarPosition: 'both',
    totalArea: 350000, // 35 hectares em m²
    usefulArea: 280,
    price: 2800000,
    condominiumPrice: 0,
    address: {
      cep: '88340-000',
      street: 'Estrada Rural',
      number: 'S/N',
      neighborhood: 'Zona Rural',
      city: 'Camboriú',
      state: 'SC'
    },
    addressVisibility: 'neighborhood_only',
    condominiumFeatures: [],
    generalFeatures: ['Casa sede colonial', 'Galpão', 'Estábulos', 'Açudes', 'Pomar', 'Horta'],
    proximityFeatures: ['Rodovia asfaltada', 'Cidade a 20min', 'Mercado rural', 'Escola rural'],
    tags: ['Rural', 'Produtivo', 'Investimento', 'Sustentável'],
    isActive: true,
    isFeatured: false,
  },
  {
    title: 'Casa Container Design - Praia do Rosa',
    description: 'Casa container sustentável com design contemporâneo e vista para o mar da Praia do Rosa. Construção moderna e ecológica com painéis solares, reaproveitamento de água da chuva e materiais sustentáveis.',
    availability: 'both',
    category: 'house',
    photos: [
      'https://images.pexels.com/photos/2102587/pexels-photo-2102587.jpeg',
      'https://images.pexels.com/photos/2079249/pexels-photo-2079249.jpeg',
      'https://images.pexels.com/photos/1080721/pexels-photo-1080721.jpeg'
    ],
    bedrooms: 2,
    bathrooms: 2,
    livingRooms: 1,
    solarPosition: 'afternoon',
    totalArea: 150,
    usefulArea: 80,
    price: 980000,
    condominiumPrice: 0,
    address: {
      cep: '88780-000',
      street: 'Estrada da Praia do Rosa',
      number: '356',
      neighborhood: 'Praia do Rosa',
      city: 'Imbituba',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: [],
    generalFeatures: [
      'Design sustentável', 
      'Energia solar', 
      'Captação de água da chuva', 
      'Deck com vista mar', 
      'Aquecimento solar'
    ],
    proximityFeatures: ['Praia', 'Trilhas ecológicas', 'Restaurantes naturais', 'Surf spot'],
    tags: ['Container', 'Ecológico', 'Design', 'Sustentável'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Kitnet Universitária - Trindade, Florianópolis',
    description: 'Kitnet compacta e funcional, ideal para estudantes da UFSC. Localização privilegiada a apenas 5 minutos a pé do campus universitário e próximo a diversos serviços e comércio local.',
    availability: 'rent',
    category: 'apartment',
    photos: [
      'https://images.pexels.com/photos/276724/pexels-photo-276724.jpeg',
      'https://images.pexels.com/photos/1454806/pexels-photo-1454806.jpeg',
      'https://images.pexels.com/photos/1643384/pexels-photo-1643384.jpeg'
    ],
    bedrooms: 1,
    bathrooms: 1,
    livingRooms: 0,
    solarPosition: 'morning',
    totalArea: 28,
    usefulArea: 25,
    price: 1200,
    condominiumPrice: 250,
    address: {
      cep: '88036-002',
      street: 'Rua Lauro Linhares',
      number: '890',
      neighborhood: 'Trindade',
      city: 'Florianópolis',
      state: 'SC'
    },
    addressVisibility: 'full_address',
    condominiumFeatures: ['Lavanderia coletiva', 'Internet inclusa', 'Portaria'],
    generalFeatures: ['Mobiliada', 'Cozinha compacta', 'Armários planejados'],
    proximityFeatures: ['UFSC', 'Restaurante universitário', 'Supermercado', 'Farmácia', 'Padaria'],
    tags: ['Estudante', 'Universitário', 'Econômico'],
    isActive: true,
    isFeatured: false,
  },
  {
    title: 'Galpão Logístico - Palhoça',
    description: 'Galpão industrial/logístico moderno com pé direito alto, docas para carga e descarga, escritórios, refeitório e estacionamento. Localizado no principal polo logístico da região, com fácil acesso à BR-101.',
    availability: 'rent',
    category: 'salon',
    photos: [
      'https://images.pexels.com/photos/236705/pexels-photo-236705.jpeg',
      'https://images.pexels.com/photos/190574/pexels-photo-190574.jpeg',
      'https://images.pexels.com/photos/4481326/pexels-photo-4481326.jpeg'
    ],
    bedrooms: 0,
    bathrooms: 4,
    livingRooms: 1,
    solarPosition: 'both',
    totalArea: 2800,
    usefulArea: 2500,
    price: 45000,
    condominiumPrice: 2800,
    address: {
      cep: '88133-000',
      street: 'Rodovia BR-101',
      number: 'km 215',
      neighborhood: 'Zona Industrial',
      city: 'Palhoça',
      state: 'SC'
    },
    addressVisibility: 'full_address',
    condominiumFeatures: ['Segurança 24h', 'CFTV', 'Controle de acesso', 'Área de manobra'],
    generalFeatures: [
      'Pé direito de 12m', 
      'Piso de alta resistência', 
      '5 docas', 
      'Sprinklers', 
      'Mezanino para escritório',
      'Refeitório'
    ],
    proximityFeatures: ['BR-101', 'Centro de distribuição', 'Aeroporto a 15 min'],
    tags: ['Industrial', 'Logístico', 'Corporativo'],
    isActive: true,
    isFeatured: false,
  },
  // Terceira rodada de imóveis - adicionado em nova atualização
  {
    title: 'Pousada Pé na Areia - Garopaba',
    description: 'Pousada estabelecida e rentável à venda, com acesso direto à praia de Garopaba. Estrutura completa com 12 suítes, restaurante, piscina, área de lazer e jardim tropical. Excelente oportunidade de investimento com retorno comprovado.',
    availability: 'sale',
    category: 'house',
    photos: [
      'https://images.pexels.com/photos/338504/pexels-photo-338504.jpeg',
      'https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg',
      'https://images.pexels.com/photos/3601426/pexels-photo-3601426.jpeg',
      'https://images.pexels.com/photos/189296/pexels-photo-189296.jpeg'
    ],
    videoLink: 'https://www.youtube.com/watch?v=example6',
    bedrooms: 12,
    bathrooms: 14,
    livingRooms: 2,
    solarPosition: 'both',
    totalArea: 1200,
    usefulArea: 850,
    price: 4200000,
    condominiumPrice: 0,
    address: {
      cep: '88495-000',
      street: 'Rua da Praia',
      number: '123',
      neighborhood: 'Praia Central',
      city: 'Garopaba',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: [],
    generalFeatures: [
      'Frente mar', 
      'Piscina', 
      'Restaurante', 
      '12 suítes', 
      'Área de eventos',
      'Estacionamento',
      'Jardim'
    ],
    proximityFeatures: ['Praia', 'Centro', 'Restaurantes', 'Comércio local'],
    tags: ['Investimento', 'Negócio', 'Turismo', 'Pé na areia'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Triplex Panorâmico - Porto Belo',
    description: 'Triplex de luxo no melhor ponto de Porto Belo com vista para toda a baía. Arquitetura contemporânea, materiais importados e acabamento premium. Mezanino com escritório, academia particular e cinema em casa.',
    availability: 'sale',
    category: 'apartment',
    photos: [
      'https://images.pexels.com/photos/2119713/pexels-photo-2119713.jpeg',
      'https://images.pexels.com/photos/3935353/pexels-photo-3935353.jpeg',
      'https://images.pexels.com/photos/1918291/pexels-photo-1918291.jpeg'
    ],
    videoLink: 'https://www.youtube.com/watch?v=example7',
    bedrooms: 4,
    bathrooms: 5,
    livingRooms: 3,
    solarPosition: 'morning',
    totalArea: 360,
    usefulArea: 310,
    price: 5600000,
    condominiumPrice: 2000,
    address: {
      cep: '88210-000',
      street: 'Avenida Beira Mar',
      number: '88',
      neighborhood: 'Centro',
      city: 'Porto Belo',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: ['Piscina infinity', 'Spa', 'Quadra de tênis', 'Sala de jogos', 'Heliponto'],
    generalFeatures: [
      'Vista panorâmica', 
      'Materiais importados', 
      'Smart home', 
      'Elevador privativo', 
      'Home cinema',
      'Academia privativa'
    ],
    proximityFeatures: ['Marina', 'Praia', 'Restaurantes', 'Comércio de luxo'],
    tags: ['Alto luxo', 'Vista mar', 'Design exclusivo'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Terreno Comercial - São José',
    description: 'Terreno comercial com localização estratégica em área de alto fluxo em São José, ideal para empreendimentos comerciais, hotéis ou centros empresariais. Próximo a grandes avenidas e com facilidade de acesso.',
    availability: 'sale',
    category: 'terrain',
    photos: [
      'https://images.pexels.com/photos/531321/pexels-photo-531321.jpeg',
      'https://images.pexels.com/photos/209251/pexels-photo-209251.jpeg',
      'https://images.pexels.com/photos/275033/pexels-photo-275033.jpeg'
    ],
    bedrooms: 0,
    bathrooms: 0,
    livingRooms: 0,
    solarPosition: 'both',
    totalArea: 5600,
    usefulArea: 5600,
    price: 3200000,
    condominiumPrice: 0,
    address: {
      cep: '88110-000',
      street: 'Avenida Presidente Kennedy',
      number: 'S/N',
      neighborhood: 'Campinas',
      city: 'São José',
      state: 'SC'
    },
    addressVisibility: 'full_address',
    condominiumFeatures: [],
    generalFeatures: [
      'Terreno plano', 
      'Zoneamento comercial', 
      'Escritura pública', 
      'Todos os documentos regularizados'
    ],
    proximityFeatures: ['BR-101', 'Shopping', 'Supermercados', 'Área comercial consolidada'],
    tags: ['Comercial', 'Investimento', 'Desenvolvimento'],
    isActive: true,
    isFeatured: false,
  },
  {
    title: 'Loft Histórico - São Francisco do Sul',
    description: 'Loft com pé direito duplo em prédio histórico restaurado no Centro Histórico de São Francisco do Sul. Arquitetura original preservada com toques modernos, vigas aparentes e iluminação natural abundante.',
    availability: 'both',
    category: 'apartment',
    photos: [
      'https://images.pexels.com/photos/1743227/pexels-photo-1743227.jpeg',
      'https://images.pexels.com/photos/276554/pexels-photo-276554.jpeg',
      'https://images.pexels.com/photos/1571468/pexels-photo-1571468.jpeg'
    ],
    bedrooms: 1,
    bathrooms: 1,
    livingRooms: 1,
    solarPosition: 'afternoon',
    totalArea: 90,
    usefulArea: 85,
    price: 750000,
    condominiumPrice: 350,
    address: {
      cep: '89240-000',
      street: 'Rua da Babitonga',
      number: '47',
      neighborhood: 'Centro Histórico',
      city: 'São Francisco do Sul',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: ['Elevador', 'Lavanderia coletiva', 'Rooftop com vista'],
    generalFeatures: [
      'Pé direito duplo', 
      'Vigas aparentes', 
      'Mezanino', 
      'Janelas amplas', 
      'Móveis sob medida'
    ],
    proximityFeatures: ['Museu', 'Centro histórico', 'Restaurantes', 'Porto', 'Praias'],
    tags: ['Histórico', 'Design', 'Charmoso', 'Investimento'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Casa Pé na Areia - Bombinhas',
    description: 'Casa de veraneio com acesso direto à praia em Bombinhas. Arquitetura moderna em harmonia com o entorno natural, ampla área de lazer externa com piscina e jardim tropical. Ideal para uso familiar ou aluguel de temporada.',
    availability: 'sale',
    category: 'house',
    photos: [
      'https://images.pexels.com/photos/2351649/pexels-photo-2351649.jpeg',
      'https://images.pexels.com/photos/32870/pexels-photo.jpg',
      'https://images.pexels.com/photos/221457/pexels-photo-221457.jpeg',
      'https://images.pexels.com/photos/277667/pexels-photo-277667.jpeg'
    ],
    bedrooms: 4,
    bathrooms: 3,
    livingRooms: 2,
    solarPosition: 'afternoon',
    totalArea: 320,
    usefulArea: 240,
    price: 2750000,
    condominiumPrice: 0,
    address: {
      cep: '88215-000',
      street: 'Avenida Leopoldo Zarling',
      number: '523',
      neighborhood: 'Bombas',
      city: 'Bombinhas',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: [],
    generalFeatures: [
      'Acesso direto à praia',
      'Piscina',
      'Área gourmet',
      'Jardim tropical',
      'Garagem para 4 carros'
    ],
    proximityFeatures: ['Praia', 'Comércio', 'Restaurantes', 'Trilhas ecológicas'],
    tags: ['Frente mar', 'Veraneio', 'Investimento', 'Temporada'],
    isActive: true,
    isFeatured: false,
  },
  // Quarta rodada de imóveis - adicionado em nova atualização
  {
    title: 'Bangalô Sustentável - Praia do Rosa',
    description: 'Bangalô ecoamigável com design orgânico e materiais sustentáveis, localizado em reserva privativa próxima à Praia do Rosa. Estrutura com painéis solares, sistema de captação de água da chuva e tratamento natural de efluentes.',
    availability: 'both',
    category: 'house',
    photos: [
      'https://images.pexels.com/photos/2825525/pexels-photo-2825525.jpeg',
      'https://images.pexels.com/photos/2476632/pexels-photo-2476632.jpeg',
      'https://images.pexels.com/photos/2724748/pexels-photo-2724748.jpeg'
    ],
    videoLink: 'https://www.youtube.com/watch?v=example8',
    bedrooms: 2,
    bathrooms: 2,
    livingRooms: 1,
    solarPosition: 'both',
    totalArea: 120,
    usefulArea: 85,
    price: 890000,
    condominiumPrice: 0,
    address: {
      cep: '88780-000',
      street: 'Estrada da Ribanceira',
      number: 'Km 3',
      neighborhood: 'Praia do Rosa',
      city: 'Imbituba',
      state: 'SC'
    },
    addressVisibility: 'neighborhood_only',
    condominiumFeatures: ['Reserva privativa', 'Trilhas ecológicas', 'Segurança'],
    generalFeatures: [
      'Painéis solares', 
      'Captação de água da chuva', 
      'Tratamento natural de efluentes', 
      'Madeira certificada',
      'Deck panorâmico',
      'Telhado verde'
    ],
    proximityFeatures: ['Praia', 'Lagoa', 'Trilhas', 'Surf spot', 'Restaurantes orgânicos'],
    tags: ['Sustentável', 'Ecoturismo', 'Orgânico', 'Exclusivo'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Cobertura Duplex Millennium - Balneário Camboriú',
    description: 'Luxuosa cobertura duplex na Avenida Atlântica com vista privilegiada da baía e praia central. Projeto arquitetônico assinado, acabamentos e materiais de luxo importados, sistema completo de automação e terraço com piscina aquecida.',
    availability: 'sale',
    category: 'apartment',
    photos: [
      'https://images.pexels.com/photos/1287460/pexels-photo-1287460.jpeg',
      'https://images.pexels.com/photos/2724749/pexels-photo-2724749.jpeg',
      'https://images.pexels.com/photos/2251247/pexels-photo-2251247.jpeg',
      'https://images.pexels.com/photos/2635038/pexels-photo-2635038.jpeg'
    ],
    videoLink: 'https://www.youtube.com/watch?v=example9',
    bedrooms: 4,
    bathrooms: 6,
    livingRooms: 3,
    solarPosition: 'both',
    totalArea: 520,
    usefulArea: 420,
    price: 12800000,
    condominiumPrice: 3500,
    address: {
      cep: '88330-000',
      street: 'Avenida Atlântica',
      number: '3300',
      neighborhood: 'Centro',
      city: 'Balneário Camboriú',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: [
      'Concierge 24h',
      'Serviço de praia',
      'Fitness center',
      'SPA',
      'Piscina aquecida',
      'Salão de festas',
      'Brinquedoteca',
      'Coworking',
      'Segurança 24h'
    ],
    generalFeatures: [
      'Automação completa', 
      'Piscina privativa', 
      'Sauna', 
      'Churrasqueira', 
      '4 suítes',
      'Home theater',
      'Adega climatizada',
      'Elevador privativo'
    ],
    proximityFeatures: ['Praia', 'Shopping', 'Restaurantes estrelados', 'Píer', 'Teleférico'],
    tags: ['Ultra premium', 'Frente mar', 'Projeto assinado', 'Luxo'],
    isActive: true,
    isFeatured: true,
  },
  {
    title: 'Chalé na Serra - Urubici',
    description: 'Charmoso chalé de montanha com vista panorâmica para os cânions de Urubici. Construção em madeira de lei e pedra, lareira a lenha e ampla área envidraçada com vista para o vale. Experiência única em contato com a natureza.',
    availability: 'both',
    category: 'house',
    photos: [
      'https://images.pexels.com/photos/803975/pexels-photo-803975.jpeg',
      'https://images.pexels.com/photos/46792/the-sun-snow-winter-mountain-46792.jpeg',
      'https://images.pexels.com/photos/273671/pexels-photo-273671.jpeg',
      'https://images.pexels.com/photos/8720753/pexels-photo-8720753.jpeg'
    ],
    bedrooms: 3,
    bathrooms: 2,
    livingRooms: 1,
    solarPosition: 'morning',
    totalArea: 250,
    usefulArea: 180,
    price: 1450000,
    condominiumPrice: 0,
    address: {
      cep: '88650-000',
      street: 'Estrada do Morro da Igreja',
      number: 'Km 8',
      neighborhood: 'Zona Rural',
      city: 'Urubici',
      state: 'SC'
    },
    addressVisibility: 'neighborhood_only',
    condominiumFeatures: [],
    generalFeatures: [
      'Lareira a lenha',
      'Paredes em madeira de lei',
      'Telhado em madeira',
      'Vista panorâmica',
      'Área gourmet',
      'Paisagismo',
      'Ofurô'
    ],
    proximityFeatures: ['Cachoeiras', 'Trilhas', 'Vinícolas', 'Morro da Igreja', 'Mirantes'],
    tags: ['Serra', 'Montanha', 'Inverno', 'Lazer'],
    isActive: true,
    isFeatured: false,
  },
  {
    title: 'Studio Design - Centro de Florianópolis',
    description: 'Studio moderno e funcional no coração de Florianópolis, próximo à Beira Mar Norte e ao Mercado Público. Espaço compacto com design inteligente e móveis multifuncionais. Ideal para profissionais e investidores.',
    availability: 'both',
    category: 'apartment',
    photos: [
      'https://images.pexels.com/photos/2062431/pexels-photo-2062431.jpeg',
      'https://images.pexels.com/photos/439227/pexels-photo-439227.jpeg',
      'https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg'
    ],
    bedrooms: 0,
    bathrooms: 1,
    livingRooms: 1,
    solarPosition: 'morning',
    totalArea: 32,
    usefulArea: 30,
    price: 495000,
    condominiumPrice: 420,
    address: {
      cep: '88010-000',
      street: 'Rua Tenente Silveira',
      number: '450',
      neighborhood: 'Centro',
      city: 'Florianópolis',
      state: 'SC'
    },
    addressVisibility: 'full_address',
    condominiumFeatures: [
      'Portaria 24h',
      'Rooftop',
      'Coworking',
      'Delivery room',
      'Pet place'
    ],
    generalFeatures: [
      'Design compacto',
      'Móveis planejados',
      'Ar-condicionado',
      'Piso vinílico',
      'Cozinha completa'
    ],
    proximityFeatures: ['Beira Mar', 'Mercado Público', 'Lojas', 'Restaurantes', 'Ufsc'],
    tags: ['Design', 'Compacto', 'Investimento', 'Rentabilidade'],
    isActive: true,
    isFeatured: false,
  },
  {
    title: 'Casa de Luxo - Jurerê Internacional',
    description: 'Residência exclusiva em Jurerê Internacional, projetada por arquiteto renomado com conceito de integração entre espaços internos e externos. Construção contemporânea com materiais nobres e vista privilegiada.',
    availability: 'sale',
    category: 'house',
    photos: [
      'https://images.pexels.com/photos/1396132/pexels-photo-1396132.jpeg',
      'https://images.pexels.com/photos/2581922/pexels-photo-2581922.jpeg',
      'https://images.pexels.com/photos/221024/pexels-photo-221024.jpeg',
      'https://images.pexels.com/photos/2724748/pexels-photo-2724748.jpeg'
    ],
    videoLink: 'https://www.youtube.com/watch?v=example10',
    bedrooms: 5,
    bathrooms: 7,
    livingRooms: 3,
    solarPosition: 'afternoon',
    totalArea: 760,
    usefulArea: 580,
    price: 8900000,
    condominiumPrice: 1200,
    address: {
      cep: '88053-700',
      street: 'Avenida dos Búzios',
      number: '145',
      neighborhood: 'Jurerê Internacional',
      city: 'Florianópolis',
      state: 'SC'
    },
    addressVisibility: 'street_neighborhood',
    condominiumFeatures: [
      'Segurança 24h',
      'Controle de acesso',
      'Beach club'
    ],
    generalFeatures: [
      'Piscina com borda infinita',
      'Spa',
      'Sauna',
      'Wine room',
      'Home office',
      'Academia',
      'Home cinema',
      'Automação completa',
      '5 suítes',
      'Cascata decorativa'
    ],
    proximityFeatures: ['Praia', 'Beach clubs', 'Restaurantes', 'Open shopping', 'Marina'],
    tags: ['Alto luxo', 'Design', 'Exclusividade', 'Jurerê'],
    isActive: true,
    isFeatured: true,
  }
];

// Dados das notícias
const news = [
  {
    title: 'Mercado Imobiliário do Litoral Catarinense em Alta',
    content: 'Balneário Camboriú e região apresentam crescimento de 15% nas vendas de imóveis no último trimestre. Especialistas atribuem o crescimento à valorização constante dos imóveis na região e ao aumento do interesse de investidores de outros estados. A perspectiva é de que o mercado continue aquecido nos próximos meses, especialmente com a aproximação da temporada de verão.',
    imageUrl: 'https://images.pexels.com/photos/1370704/pexels-photo-1370704.jpeg',
    isActive: true,
  },
  {
    title: 'Novas Tendências em Arquitetura Sustentável',
    content: 'Construções eco-friendly ganham espaço no mercado imobiliário da região. Projetos que incluem energia solar, reaproveitamento de água da chuva e materiais sustentáveis estão valorizando os imóveis em até 20%. Construtoras locais já começaram a se adaptar à essa nova tendência, oferecendo opções sustentáveis em seus novos empreendimentos.',
    imageUrl: 'https://images.pexels.com/photos/1396132/pexels-photo-1396132.jpeg',
    isActive: true,
  },
  {
    title: 'Investimentos em Infraestrutura Impulsionam o Setor',
    content: 'Novos projetos de mobilidade urbana valorizam imóveis na Grande Florianópolis. A expansão do sistema viário e a implementação de novos serviços de transporte público estão criando polos de valorização imobiliária em bairros anteriormente menos procurados. O setor imobiliário já sente os reflexos positivos desses investimentos, com aumento na procura por imóveis em regiões beneficiadas.',
    imageUrl: 'https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg',
    isActive: true,
  },
  {
    title: 'Litoral Norte de SC Atrai Investidores Internacionais',
    content: 'A região do litoral norte catarinense tem chamado a atenção de investidores internacionais. Nos últimos meses, grupos de investimento da Europa e Estados Unidos têm visitado cidades como Balneário Camboriú e Itapema em busca de oportunidades no mercado imobiliário local. Esse interesse tem impulsionado o desenvolvimento de empreendimentos de alto padrão e contribuído para a internacionalização do mercado.',
    imageUrl: 'https://images.pexels.com/photos/2251247/pexels-photo-2251247.jpeg',
    isActive: true,
  },
  {
    title: 'Tecnologia a Favor do Mercado Imobiliário',
    content: 'Imobiliárias da região estão investindo em novas tecnologias para melhorar a experiência de compra e venda de imóveis. Tours virtuais, inteligência artificial para recomendação de imóveis e plataformas digitais de negociação são algumas das inovações que estão transformando o setor. Especialistas acreditam que essas tecnologias vieram para ficar e continuarão se desenvolvendo nos próximos anos.',
    imageUrl: 'https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg',
    isActive: true,
  }
];

// Função para popular o banco de dados
const seedDatabase = async () => {
  try {
    // Não chamar connectDB() aqui - a conexão já é feita no server.js
    
    console.log('Limpando banco de dados...');
    await User.deleteMany({});
    await Property.deleteMany({});
    await News.deleteMany({});
    
    console.log('Criando usuário admin...');
    const admin = await User.create(adminUser);
    
    console.log('Criando usuário corretor...');
    const realtor = await User.create(realtorUser);
    
    console.log('Criando propriedades...');
    const propertyPromises = properties.map(property => {
      return Property.create({
        ...property,
        ownerId: realtor._id,
        createdAt: new Date()
      });
    });
    
    await Promise.all(propertyPromises);
    
    console.log('Criando notícias...');
    const newsPromises = news.map(item => {
      return News.create({
        ...item,
        authorId: admin._id,
        publishedAt: new Date()
      });
    });
    
    await Promise.all(newsPromises);
    
    // Criar planos
    console.log('Criando planos...');
    const plans = [
      {
        name: 'Básico',
        description: 'Ideal para corretores iniciantes',
        maxProperties: 5,
        price: 29.90,
        duration: 30,
        features: [
          'Até 5 imóveis publicados',
          'Fotos ilimitadas',
          'Destaque na busca',
          'Suporte por email'
        ],
        isActive: true,
        priority: 1
      },
      {
        name: 'Profissional',
        description: 'Para corretores em crescimento',
        maxProperties: 20,
        price: 79.90,
        duration: 30,
        features: [
          'Até 20 imóveis publicados',
          'Fotos e vídeos ilimitados',
          'Destaque premium na busca',
          'Estatísticas de visualização',
          'Suporte prioritário'
        ],
        isActive: true,
        priority: 2
      },
      {
        name: 'Premium',
        description: 'Para imobiliárias e corretores estabelecidos',
        maxProperties: 100,
        price: 199.90,
        duration: 30,
        features: [
          'Até 100 imóveis publicados',
          'Fotos, vídeos e tours virtuais',
          'Destaque máximo na busca',
          'Estatísticas completas',
          'API de integração',
          'Suporte 24/7'
        ],
        isActive: true,
        priority: 3
      },
      {
        name: 'Empresarial',
        description: 'Solução completa para grandes imobiliárias',
        maxProperties: 500,
        price: 499.90,
        duration: 30,
        features: [
          'Até 500 imóveis publicados',
          'Todos os recursos Premium',
          'Múltiplos usuários',
          'Relatórios personalizados',
          'Integração com CRM',
          'Gerente de conta dedicado'
        ],
        isActive: true,
        priority: 4
      }
    ];
    
    await Plan.deleteMany({});
    await Plan.insertMany(plans);
    console.log(`${plans.length} planos criados com sucesso!`);
    
    console.log('Banco de dados populado com sucesso!');
    console.log(`Foram adicionados ${properties.length} imóveis, incluindo ${properties.filter(p => p.isFeatured).length} em destaque.`);
    
  } catch (error) {
    console.error('Erro ao popular o banco de dados:', error);
  }
};

module.exports = seedDatabase;