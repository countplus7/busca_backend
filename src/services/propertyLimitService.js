const User = require('../models/user.model');
const Property = require('../models/property.model');
const Plan = require('../models/plan.model');

/**
 * Serviço para gerenciar limites de propriedades por plano
 * Implementa controle rigoroso de limites baseado no plano do usuário
 */
class PropertyLimitService {
  
  /**
   * Verifica se o usuário pode publicar uma nova propriedade
   * @param {string} userId - ID do usuário
   * @returns {Promise<{canPublish: boolean, reason?: string, currentCount: number, maxProperties: number, planName?: string}>}
   */
  async canUserPublishProperty(userId) {
    try {
      console.log(`[PROPERTY_LIMIT] Verificando limite para usuário ${userId}`);
      const user = await User.findById(userId).populate('activePlan');
      
      if (!user) {
        console.error(`[PROPERTY_LIMIT] Usuário ${userId} não encontrado`);
        return {
          canPublish: false,
          reason: 'Usuário não encontrado',
          currentCount: 0,
          maxProperties: 0
        };
      }
      
      console.log(`[PROPERTY_LIMIT] Usuário encontrado: ${user.name}, tipo: ${user.userType}, plano: ${user.activePlan?.name || 'Sem plano'}`)

      // Admin pode publicar ilimitadamente
      if (user.userType === 'admin') {
        return {
          canPublish: true,
          reason: 'Usuário administrador',
          currentCount: 0,
          maxProperties: -1, // -1 indica ilimitado
          planName: 'Admin'
        };
      }

      // Verificar se o usuário tem um plano ativo
      if (!user.activePlan) {
        return {
          canPublish: false,
          reason: 'Nenhum plano ativo',
          currentCount: 0,
          maxProperties: 0
        };
      }

      // Verificar se o plano não expirou
      console.log(`[PROPERTY_LIMIT] Verificando se o plano está ativo...`);
      console.log(`[PROPERTY_LIMIT] planEndDate: ${user.planEndDate}, Data atual: ${new Date()}`);
      
      try {
        const isPlanActive = user.isPlanActive();
        console.log(`[PROPERTY_LIMIT] Plano ativo? ${isPlanActive}`);
        
        if (!isPlanActive) {
          return {
            canPublish: false,
            reason: 'Plano expirado',
            currentCount: 0,
            maxProperties: user.activePlan.maxProperties,
            planName: user.activePlan.name
          };
        }
      } catch (error) {
        console.error(`[PROPERTY_LIMIT] Erro ao verificar se plano está ativo:`, error);
        throw error;
      }

      // Contar propriedades ativas do usuário
      const activePropertiesCount = await this.getActivePropertiesCount(userId);
      
      // Verificar se ainda há limite disponível
      const canPublish = activePropertiesCount < user.activePlan.maxProperties;
      
      return {
        canPublish,
        reason: canPublish ? 'Limite disponível' : 'Limite de propriedades atingido',
        currentCount: activePropertiesCount,
        maxProperties: user.activePlan.maxProperties,
        planName: user.activePlan.name,
        remainingSlots: user.activePlan.maxProperties - activePropertiesCount
      };

    } catch (error) {
      console.error('Erro ao verificar limite de propriedades:', error);
      return {
        canPublish: false,
        reason: 'Erro interno do servidor',
        currentCount: 0,
        maxProperties: 0
      };
    }
  }

  /**
   * Conta o número de propriedades ativas do usuário
   * @param {string} userId - ID do usuário
   * @returns {Promise<number>}
   */
  async getActivePropertiesCount(userId) {
    try {
      return await Property.countDocuments({
        ownerId: userId,
        isActive: true
      });
    } catch (error) {
      console.error('Erro ao contar propriedades ativas:', error);
      return 0;
    }
  }

  /**
   * Sincroniza o contador de propriedades publicadas no usuário
   * @param {string} userId - ID do usuário
   * @returns {Promise<{success: boolean, oldCount: number, newCount: number}>}
   */
  async syncPublishedPropertiesCount(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        return { success: false, error: 'Usuário não encontrado' };
      }

      const oldCount = user.publishedProperties;
      const actualCount = await this.getActivePropertiesCount(userId);
      
      user.publishedProperties = actualCount;
      await user.save();

