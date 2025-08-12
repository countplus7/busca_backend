const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  adminWhatsApp: {
    type: String,
    trim: true,
    default: ''
  },
  supportEmail: {
    type: String,
    trim: true,
    default: ''
  },
  maintenanceMode: {
    type: Boolean,
    default: false
  },
  welcomeMessage: {
    type: String,
    default: 'Bem-vindo ao Sistema Imobiliário Litoral!'
  },
  maxPhotosPerProperty: {
    type: Number,
    default: 20
  },
  commissionRate: {
    type: Number,
    default: 5 // Percentual de comissão
  }
}, {
  timestamps: true
});

// Garantir que existe apenas um documento de configurações
settingsSchema.statics.getSettings = async function() {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};

settingsSchema.statics.updateSettings = async function(updates) {
  let settings = await this.getSettings();
  Object.assign(settings, updates);
  await settings.save();
  return settings;
};

const Settings = mongoose.model('Settings', settingsSchema);

module.exports = Settings;