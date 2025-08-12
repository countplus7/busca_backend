const propertyLimitService = require('../services/propertyLimitService');

/**
 * Middleware para validar se o usuário pode publicar uma propriedade
 * Verifica limites de plano antes de permitir a criação
 */
const validatePropertyPublication = async (req, res, next) => {
  try {
    console.log(`[VALIDATE_PUBLICATION] Iniciando validação para usuário ${req.user?._id}`);
    console.log(`[VALIDATE_PUBLICATION] Tipo de usuário: ${req.user?.userType}`);
    
    // Administradores podem publicar sem limite
    if (req.user && req.user.userType === 'admin') {
      console.log(`[VALIDATE_PUBLICATION] Usuário é admin, permitindo publicação`);
      return next();
    }

    // Verificar se o usuário pode publicar
    console.log(`[VALIDATE_PUBLICATION] Verificando limites de publicação...`);
    const limitCheck = await propertyLimitService.canUserPublishProperty(req.user._id);
    
    if (!limitCheck.canPublish) {
      console.log(`[VALIDATION_FAILED] Usuário ${req.user._id} não pode publicar: ${limitCheck.reason}`);
      
      return res.status(403).json({
        error: 'Limite de propriedades atingido',
        details: {
          reason: limitCheck.reason,
          currentCount: limitCheck.currentCount,
          maxProperties: limitCheck.maxProperties,
          planName: limitCheck.planName,
          remainingSlots: limitCheck.remainingSlots || 0
        },
        suggestions: limitCheck.reason === 'Nenhum plano ativo' 
          ? ['Contrate um plano para começar a publicar propriedades']
          : limitCheck.reason === 'Plano expirado'
          ? ['Renove seu plano para continuar publicando']
          : ['Faça upgrade do seu plano para mais propriedades', 'Desative propriedades antigas para liberar espaço']
      });
    }

    // Adicionar informações do limite à requisição para uso posterior
    req.userPlan = limitCheck;
    
    console.log(`[VALIDATION_SUCCESS] Usuário ${req.user._id} pode publicar (${limitCheck.currentCount}/${limitCheck.maxProperties})`);
    next();

  } catch (error) {
    console.error('[VALIDATE_PUBLICATION] Erro ao validar publicação:', error);
    console.error('[VALIDATE_PUBLICATION] Stack trace:', error.stack);
    res.status(500).json({
      error: 'Erro interno ao validar publicação',
      message: 'Tente novamente em alguns instantes',
      details: error.message
    });
  }
};

/**
 * Middleware para validar ativação de propriedade
 * Usado quando uma propriedade inativa é reativada
 */
const validatePropertyActivation = async (req, res, next) => {
  try {
    // Administradores podem ativar sem limite
    if (req.user && req.user.userType === 'admin') {
      return next();
    }

    // Verificar se a propriedade existe e pertence ao usuário
    const Property = require('../models/property.model');
    const property = await Property.findById(req.params.id);
    
    if (!property) {
      return res.status(404).json({ error: 'Propriedade não encontrada' });
    }

    if (property.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Não autorizado' });
    }

    // Se a propriedade já está ativa, não precisa validar
    if (property.isActive) {
      return next();
    }

    // Verificar se o usuário pode ativar mais uma propriedade
    const limitCheck = await propertyLimitService.canUserPublishProperty(req.user._id);
    
    if (!limitCheck.canPublish) {
      console.log(`[ACTIVATION_BLOCKED] Usuário ${req.user._id} não pode ativar propriedade: ${limitCheck.reason}`);
      
      return res.status(403).json({
        error: 'Não é possível ativar a propriedade',
        details: {
          reason: limitCheck.reason,
          currentCount: limitCheck.currentCount,
          maxProperties: limitCheck.maxProperties,
          planName: limitCheck.planName,
          remainingSlots: limitCheck.remainingSlots || 0
        },
        suggestions: ['Desative outras propriedades para liberar espaço', 'Faça upgrade do seu plano']
      });
    }

    req.userPlan = limitCheck;
    next();

  } catch (error) {
    console.error('Erro ao validar ativação:', error);
    res.status(500).json({
      error: 'Erro interno ao validar ativação'
    });
  }
};

module.exports = {
  validatePropertyPublication,
  validatePropertyActivation
};