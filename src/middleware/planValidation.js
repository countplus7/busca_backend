const User = require('../models/user.model');
const Plan = require('../models/plan.model');

/**
 * Middleware para validar se o usuário pode publicar propriedades
 * baseado no seu plano ativo
 */
exports.validatePropertyPublication = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    // Buscar usuário com plano ativo
    const user = await User.findById(userId).populate('activePlan');
    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    // Verificar se pode publicar propriedade
    const canPublish = user.canPublishProperty();
    if (!canPublish.allowed) {
      console.log(`[PLAN_VALIDATION] Usuário ${userId} tentou publicar propriedade mas foi bloqueado: ${canPublish.reason}`);
      return res.status(403).json({ 
        error: 'Não é possível publicar propriedade',
        reason: canPublish.reason,
        currentPlan: user.activePlan ? {
          name: user.activePlan.name,
          maxProperties: user.activePlan.maxProperties,
          publishedProperties: user.publishedProperties
        } : null
      });
    }

    // Adicionar informações do plano ao request para uso posterior
    req.userPlan = {
      plan: user.activePlan,
      publishedProperties: user.publishedProperties,
      canPublish: canPublish
    };

    next();
  } catch (error) {
    console.error('Erro na validação do plano:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

/**
 * Middleware para validar se o usuário tem plano ativo
 */
exports.requireActivePlan = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    const user = await User.findById(userId).populate('activePlan');
    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    if (!user.isPlanActive()) {
      console.log(`[PLAN_VALIDATION] Usuário ${userId} tentou acessar recurso sem plano ativo`);
      return res.status(403).json({ 
        error: 'Plano ativo necessário',
        message: 'Você precisa de um plano ativo para acessar este recurso'
      });
    }

    req.userPlan = {
      plan: user.activePlan,
      publishedProperties: user.publishedProperties,
      isActive: true
    };

    next();
  } catch (error) {
    console.error('Erro na validação do plano ativo:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

/**
 * Middleware para validar permissões específicas do plano
 */
exports.validatePlanFeature = (requiredFeature) => {
  return async (req, res, next) => {
    try {
      const userId = req.user.id;
      
      const user = await User.findById(userId).populate('activePlan');
      if (!user) {
        return res.status(404).json({ error: 'Usuário não encontrado' });
      }

      if (!user.isPlanActive()) {
        return res.status(403).json({ 
          error: 'Plano ativo necessário',
          requiredFeature
        });
      }

      // Verificar se o plano tem a funcionalidade necessária
      if (!user.activePlan.features.includes(requiredFeature)) {
        console.log(`[PLAN_VALIDATION] Usuário ${userId} tentou acessar funcionalidade '${requiredFeature}' não disponível no plano ${user.activePlan.name}`);
        return res.status(403).json({ 
          error: 'Funcionalidade não disponível no seu plano',
          requiredFeature,
          currentPlan: user.activePlan.name,
          availableFeatures: user.activePlan.features
        });
      }

      req.userPlan = {
        plan: user.activePlan,
        publishedProperties: user.publishedProperties,
        hasFeature: true
      };

      next();
    } catch (error) {
      console.error('Erro na validação da funcionalidade do plano:', error);
      res.status(500).json({ error: 'Erro interno do servidor' });
    }
  };
};

/**
 * Função utilitária para incrementar contador de propriedades publicadas
 */
exports.incrementUserProperties = async (userId) => {
  try {
    const user = await User.findById(userId);
    if (user) {
      await user.incrementPublishedProperties();
      console.log(`[PLAN_TRACKING] Incrementado contador de propriedades para usuário ${userId}: ${user.publishedProperties + 1}`);
    }
  } catch (error) {
    console.error('Erro ao incrementar propriedades do usuário:', error);
  }
};

/**
 * Função utilitária para decrementar contador de propriedades publicadas
 */
exports.decrementUserProperties = async (userId) => {
  try {
    const user = await User.findById(userId);
    if (user) {
      await user.decrementPublishedProperties();
      console.log(`[PLAN_TRACKING] Decrementado contador de propriedades para usuário ${userId}: ${user.publishedProperties - 1}`);
    }
  } catch (error) {
    console.error('Erro ao decrementar propriedades do usuário:', error);
  }
};