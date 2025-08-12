const Property = require('../models/property.model');
const User = require('../models/user.model');
const propertyLimitService = require('../services/propertyLimitService');

// Configurações sem cache
const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 100;

// Funções de cache removidas - sem cache

// @desc    Obter todas as propriedades com paginação otimizada
// @route   GET /api/properties
// @access  Public
exports.getProperties = async (req, res) => {
  try {
    const {
      location,
      minPrice,
      maxPrice,
      bedrooms,
      availability,
      category,
      limit = DEFAULT_PAGE_SIZE,
      page = 1,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Validação e sanitização de entrada
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(MAX_PAGE_SIZE, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    // Construir filtros de busca otimizados
    // Para admins, mostrar todas as propriedades (ativas e inativas)
    const filters = {};
    
    // Se não for admin ou não tiver usuário autenticado, filtrar apenas ativas
    if (!req.user || req.user.userType !== 'admin') {
      filters.isActive = true;
    }
    
    if (location) {
      // Busca mais flexível por localização (cidade, bairro, título)
      filters.$or = [
        { 'address.city': { $regex: location, $options: 'i' } },
        { 'address.neighborhood': { $regex: location, $options: 'i' } },
        { title: { $regex: location, $options: 'i' } },
        { description: { $regex: location, $options: 'i' } }
      ];
    }

    if (minPrice || maxPrice) {
      filters.price = {};
      if (minPrice) filters.price.$gte = Number(minPrice);
      if (maxPrice) filters.price.$lte = Number(maxPrice);
    }
    
    if (bedrooms) filters.bedrooms = Number(bedrooms);
    if (category) filters.category = category;
    
    if (availability && availability !== 'both') {
      filters.$or = [
        { availability },
        { availability: 'both' }
      ];
    }

    // Cache desabilitado - busca direta no banco

    // Construir ordenação
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Executar consultas em paralelo para melhor performance
    const [properties, totalProperties] = await Promise.all([
      Property.find(filters)
        .lean()
        .limit(limitNum)
        .skip(skip)
        .sort(sortOptions)
        .select('-__v')
        .populate('ownerId', 'name email userType'),
      Property.countDocuments(filters)
    ]);

    const result = {
      properties,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(totalProperties / limitNum),
        totalItems: totalProperties,
        itemsPerPage: limitNum,
        hasNextPage: pageNum < Math.ceil(totalProperties / limitNum),
        hasPrevPage: pageNum > 1
      },
      meta: {
        timestamp: new Date().toISOString(),
        filters: Object.keys(filters).filter(key => key !== 'isActive')
      }
    };

    // Cache desabilitado - não armazena dados

    res.json(result);
  } catch (error) {
    console.error('Erro ao obter propriedades:', error.message);
    res.status(500).json({ 
      error: 'Erro ao obter propriedades',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Método createProperty removido - duplicado

// @desc    Obter propriedades em destaque
// @route   GET /api/properties/featured
// @access  Public
exports.getFeaturedProperties = async (req, res) => {
  try {
    console.log('Buscando propriedades em destaque no banco de dados');
    
    // Utilizar lean() para melhor performance e select() para limitar os campos retornados
    const featuredProperties = await Property.find({
      isActive: true,
      isFeatured: true
    })
    .lean()
    .limit(10)
    .select('-__v');
    
    console.log(`Encontradas ${featuredProperties.length} propriedades em destaque`);
    
    // Retornar as propriedades encontradas
    return res.json(featuredProperties);
  } catch (error) {
    console.error('Erro ao obter propriedades em destaque:', error.message);
    res.status(500).json({ error: 'Erro ao obter propriedades em destaque' });
  }
};

// @desc    Obter uma propriedade pelo ID
// @route   GET /api/properties/:id
// @access  Public
exports.getPropertyById = async (req, res) => {
  try {
    let property;
    console.log('Backend received identifier:', req.params.id);
    if (req.params.id.startsWith('CA') && req.params.id.length === 6) {
      property = await Property.findOne({ reference: req.params.id })
        .populate('ownerId', 'name email phone userType creci')
        .lean();
    } else {
      property = await Property.findById(req.params.id)
        .populate('ownerId', 'name email phone userType creci')
        .lean();
    }
    
    if (!property) {
      return res.status(404).json({ error: 'Propriedade não encontrada' });
    }
    
    res.json(property);
  } catch (error) {
    console.error('Erro ao obter propriedade:', error.message);
    res.status(500).json({ error: 'Erro ao obter propriedade' });
  }
};

// @desc    Criar uma propriedade
// @route   POST /api/properties
// @access  Private/Corretoria
exports.createProperty = async (req, res) => {
  try {
    // O middleware validatePropertyPublication já validou se o usuário pode publicar
    // e adicionou informações do plano em req.userPlan
    
    // Limpar campos vazios que causam erro de validação
    const propertyData = { ...req.body };
    if (propertyData.solarPosition === '') {
      delete propertyData.solarPosition;
    }
    
    const property = new Property({
      ...propertyData,
      ownerId: req.user._id
    });
    
    const createdProperty = await property.save();
    
    // Atualizar contador de propriedades usando o serviço
    if (req.user.userType !== 'admin') {
      await propertyLimitService.onPropertyPublished(req.user._id);
      console.log(`[PROPERTY_CREATED] Usuário ${req.user._id} publicou propriedade ${createdProperty._id}`);
    } else {
      console.log(`[PROPERTY_CREATED] Admin ${req.user._id} criou propriedade ${createdProperty._id}`);
    }
    
    res.status(201).json({
      message: 'Propriedade criada com sucesso',
      property: createdProperty,
      eventType: 'propertyCreated', // Para o frontend disparar evento
      limitInfo: req.user.userType !== 'admin' ? await propertyLimitService.getUserLimitStats(req.user._id) : null,
      ownerInfo: req.user.userType !== 'admin' && req.userPlan ? {
        publishedProperties: req.userPlan.currentCount + 1,
        maxProperties: req.userPlan.maxProperties
      } : null
    });
  } catch (error) {
    console.error('Erro ao criar propriedade:', error.message);
    res.status(500).json({ error: 'Erro ao criar propriedade' });
  }
};

// @desc    Atualizar uma propriedade
// @route   PUT /api/properties/:id
// @access  Private/Corretoria/Admin
exports.updateProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    
    if (!property) {
      return res.status(404).json({ error: 'Propriedade não encontrada' });
    }
    
    // Verificar se o usuário é o dono ou admin
    if (property.ownerId.toString() !== req.user._id.toString() && req.user.userType !== 'admin') {
      return res.status(403).json({ error: 'Não autorizado' });
    }
    
    Object.keys(req.body).forEach(key => {
      property[key] = req.body[key];
    });
    
    const updatedProperty = await property.save();
    
    res.json(updatedProperty);
  } catch (error) {
    console.error('Erro ao atualizar propriedade:', error.message);
    res.status(500).json({ error: 'Erro ao atualizar propriedade' });
  }
};

// @desc    Deletar uma propriedade
// @route   DELETE /api/properties/:id
// @access  Private/Corretoria/Admin
exports.deleteProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    
    if (!property) {
      return res.status(404).json({ error: 'Propriedade não encontrada' });
    }
    
    // Verificar se o usuário é o dono ou admin
    if (property.ownerId.toString() !== req.user._id.toString() && req.user.userType !== 'admin') {
      return res.status(403).json({ error: 'Não autorizado' });
    }
    
    // Buscar o dono da propriedade para decrementar o contador
    const owner = await User.findById(property.ownerId).populate('activePlan');
    const propertyTitle = property.title;
    const propertyId = property._id;
    
    await property.deleteOne();
    
    // Atualizar contador de propriedades usando o serviço (se não for admin)
    if (owner && owner.userType !== 'admin') {
      await propertyLimitService.onPropertyDeactivated(owner._id);
      console.log(`[PROPERTY_DELETED] Propriedade '${propertyTitle}' (${propertyId}) deletada do usuário ${owner._id}`);
    } else {
      console.log(`[PROPERTY_DELETED] Admin ${req.user._id} deletou propriedade '${propertyTitle}' (${propertyId}) do usuário ${owner?._id || 'desconhecido'}`);
    }
    
    res.json({ 
      message: 'Propriedade removida',
      deletedProperty: {
        id: propertyId,
        title: propertyTitle
      },
      eventType: 'propertyDeleted', // Para o frontend disparar evento
      limitInfo: owner && owner.userType !== 'admin' ? await propertyLimitService.getUserLimitStats(owner._id) : null,
      ownerInfo: owner && owner.userType !== 'admin' ? {
        publishedProperties: Math.max(0, (owner.publishedProperties || 0) - 1),
        planName: owner.activePlan?.name
      } : null
    });
  } catch (error) {
    console.error('Erro ao deletar propriedade:', error.message);
    res.status(500).json({ error: 'Erro ao deletar propriedade' });
  }
};

// @desc    Obter propriedades do usuário logado
// @route   GET /api/properties/my-properties
// @access  Private/Corretoria
exports.getMyProperties = async (req, res) => {
  try {
    const {
      limit = DEFAULT_PAGE_SIZE,
      page = 1,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Validação e sanitização de entrada
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(MAX_PAGE_SIZE, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    // Filtrar apenas propriedades do usuário logado
    const filters = { ownerId: req.user._id };
    
    // DEBUG: Log do usuário
    console.log(`[DEBUG_MY_PROPERTIES] Usuário: ${req.user._id}`);
    console.log(`[DEBUG_MY_PROPERTIES] Filtros aplicados:`, filters);

    // Construir ordenação
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Executar consultas em paralelo
    const [properties, totalProperties] = await Promise.all([
      Property.find(filters)
        .lean()
        .limit(limitNum)
        .skip(skip)
        .sort(sortOptions)
        .select('-__v'),
      Property.countDocuments(filters)
    ]);
    
    console.log(`[DEBUG_MY_PROPERTIES] Total de propriedades encontradas: ${totalProperties}`);
    console.log(`[DEBUG_MY_PROPERTIES] Propriedades retornadas nesta página: ${properties.length}`);

    const result = {
      properties,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(totalProperties / limitNum),
        totalItems: totalProperties,
        itemsPerPage: limitNum,
        hasNextPage: pageNum < Math.ceil(totalProperties / limitNum),
        hasPrevPage: pageNum > 1
      },
      meta: {
        timestamp: new Date().toISOString()
      }
    };

    res.json(result);
  } catch (error) {
    console.error('Erro ao obter minhas propriedades:', error.message);
    res.status(500).json({ 
      error: 'Erro ao obter minhas propriedades',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Marcar/desmarcar propriedade como destaque
// @route   PUT /api/properties/:id/feature
// @access  Private/Admin
exports.toggleFeatured = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    
    if (!property) {
      return res.status(404).json({ error: 'Propriedade não encontrada' });
    }
    
    property.isFeatured = !property.isFeatured;
    
    const updatedProperty = await property.save();
    
    res.json({
      message: `Propriedade ${updatedProperty.isFeatured ? 'adicionada aos destaques' : 'removida dos destaques'}`,
      property: updatedProperty
    });
  } catch (error) {
    console.error('Erro ao atualizar status de destaque:', error.message);
    res.status(500).json({ error: 'Erro ao atualizar status de destaque da propriedade' });
  }
};

// @desc    Ativar/desativar propriedade
// @route   PUT /api/properties/:id/toggle-active
// @access  Private/Corretoria/Admin
exports.toggleActive = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    
    if (!property) {
      return res.status(404).json({ error: 'Propriedade não encontrada' });
    }
    
    // Verificar se o usuário é o dono ou admin
    if (property.ownerId.toString() !== req.user._id.toString() && req.user.userType !== 'admin') {
      return res.status(403).json({ error: 'Não autorizado' });
    }
    
    const wasActive = property.isActive;
    const willBeActive = !wasActive;
    
    // Se vai ativar e não é admin, validar limite
    if (willBeActive && req.user.userType !== 'admin') {
      const limitCheck = await propertyLimitService.canUserPublishProperty(property.ownerId);
      if (!limitCheck.canPublish) {
        return res.status(403).json({
          error: 'Não é possível ativar a propriedade',
          details: {
            reason: limitCheck.reason,
            currentCount: limitCheck.currentCount,
            maxProperties: limitCheck.maxProperties,
            planName: limitCheck.planName,
            remainingSlots: limitCheck.remainingSlots || 0
          }
        });
      }
    }
    
    property.isActive = willBeActive;
    const updatedProperty = await property.save();
    
    // Atualizar contador se não for admin
    const owner = await User.findById(property.ownerId);
    if (owner && owner.userType !== 'admin') {
      if (willBeActive) {
        await propertyLimitService.onPropertyPublished(property.ownerId);
      } else {
        await propertyLimitService.onPropertyDeactivated(property.ownerId);
      }
    }
    
    console.log(`[PROPERTY_TOGGLE] Propriedade ${property._id} ${willBeActive ? 'ativada' : 'desativada'} pelo usuário ${req.user._id}`);
    
    res.json({
      message: `Propriedade ${willBeActive ? 'ativada' : 'desativada'} com sucesso`,
      property: updatedProperty,
      eventType: 'propertyToggled', // Para o frontend disparar evento
      limitInfo: owner && owner.userType !== 'admin' ? await propertyLimitService.getUserLimitStats(property.ownerId) : null
    });
  } catch (error) {
    console.error('Erro ao alterar status da propriedade:', error.message);
    res.status(500).json({ error: 'Erro ao alterar status da propriedade' });
  }
};

// @desc    Obter estatísticas de limite do usuário
// @route   GET /api/properties/limit-stats
// @access  Private/Corretoria
exports.getUserLimitStats = async (req, res) => {
  try {
    const stats = await propertyLimitService.getUserLimitStats(req.user._id);
    
    if (stats.error) {
      return res.status(400).json({ error: stats.error });
    }
    
    res.json(stats);
  } catch (error) {
    console.error('Erro ao obter estatísticas de limite:', error.message);
    res.status(500).json({ error: 'Erro ao obter estatísticas' });
  }
};

// @desc    Sincronizar contador de propriedades do usuário
// @route   POST /api/properties/sync-count
// @access  Private/Corretoria
exports.syncPropertyCount = async (req, res) => {
  try {
    console.log(`[SYNC_COUNT] Usuário ${req.user._id} solicitou sincronização manual`);
    
    // Sincronizar contador usando o serviço
    const syncResult = await propertyLimitService.syncPublishedPropertiesCount(req.user._id);
    
    if (!syncResult.success) {
      return res.status(400).json({ error: syncResult.error });
    }
    
    // Obter estatísticas atualizadas
    const updatedStats = await propertyLimitService.getUserLimitStats(req.user._id);
    
    console.log(`[SYNC_COUNT] Contador sincronizado: ${syncResult.oldCount} -> ${syncResult.newCount}`);
    
    res.json({
      message: 'Contador sincronizado com sucesso',
      syncResult: {
        oldCount: syncResult.oldCount,
        newCount: syncResult.newCount,
        difference: syncResult.difference
      },
      stats: updatedStats
    });
  } catch (error) {
    console.error('Erro ao sincronizar contador:', error.message);
    res.status(500).json({ error: 'Erro ao sincronizar contador de propriedades' });
  }
};