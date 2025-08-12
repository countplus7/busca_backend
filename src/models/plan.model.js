const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Nome do plano é obrigatório'],
    unique: true,
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Descrição do plano é obrigatória']
  },
  maxProperties: {
    type: Number,
    required: [true, 'Limite de imóveis é obrigatório'],
    min: [0, 'Limite não pode ser negativo']
  },
  price: {
    type: Number,
    required: [true, 'Preço do plano é obrigatório'],
    min: [0, 'Preço não pode ser negativo']
  },
  duration: {
    type: Number, // em dias
    required: [true, 'Duração do plano é obrigatória'],
    min: [1, 'Duração deve ser pelo menos 1 dia']
  },
  features: {
    type: [String],
    default: []
  },
  isActive: {
    type: Boolean,
    default: true
  },
  priority: {
    type: Number,
    default: 0 // Para ordenação dos planos
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Middleware para atualizar updatedAt
planSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

const Plan = mongoose.model('Plan', planSchema);

module.exports = Plan;