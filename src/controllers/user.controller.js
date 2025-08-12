const User = require('../models/user.model');
const RegistrationRequest = require('../models/registrationRequest.model');
const propertyLimitService = require('../services/propertyLimitService');

// @desc    Obter todos os usuários
// @route   GET /api/users
// @access  Private/Admin
exports.getUsers = async (req, res) => {
  try {
    // Sempre popular o plano ativo para ter dados atualizados
    const users = await User.find({})
      .select('-password')
      .populate('activePlan')
      .lean(); // Usar lean() para melhor performance
    
    // Adicionar header para prevenir cache
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao obter usuários' });
  }
};

// @desc    Obter um usuário pelo ID
// @route   GET /api/users/:id
// @access  Private/Admin
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('activePlan')
      .lean();
    
    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }
    
    // Adicionar header para prevenir cache
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao obter usuário' });
  }
};

// @desc    Atualizar um usuário
// @route   PUT /api/users/:id
// @access  Private/Admin
exports.updateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }
    
    user.name = req.body.name || user.name;
    user.email = req.body.email || user.email;
    user.phone = req.body.phone || user.phone;
    user.city = req.body.city || user.city;
    user.userType = req.body.userType || user.userType;
    user.isApproved = req.body.isApproved !== undefined ? req.body.isApproved : user.isApproved;

    user.activePlan = req.body.activePlan || user.activePlan;
    user.creci = req.body.creci || user.creci;
    user.stockSize = req.body.stockSize || user.stockSize;
    
    if (req.body.password) {
      user.password = req.body.password;
    }
    
    const updatedUser = await user.save();
    
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      phone: updatedUser.phone,
      city: updatedUser.city,
      userType: updatedUser.userType,
      isApproved: updatedUser.isApproved,

      activePlan: updatedUser.activePlan,
      creci: updatedUser.creci,
      stockSize: updatedUser.stockSize
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao atualizar usuário' });
  }
};

// @desc    Deletar um usuário
// @route   DELETE /api/users/:id
// @access  Private/Admin
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }
    
    await user.deleteOne();
    res.json({ message: 'Usuário removido' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao deletar usuário' });
  }
};

// @desc    Obter todas as solicitações de cadastro
// @route   GET /api/users/registration-requests
// @access  Private/Admin
exports.getRegistrationRequests = async (req, res) => {
  try {
    const requests = await RegistrationRequest.find({ status: 'pending' })
      .sort({ createdAt: -1 });
    
    res.json(requests);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao obter solicitações de cadastro' });
  }
};

