const express = require('express');
const { protect, authorize } = require('../middlewares/auth.middleware');
const propertyLimitService = require('../services/propertyLimitService');
const User = require('../models/user.model');
const Property = require('../models/property.model');

const router = express.Router();

// @desc    Sincronizar contadores de propriedades
// @route   POST /api/admin/sync-property-counts
// @access  Private/Admin
router.post('/sync-property-counts', protect, authorize('admin'), async (req, res) => {
  try {
    console.log('[ADMIN] Iniciando sincronização de contadores...');
    
    const result = await propertyLimitService.recalculateAllUserCounters();
    
    if (result.success) {
      console.log(`[ADMIN] Sincronização concluída: ${result.processed} usuários processados`);
    }
    
    res.json({
      success: result.success,
      message: result.message,
      processed: result.processed,
      errors: result.errors
    });
    
  } catch (error) {
    console.error('[ADMIN] Erro na sincronização:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor',
      details: error.message
    });
  }
});

// @desc    Obter relatório detalhado de propriedades
// @route   GET /api/admin/property-report
// @access  Private/Admin
router.get('/property-report', protect, authorize('admin'), async (req, res) => {
  try {
    const users = await User.find({ 
      userType: { $ne: 'admin' } 
    }).populate('activePlan');
    
    const report = [];
    
    for (const user of users) {
      const activeCount = await Property.countDocuments({
        ownerId: user._id,
        isActive: true
      });
      
      const allCount = await Property.countDocuments({
        ownerId: user._id
      });
      
      const hasInconsistency = user.publishedProperties !== activeCount;
      
      report.push({
        userId: user._id,
        name: user.name,
        email: user.email,
        userType: user.userType,
        planName: user.activePlan?.name || 'Sem plano',
        planActive: user.activePlan && user.isPlanActive(),
        storedCount: user.publishedProperties,
        actualActiveCount: activeCount,
        totalCount: allCount,
        hasInconsistency,
        difference: activeCount - user.publishedProperties
      });
    }
    
    const inconsistencies = report.filter(r => r.hasInconsistency);
    
    res.json({
      totalUsers: report.length,
      inconsistencies: inconsistencies.length,
      users: report,
      summary: {
        totalInconsistencies: inconsistencies.length,
        usersWithPlans: report.filter(r => r.planName !== 'Sem plano').length,
        totalProperties: report.reduce((sum, r) => sum + r.totalCount, 0)
      }
    });
    
  } catch (error) {
    console.error('[ADMIN] Erro no relatório:', error);
    res.status(500).json({
      error: 'Erro ao gerar relatório',
      details: error.message
    });
  }
});

// @desc    Corrigir contador específico de usuário
// @route   POST /api/admin/fix-user-count/:userId
// @access  Private/Admin
router.post('/fix-user-count/:userId', protect, authorize('admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    
    const result = await propertyLimitService.syncPublishedPropertiesCount(userId);
    
    if (result.success) {
      console.log(`[ADMIN] Contador do usuário ${userId} corrigido: ${result.oldCount} -> ${result.newCount}`);
    }
    
    res.json(result);
    
  } catch (error) {
    console.error('[ADMIN] Erro ao corrigir contador:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao corrigir contador',
      details: error.message
    });
  }
});

module.exports = router;