      return {
        success: true,
        oldCount,
        newCount: actualCount,
        difference: actualCount - oldCount
      };

    } catch (error) {
      console.error('Erro ao sincronizar contador de propriedades:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Atualiza o contador quando uma propriedade é publicada
   * @param {string} userId - ID do usuário
   * @returns {Promise<boolean>}
   */
  async onPropertyPublished(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) return false;

      user.publishedProperties = await this.getActivePropertiesCount(userId);
      await user.save();
      return true;
    } catch (error) {
      console.error('Erro ao atualizar contador após publicação:', error);
      return false;
    }
  }

  /**
   * Atualiza o contador quando uma propriedade é desativada
   * @param {string} userId - ID do usuário
   * @returns {Promise<boolean>}
   */
  async onPropertyDeactivated(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) return false;

      user.publishedProperties = await this.getActivePropertiesCount(userId);
      await user.save();
      return true;
    } catch (error) {
      console.error('Erro ao atualizar contador após desativação:', error);
      return false;
    }
  }

  /**
   * Obter estatísticas de uso do limite para um usuário
   * @param {string} userId - ID do usuário
   * @returns {Promise<object>}
   */
  async getUserLimitStats(userId) {
    try {
      const user = await User.findById(userId).populate('activePlan');
      if (!user) {
        return { error: 'Usuário não encontrado' };
      }

      if (user.userType === 'admin') {
        return {
          planName: 'Administrador',
          isUnlimited: true,
          currentUsage: 0,
          maxProperties: -1,
          usagePercentage: 0,
          remainingSlots: -1
        };
      }

      if (!user.activePlan) {
        return {
          planName: 'Nenhum plano',
          isActive: false,
          currentUsage: 0,
          maxProperties: 0,
          usagePercentage: 0,
          remainingSlots: 0
        };
      }

      const activeCount = await this.getActivePropertiesCount(userId);
      const maxProperties = user.activePlan.maxProperties;
      const usagePercentage = Math.round((activeCount / maxProperties) * 100);
      const remainingSlots = Math.max(0, maxProperties - activeCount);
      
      return {
        planName: user.activePlan.name,
        isActive: user.isPlanActive(),
        planExpired: !user.isPlanActive(),
        currentUsage: activeCount,
        maxProperties,
        usagePercentage,
        remainingSlots,
        planStartDate: user.planStartDate,
        planEndDate: user.planEndDate,
        isNearLimit: usagePercentage >= 80, // Considera "próximo ao limite" quando >= 80%
        isAtLimit: activeCount >= maxProperties
      };

    } catch (error) {
      console.error('Erro ao obter estatísticas de limite:', error);
      return { error: error.message };
    }
  }

  /**
   * Valida se uma operação de propriedade pode ser executada
   * @param {string} userId - ID do usuário
   * @param {string} action - Ação a ser executada ('create', 'activate', 'deactivate')
   * @param {string} propertyId - ID da propriedade (opcional para 'create')
   * @returns {Promise<{allowed: boolean, reason?: string}>}
   */
  async validatePropertyOperation(userId, action, propertyId = null) {
    try {
      switch (action) {
        case 'create':
        case 'activate':
          const limitCheck = await this.canUserPublishProperty(userId);
          return {
            allowed: limitCheck.canPublish,
            reason: limitCheck.reason,
            details: limitCheck
          };
        
        case 'deactivate':
        case 'delete':
          // Sempre permitir desativar/deletar
          return {
            allowed: true,
            reason: 'Operação de remoção sempre permitida'
          };
        
        default:
          return {
            allowed: false,
            reason: 'Ação não reconhecida'
          };
      }
    } catch (error) {
      console.error('Erro ao validar operação:', error);
      return {
        allowed: false,
        reason: 'Erro interno do servidor'
      };
    }
  }

  /**
   * Recalcula todos os contadores de propriedades para todos os usuários
   * Útil para manutenção e correção de inconsistências
   * @returns {Promise<{success: boolean, processed: number, errors: Array}>}
   */
  async recalculateAllUserCounters() {
    try {
      const users = await User.find({ userType: { $ne: 'admin' } });
      let processed = 0;
      const errors = [];

      for (const user of users) {
        try {
          const actualCount = await this.getActivePropertiesCount(user._id);
          if (user.publishedProperties !== actualCount) {
            console.log(`Corrigindo contador do usuário ${user.name}: ${user.publishedProperties} -> ${actualCount}`);
            user.publishedProperties = actualCount;
            await user.save();
          }
          processed++;
        } catch (error) {
          errors.push({
            userId: user._id,
            userName: user.name,
            error: error.message
          });
        }
      }

      return {
        success: true,
        processed,
        errors,
        message: `Processados ${processed} usuários com ${errors.length} erros`
      };

    } catch (error) {
      console.error('Erro ao recalcular contadores:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new PropertyLimitService();