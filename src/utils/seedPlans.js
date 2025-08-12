const Plan = require('../models/plan.model');
const { connectDB } = require('../config/database');
require('dotenv').config();

const defaultPlans = [
  {
    name: 'Básico',
    description: 'Plano ideal para corretores iniciantes',
    maxProperties: 5,
    price: 29.90,
    duration: 30,
    features: [
      'Até 5 imóveis publicados',
      'Suporte por email',
      'Painel básico de controle'
    ],
    isActive: true,
    priority: 1
  },
  {
    name: 'Profissional',
    description: 'Plano para corretores estabelecidos',
    maxProperties: 20,
    price: 79.90,
    duration: 30,
    features: [
      'Até 20 imóveis publicados',
      'Suporte prioritário',
      'Relatórios avançados',
      'Destaque em pesquisas'
    ],
    isActive: true,
    priority: 2
  },
  {
    name: 'Premium',
    description: 'Plano completo para imobiliárias',
    maxProperties: 100,
    price: 199.90,
    duration: 30,
    features: [
      'Até 100 imóveis publicados',
      'Suporte 24/7',
      'Relatórios completos',
      'Destaque premium',
      'API personalizada',
      'Gerenciamento de equipe'
    ],
    isActive: true,
    priority: 3
  },
  {
    name: 'Empresarial',
    description: 'Solução para grandes imobiliárias',
    maxProperties: 500,
    price: 499.90,
    duration: 30,
    features: [
      'Até 500 imóveis publicados',
      'Suporte dedicado',
      'Relatórios personalizados',
      'Integração completa',
      'White label',
      'Treinamento da equipe'
    ],
    isActive: true,
    priority: 4
  }
];

const seedPlans = async () => {
  try {
    console.log('🌱 Conectando ao banco de dados...');
    await connectDB();
    
    console.log('🗑️ Removendo planos existentes...');
    await Plan.deleteMany({});
    
    console.log('📋 Criando planos padrão...');
    const createdPlans = await Plan.insertMany(defaultPlans);
    
    console.log(`✅ ${createdPlans.length} planos criados com sucesso!`);
    
    createdPlans.forEach(plan => {
      console.log(`   - ${plan.name}: R$ ${plan.price} (${plan.maxProperties} imóveis)`);
    });
    
    console.log('🎉 Seed de planos concluído!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao criar planos:', error);
    process.exit(1);
  }
};

// Executar apenas se chamado diretamente
if (require.main === module) {
  seedPlans();
}

module.exports = seedPlans;