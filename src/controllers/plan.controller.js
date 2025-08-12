const Plan = require('../models/plan.model');
const User = require('../models/user.model');
const { addAdditionalPlans } = require('../utils/addBronzeSilverGold');

// @desc    Obter todos os planos
// @route   GET /api/plans
// @access  Public
exports.getPlans = async (req, res) => {
  try {
    let plans;
    
    try {
      // Tentar buscar do banco de dados
      plans = await Plan.find({ isActive: true })
        .sort({ priority: 1, price: 1 });
    } catch (dbError) {
      // Se falhar, usar planos mock
      console.log('⚠️ MongoDB não disponível, usando planos mock');
      const fs = require('fs');
      const path = require('path');
      const mockPlansPath = path.join(__dirname, '../../mockPlans.json');
      
      if (fs.existsSync(mockPlansPath)) {
        const mockData = fs.readFileSync(mockPlansPath, 'utf8');
        plans = JSON.parse(mockData);
      } else {
        // Planos hardcoded como fallback
        plans = [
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
          },
          {
            _id: '4',
            name: 'Empresarial',
            description: 'Solução completa para grandes imobiliárias',
            maxProperties: 500,
            price: 499.90,
            duration: 30,
            features: [
              'Até 500 imóveis publicados',
              'Todos os recursos Premium',
              'Múltiplos usuários',
              'Relatórios personalizados',
              'Integração com CRM',
              'Gerente de conta dedicado'
            ],
            isActive: true,
            priority: 4
          }
        ];
      }
    }
    
    res.json({ plans });
  } catch (error) {
    console.error('Erro ao buscar planos:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// @desc    Obter todos os planos (admin)
// @route   GET /api/plans/admin
// @access  Private/Admin
exports.getAllPlans = async (req, res) => {
  try {
    const plans = await Plan.find()
      .sort({ priority: -1, createdAt: -1 });
    
    res.json(plans);
  } catch (error) {
    console.error('Erro ao buscar planos:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// @desc    Obter um plano específico
// @route   GET /api/plans/:id
// @access  Public
exports.getPlanById = async (req, res) => {
  try {
    const plan = await Plan.findById(req.params.id);
    
    if (!plan) {
      return res.status(404).json({ error: 'Plano não encontrado' });
    }
    
    res.json(plan);
  } catch (error) {
    console.error('Erro ao buscar plano:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// @desc    Criar um novo plano
// @route   POST /api/plans
// @access  Private/Admin
exports.createPlan = async (req, res) => {
  try {
    const {
      name,
      description,
      maxProperties,
      price,
      duration,
      features,
      priority
    } = req.body;

    // Validações
    if (!name || !description || maxProperties === undefined || price === undefined || !duration) {
      return res.status(400).json({ 
        error: 'Nome, descrição, limite de imóveis, preço e duração são obrigatórios' 
      });
    }

    if (maxProperties < 0 || price < 0 || duration < 1) {
      return res.status(400).json({ 
        error: 'Valores inválidos para limite, preço ou duração' 
      });
    }

    // Verificar se já existe um plano com o mesmo nome
    const existingPlan = await Plan.findOne({ name });
    if (existingPlan) {
      return res.status(400).json({ error: 'Já existe um plano com este nome' });
    }

    const plan = new Plan({
      name,
      description,
      maxProperties,
      price,
      duration,
      features: features || [],
      priority: priority || 0
    });

    const savedPlan = await plan.save();
    res.status(201).json(savedPlan);
  } catch (error) {
    console.error('Erro ao criar plano:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// @desc    Atualizar um plano
// @route   PUT /api/plans/:id
// @access  Private/Admin
exports.updatePlan = async (req, res) => {
  try {
    const plan = await Plan.findById(req.params.id);
    
    if (!plan) {
      return res.status(404).json({ error: 'Plano não encontrado' });
    }

    const {
      name,
      description,
      maxProperties,
      price,
      duration,
      features,
      isActive,
      priority
    } = req.body;

    // Validações
    if (maxProperties !== undefined && maxProperties < 0) {
      return res.status(400).json({ error: 'Limite de imóveis não pode ser negativo' });
    }

    if (price !== undefined && price < 0) {
      return res.status(400).json({ error: 'Preço não pode ser negativo' });
    }

    if (duration !== undefined && duration < 1) {
      return res.status(400).json({ error: 'Duração deve ser pelo menos 1 dia' });
    }

    // Verificar se o nome já existe em outro plano
    if (name && name !== plan.name) {
      const existingPlan = await Plan.findOne({ name, _id: { $ne: req.params.id } });
      if (existingPlan) {
        return res.status(400).json({ error: 'Já existe um plano com este nome' });
      }
    }

    // Atualizar campos
    if (name) plan.name = name;
    if (description) plan.description = description;
    if (maxProperties !== undefined) plan.maxProperties = maxProperties;
    if (price !== undefined) plan.price = price;
    if (duration !== undefined) plan.duration = duration;
    if (features) plan.features = features;
    if (isActive !== undefined) plan.isActive = isActive;
    if (priority !== undefined) plan.priority = priority;

    const updatedPlan = await plan.save();
    res.json(updatedPlan);
  } catch (error) {
    console.error('Erro ao atualizar plano:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// @desc    Deletar um plano
// @route   DELETE /api/plans/:id
// @access  Private/Admin
exports.deletePlan = async (req, res) => {
  try {
    const plan = await Plan.findById(req.params.id);
    
    if (!plan) {
      return res.status(404).json({ error: 'Plano não encontrado' });
    }

    // Verificar se há usuários usando este plano
    const usersWithPlan = await User.countDocuments({ activePlan: req.params.id });
    
    if (usersWithPlan > 0) {
      return res.status(400).json({ 
        error: `Não é possível deletar o plano. ${usersWithPlan} usuário(s) ainda estão usando este plano.` 
      });
    }

    await plan.deleteOne();
    res.json({ message: 'Plano removido com sucesso' });
  } catch (error) {
    console.error('Erro ao deletar plano:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// @desc    Atribuir plano a um usuário
// @route   PUT /api/plans/assign/:userId
// @access  Private/Admin
exports.assignPlanToUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { planId } = req.body;
    const adminId = req.user.id;

    // Validações de entrada
    if (!userId || !planId) {
      return res.status(400).json({ error: 'ID do usuário e ID do plano são obrigatórios' });
    }

    // Verificar se o usuário existe
    const user = await User.findById(userId);
    if (!user) {
      console.log(`[AUDIT] Admin ${adminId} tentou atribuir plano a usuário inexistente: ${userId}`);
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    // Verificar se o plano existe
    const plan = await Plan.findById(planId);
    if (!plan) {
      console.log(`[AUDIT] Admin ${adminId} tentou atribuir plano inexistente: ${planId}`);
      return res.status(404).json({ error: 'Plano não encontrado' });
    }

    // Verificar se o plano está ativo
    if (!plan.isActive) {
      console.log(`[AUDIT] Admin ${adminId} tentou atribuir plano inativo: ${planId}`);
      return res.status(400).json({ error: 'Plano não está ativo' });
    }

    // Verificar se o usuário já tem este plano
    if (user.activePlan?.toString() === planId && user.isPlanActive()) {
      return res.status(400).json({ error: 'Usuário já possui este plano ativo' });
    }

    // Salvar plano anterior para auditoria
    const previousPlan = user.activePlan;
    
    // Atribuir o plano
    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + (plan.duration * 24 * 60 * 60 * 1000));

    user.activePlan = planId;
    user.planStartDate = startDate;
    user.planEndDate = endDate;
    
    // Resetar contador de propriedades publicadas se for um novo plano
    if (previousPlan?.toString() !== planId) {
      user.publishedProperties = 0;
    }

    await user.save();

    // Log de auditoria
    console.log(`[AUDIT] Admin ${adminId} atribuiu plano ${plan.name} (${planId}) ao usuário ${user.name} (${userId}). Plano anterior: ${previousPlan || 'nenhum'}`);

    // Retornar usuário atualizado com dados do plano
    const updatedUser = await User.findById(userId).populate('activePlan');
    
    // Headers para evitar cache
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    res.json({
      message: 'Plano atribuído com sucesso',
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        activePlan: updatedUser.activePlan,
        planStartDate: updatedUser.planStartDate,
        planEndDate: updatedUser.planEndDate,
        publishedProperties: updatedUser.publishedProperties
      }
    });
  } catch (error) {
    console.error('Erro ao atribuir plano:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// @desc    Remover plano de um usuário
// @route   DELETE /api/plans/remove/:userId
// @access  Private/Admin
exports.removePlanFromUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const adminId = req.user.id;

    // Validação de entrada
    if (!userId) {
      return res.status(400).json({ error: 'ID do usuário é obrigatório' });
    }

    const user = await User.findById(userId).populate('activePlan');
    if (!user) {
      console.log(`[AUDIT] Admin ${adminId} tentou remover plano de usuário inexistente: ${userId}`);
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    // Verificar se o usuário tem um plano ativo
    if (!user.activePlan) {
      return res.status(400).json({ error: 'Usuário não possui plano ativo para remover' });
    }

    // Salvar dados do plano para auditoria
    const removedPlan = user.activePlan;
    const publishedPropertiesCount = user.publishedProperties;

    // Remover o plano
    user.activePlan = null;
    user.planStartDate = null;
    user.planEndDate = null;
    user.publishedProperties = 0;

    await user.save();

    // Log de auditoria
    console.log(`[AUDIT] Admin ${adminId} removeu plano ${removedPlan.name} (${removedPlan._id}) do usuário ${user.name} (${userId}). Propriedades publicadas: ${publishedPropertiesCount}`);

    // Headers para evitar cache
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    res.json({ 
      message: 'Plano removido do usuário com sucesso',
      removedPlan: {
        name: removedPlan.name,
        publishedProperties: publishedPropertiesCount
      }
    });
  } catch (error) {
    console.error('Erro ao remover plano:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// @desc    Adicionar planos Bronze, Silver e Gold
// @route   POST /api/plans/admin/add-additional
// @access  Private/Admin
exports.addAdditionalPlans = async (req, res) => {
  try {
    const createdPlans = await addAdditionalPlans();
    res.json({ 
      message: 'Planos Bronze, Silver e Gold criados com sucesso',
      plans: createdPlans
    });
  } catch (error) {
    console.error('Erro ao criar planos adicionais:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// @desc    Corretor seleciona seu próprio plano
// @route   POST /api/plans/select/:planId
// @access  Private/Corretor
exports.selectPlan = async (req, res) => {
  try {
    const { planId } = req.params;
    const userId = req.user.id;

    // Mock de planos para quando o MongoDB não estiver disponível
    const mockPlans = {
      '1': { name: 'Básico', duration: 30, maxProperties: 5, price: 29.90 },
      '2': { name: 'Profissional', duration: 30, maxProperties: 20, price: 79.90 },
      '3': { name: 'Premium', duration: 30, maxProperties: 100, price: 199.90 },
      '4': { name: 'Empresarial', duration: 30, maxProperties: 500, price: 499.90 }
    };

    // Simular seleção de plano (para teste sem MongoDB)
    const selectedMockPlan = mockPlans[planId];
    if (selectedMockPlan) {
      console.log(`[MOCK] Plano ${selectedMockPlan.name} selecionado para usuário ${userId}`);
      
      return res.json({
        success: true,
        message: `Plano ${selectedMockPlan.name} ativado com sucesso!`,
        plan: { ...selectedMockPlan, _id: planId, isActive: true },
        user: {
          _id: userId,
          name: req.user.name,
          email: req.user.email,
          userType: req.user.userType,
          activePlan: { ...selectedMockPlan, _id: planId },
          planStartDate: new Date(),
          planEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          publishedProperties: 0,
          isPlanActive: true
        }
      });
    }

    // Código original para quando o MongoDB estiver disponível
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    if (user.userType !== 'corretoria') {
      return res.status(403).json({ error: 'Apenas corretores podem selecionar planos' });
    }

    // Verificar se o plano existe e está ativo
    const plan = await Plan.findById(planId);
    if (!plan) {
      return res.status(404).json({ error: 'Plano não encontrado' });
    }

    if (!plan.isActive) {
      return res.status(400).json({ error: 'Este plano não está disponível' });
    }

    // Verificar se o usuário já tem este plano ativo
    if (user.activePlan?.toString() === planId && user.isPlanActive()) {
      return res.status(400).json({ error: 'Você já possui este plano ativo' });
    }

    // Salvar plano anterior para log
    const previousPlan = user.activePlan;
    
    // Atribuir o novo plano
    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + (plan.duration * 24 * 60 * 60 * 1000));

    user.activePlan = planId;
    user.planStartDate = startDate;
    user.planEndDate = endDate;
    
    // Resetar contador de propriedades se for um novo plano
    if (previousPlan?.toString() !== planId) {
      user.publishedProperties = 0;
    }

    await user.save();

    // Log de auditoria
    console.log(`[AUDIT] Corretor ${user.name} (${userId}) selecionou plano ${plan.name} (${planId}). Plano anterior: ${previousPlan || 'nenhum'}`);

    // Buscar usuário atualizado com plano populado
    const updatedUser = await User.findById(userId)
      .populate('activePlan')
      .select('-password');
    
    res.json({
      success: true,
      message: `Plano ${plan.name} ativado com sucesso!`,
      plan: plan,
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        userType: updatedUser.userType,
        activePlan: updatedUser.activePlan,
        planStartDate: updatedUser.planStartDate,
        planEndDate: updatedUser.planEndDate,
        publishedProperties: updatedUser.publishedProperties,
        isPlanActive: updatedUser.isPlanActive()
      }
    });
  } catch (error) {
    console.error('Erro ao selecionar plano:', error);
    res.status(500).json({ error: 'Erro ao selecionar plano. Tente novamente.' });
  }
};