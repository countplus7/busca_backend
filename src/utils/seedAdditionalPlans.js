const mongoose = require('mongoose');
const Plan = require('../models/plan.model');
require('dotenv').config();

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('📦 Conectado ao MongoDB');
  } catch (error) {
    console.error('❌ Erro ao conectar ao MongoDB:', error);
    process.exit(1);
  }
};

const additionalPlans = [
  {
    name: 'Bronze',
    description: 'Plano Bronze ideal para iniciantes no mercado imobiliário',
    maxProperties: 10,
    price: 49.90,
    duration: 30, // 30 dias
    features: [
      'Até 10 imóveis publicados',
      'Suporte por email',
      'Painel básico de controle',
      'Estatísticas básicas'
    ],
    isActive: true
  },
  {
    name: 'Silver',
    description: 'Plano Silver para corretores em crescimento',
    maxProperties: 30,
    price: 99.90,
    duration: 30, // 30 dias
    features: [
      'Até 30 imóveis publicados',
      'Suporte prioritário',
      'Painel avançado de controle',
      'Relatórios detalhados',
      'Destaque em buscas'
    ],
    isActive: true
  },
  {
    name: 'Gold',
    description: 'Plano Gold para profissionais estabelecidos',
    maxProperties: 50,
    price: 149.90,
    duration: 30, // 30 dias
    features: [
      'Até 50 imóveis publicados',
      'Suporte premium 24/7',
      'Painel completo de controle',
      'Analytics avançados',
      'Destaque premium',
      'API de integração',
      'Gerenciador de leads'
    ],
    isActive: true
  }
];

const seedAdditionalPlans = async () => {
  try {
    console.log('📋 Adicionando novos planos...');
    
    // Verificar se os planos já existem
    const existingPlans = await Plan.find({
      name: { $in: ['Bronze', 'Silver', 'Gold'] }
    });
    
    if (existingPlans.length > 0) {
      console.log('⚠️  Alguns planos já existem:');
      existingPlans.forEach(plan => {
        console.log(`   - ${plan.name}`);
      });
      
      // Remover planos existentes
      await Plan.deleteMany({
        name: { $in: ['Bronze', 'Silver', 'Gold'] }
      });
      console.log('🗑️  Planos existentes removidos');
    }
    
    // Inserir novos planos
    const createdPlans = await Plan.insertMany(additionalPlans);
    
    console.log('✅ Novos planos criados com sucesso!');
    createdPlans.forEach(plan => {
      console.log(`   - ${plan.name}: R$ ${plan.price} (${plan.maxProperties} imóveis)`);
    });
    
    console.log('🎉 Seed de planos adicionais concluído!');
    
  } catch (error) {
    console.error('❌ Erro ao criar planos:', error);
  } finally {
    await mongoose.connection.close();
    console.log('📦 Conexão com MongoDB fechada');
  }
};

const runSeed = async () => {
  await connectDB();
  await seedAdditionalPlans();
};

runSeed();