// @desc    Aprovar uma solicitação de cadastro
// @route   PUT /api/users/approve-request/:id
// @access  Private/Admin
exports.approveRegistrationRequest = async (req, res) => {
  try {
    const request = await RegistrationRequest.findById(req.params.id);
    
    if (!request) {
      return res.status(404).json({ error: 'Solicitação não encontrada' });
    }
    
    // Usar senha fornecida ou gerar senha temporária
    const password = req.body.password || Math.random().toString(36).slice(-8);
    
    // Criar usuário
    const user = await User.create({
      name: request.name,
      email: request.email,
      password: password,
      phone: request.phone,
      city: request.city,
      creci: request.creci,
      userType: request.userType,
      isApproved: true,
      stockSize: request.stockSize
    });
    
    // Atualizar solicitação
    request.status = 'approved';
    request.processedBy = req.user._id;
    request.processedAt = Date.now();
    await request.save();
    
    res.json({
      message: 'Solicitação aprovada e usuário criado com sucesso',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        passwordSet: !!req.body.password,
        ...(req.body.password ? {} : { tempPassword: password })
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao aprovar solicitação' });
  }
};

// @desc    Rejeitar uma solicitação de cadastro
// @route   PUT /api/users/reject-request/:id
// @access  Private/Admin
exports.rejectRegistrationRequest = async (req, res) => {
  try {
    const request = await RegistrationRequest.findById(req.params.id);
    
    if (!request) {
      return res.status(404).json({ error: 'Solicitação não encontrada' });
    }
    
    request.status = 'rejected';
    request.processedBy = req.user._id;
    request.processedAt = Date.now();
    await request.save();
    
    res.json({ message: 'Solicitação de cadastro rejeitada' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao rejeitar solicitação' });
  }
};

// @desc    Obter status do plano do usuário logado
// @route   GET /api/users/plan-status
// @access  Private
exports.getUserPlanStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('activePlan');
    
    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    // DEBUG: Informações do usuário
    console.log(`[DEBUG_USER] Usuário: ${user.name} (${user.email})`);
    console.log(`[DEBUG_USER] ID do usuário: ${user._id}`);
    console.log(`[DEBUG_USER] Contador armazenado: ${user.publishedProperties}`);
    
    // Obter contagem real de propriedades ativas
    const realActiveCount = await propertyLimitService.getActivePropertiesCount(user._id);
    console.log(`[DEBUG_USER] Contagem real de propriedades ativas: ${realActiveCount}`);
    
    // Fazer uma verificação adicional diretamente
    const Property = require('../models/property.model');
    const directCount = await Property.countDocuments({
      ownerId: user._id,
      isActive: true
    });
    console.log(`[DEBUG_USER] Verificação direta no banco: ${directCount}`);
    
    // Listar algumas propriedades para debug
    const userProperties = await Property.find({
      ownerId: user._id
    }).limit(5).select('title isActive createdAt');
    console.log(`[DEBUG_USER] Propriedades do usuário:`, userProperties.map(p => ({
      title: p.title,
      isActive: p.isActive,
      date: p.createdAt
    })));
    
    // Sincronizar contador se necessário
    if (user.publishedProperties !== realActiveCount) {
      console.log(`[SYNC_PLAN_STATUS] Usuário ${user._id}: ${user.publishedProperties} -> ${realActiveCount}`);
      user.publishedProperties = realActiveCount;
      await user.save();
    }

    // Usar o serviço de limite para verificar se pode publicar
    const limitCheck = await propertyLimitService.canUserPublishProperty(user._id);
    const isPlanActive = user.isPlanActive();

    const planStatus = {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        userType: user.userType,
        publishedProperties: realActiveCount // Usar contagem real
      },
      plan: user.activePlan ? {
        id: user.activePlan._id,
        name: user.activePlan.name,
        description: user.activePlan.description,
        maxProperties: user.activePlan.maxProperties,
        features: user.activePlan.features,
        price: user.activePlan.price,
        duration: user.activePlan.duration
      } : null,
      planDates: {
        startDate: user.planStartDate,
        endDate: user.planEndDate,
        isActive: isPlanActive,
        daysRemaining: user.planEndDate ? Math.max(0, Math.ceil((new Date(user.planEndDate) - new Date()) / (1000 * 60 * 60 * 24))) : 0
      },
      limits: {
        canPublishProperty: limitCheck.canPublish,
        reason: limitCheck.reason || null,
        propertiesUsed: realActiveCount, // Usar contagem real
        propertiesLimit: limitCheck.maxProperties,
        propertiesRemaining: limitCheck.remainingSlots || 0 // Usar dados do serviço
      },
      warnings: []
    };

    // Adicionar avisos baseados no status
    if (!user.activePlan) {
      planStatus.warnings.push({
        type: 'no_plan',
        message: 'Você não possui um plano ativo. Contrate um plano para publicar imóveis.',
        severity: 'high'
      });
    } else if (!isPlanActive) {
      planStatus.warnings.push({
        type: 'plan_expired',
        message: 'Seu plano expirou. Renove para continuar publicando imóveis.',
        severity: 'high'
      });
    } else {
      // Avisos para planos ativos
      const daysRemaining = planStatus.planDates.daysRemaining;
      const propertiesRemaining = planStatus.limits.propertiesRemaining;

      if (daysRemaining <= 7 && daysRemaining > 0) {
        planStatus.warnings.push({
          type: 'plan_expiring',
          message: `Seu plano expira em ${daysRemaining} dia(s). Considere renovar.`,
          severity: 'medium'
        });
      }

      const remainingSlots = limitCheck.remainingSlots || 0;
      
      if (remainingSlots <= 2 && remainingSlots > 0) {
        planStatus.warnings.push({
          type: 'properties_limit_near',
          message: `Você pode publicar apenas mais ${remainingSlots} imóvel(is).`,
          severity: 'medium'
        });
      } else if (remainingSlots === 0) {
        planStatus.warnings.push({
          type: 'properties_limit_reached',
          message: 'Limite de imóveis atingido. Upgrade seu plano para publicar mais.',
          severity: 'high'
        });
      }
    }

    console.log(`[PLAN_STATUS] Usuário ${user._id} consultou status do plano: ${user.activePlan?.name || 'sem plano'}`);
    
    res.json(planStatus);
  } catch (error) {
    console.error('Erro ao obter status do plano:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};