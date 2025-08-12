const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  city: {
    type: String,
    required: true
  },
  userType: {
    type: String,
    enum: ['admin', 'corretoria', 'particular'],
    default: 'particular'
  },
  isApproved: {
    type: Boolean,
    default: false
  },
  profilePhoto: {
    type: String
  },
  activePlan: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Plan',
    default: null
  },
  planStartDate: {
    type: Date,
    default: null
  },
  planEndDate: {
    type: Date,
    default: null
  },
  publishedProperties: {
    type: Number,
    default: 0
  },
  creci: {
    type: String
  },
  stockSize: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Método para criptografar a senha antes de salvar
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Método para verificar senha
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Método para verificar se o plano está ativo
userSchema.methods.isPlanActive = function() {
  if (!this.activePlan || !this.planEndDate) {
    return false;
  }
  return new Date() <= this.planEndDate;
};

// Método para verificar se pode publicar mais imóveis
userSchema.methods.canPublishProperty = async function() {
  if (this.userType === 'admin') {
    return true; // Admin pode publicar ilimitadamente
  }
  
  if (!this.activePlan || !this.isPlanActive()) {
    return false; // Sem plano ativo
  }
  
  // Buscar o plano para verificar o limite
  const Plan = require('./plan.model');
  const plan = await Plan.findById(this.activePlan);
  
  if (!plan) {
    return false;
  }
  
  // Sincronizar contador se necessário
  const Property = require('./property.model');
  const actualCount = await Property.countDocuments({
    ownerId: this._id,
    isActive: true
  });
  
  if (this.publishedProperties !== actualCount) {
    this.publishedProperties = actualCount;
    await this.save();
    console.log(`[SYNC] Contador sincronizado para usuário ${this._id}: ${actualCount}`);
  }
  
  return actualCount < plan.maxProperties;
};

// Método para sincronizar contador com a realidade
userSchema.methods.syncPublishedProperties = async function() {
  const Property = require('./property.model');
  const actualCount = await Property.countDocuments({
    ownerId: this._id,
    isActive: true
  });
  
  if (this.publishedProperties !== actualCount) {
    const oldCount = this.publishedProperties;
    this.publishedProperties = actualCount;
    await this.save();
    console.log(`[SYNC] Usuário ${this._id}: ${oldCount} -> ${actualCount}`);
  }
  
  return this;
};

// Método para incrementar contador de propriedades publicadas (DEPRECATED - use syncPublishedProperties)
userSchema.methods.incrementPublishedProperties = async function() {
  // Não incrementar diretamente, sincronizar com a realidade
  return await this.syncPublishedProperties();
};

// Método para decrementar contador de propriedades publicadas (DEPRECATED - use syncPublishedProperties)  
userSchema.methods.decrementPublishedProperties = async function() {
  // Não decrementar diretamente, sincronizar com a realidade
  return await this.syncPublishedProperties();
};

const User = mongoose.model('User', userSchema);

module.exports = User;