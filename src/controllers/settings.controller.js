const Settings = require('../models/settings.model');

// @desc    Obter configurações do sistema
// @route   GET /api/settings
// @access  Public (algumas configurações) / Admin (todas)
exports.getSettings = async (req, res) => {
  try {
    const settings = await Settings.getSettings();
    
    // Se não for admin, enviar apenas configurações públicas
    if (!req.user || req.user.userType !== 'admin') {
      return res.json({
        adminWhatsApp: settings.adminWhatsApp,
        supportEmail: settings.supportEmail,
        maintenanceMode: settings.maintenanceMode,
        welcomeMessage: settings.welcomeMessage
      });
    }
    
    // Admin recebe todas as configurações
    res.json(settings);
  } catch (error) {
    console.error('Erro ao buscar configurações:', error);
    res.status(500).json({ error: 'Erro ao buscar configurações' });
  }
};

// @desc    Atualizar configurações do sistema
// @route   PUT /api/settings
// @access  Admin
exports.updateSettings = async (req, res) => {
  try {
    if (req.user.userType !== 'admin') {
      return res.status(403).json({ error: 'Acesso negado' });
    }
    
    const allowedUpdates = [
      'adminWhatsApp',
      'supportEmail',
      'maintenanceMode',
      'welcomeMessage',
      'maxPhotosPerProperty',
      'commissionRate'
    ];
    
    const updates = {};
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });
    
    const settings = await Settings.updateSettings(updates);
    
    res.json({
      message: 'Configurações atualizadas com sucesso',
      settings
    });
  } catch (error) {
    console.error('Erro ao atualizar configurações:', error);
    res.status(500).json({ error: 'Erro ao atualizar configurações' });
  }
};