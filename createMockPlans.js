// Script para criar planos mock no controller temporariamente
const fs = require('fs');
const path = require('path');

const mockPlans = [
  {
    _id: '1',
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
    _id: '2',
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
    _id: '3',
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
  }
];

// Salvar os planos em um arquivo JSON
const filePath = path.join(__dirname, 'mockPlans.json');
fs.writeFileSync(filePath, JSON.stringify(mockPlans, null, 2));

console.log('✅ Arquivo mockPlans.json criado com sucesso!');
console.log('📍 Localização:', filePath);
console.log('📋 Planos criados:', mockPlans.length);