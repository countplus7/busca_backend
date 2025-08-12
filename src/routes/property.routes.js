const express = require('express');
const { check } = require('express-validator');
const { 
  getProperties, 
  getFeaturedProperties, 
  getPropertyById, 
  createProperty, 
  updateProperty, 
  deleteProperty, 
  toggleFeatured,
  getMyProperties,
  toggleActive,
  getUserLimitStats,
  syncPropertyCount
} = require('../controllers/property.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validator.middleware');
const { validatePropertyPublication } = require('../middleware/validatePropertyPublication');

const router = express.Router();

// Rotas públicas
// @route   GET /api/properties
// @desc    Obter todas as propriedades
// @access  Public
router.get('/', getProperties);

// @route   GET /api/properties/featured
// @desc    Obter propriedades em destaque
// @access  Public
router.get('/featured', getFeaturedProperties);

// Rotas protegidas - devem vir antes das rotas com parâmetros
// @route   GET /api/properties/my-properties
// @desc    Obter propriedades do usuário logado
// @access  Private/Corretoria
router.get('/my-properties', protect, authorize('admin', 'corretoria'), getMyProperties);

// @route   GET /api/properties/limit-stats
// @desc    Obter estatísticas de limite do usuário
// @access  Private/Corretoria
router.get('/limit-stats', protect, authorize('admin', 'corretoria'), getUserLimitStats);

// @route   GET /api/properties/:id
// @desc    Obter uma propriedade pelo ID
// @access  Public
router.get('/:id', getPropertyById);

// @route   POST /api/properties
// @desc    Criar uma propriedade
// @access  Private/Corretoria
router.post(
  '/',
  protect,
  authorize('admin', 'corretoria'),
  validatePropertyPublication, // Validar se o usuário pode publicar baseado no plano
  [
    check('title', 'Título é obrigatório').notEmpty(),
    check('description', 'Descrição é obrigatória').notEmpty(),
    check('availability', 'Disponibilidade é obrigatória').isIn(['sale', 'rent', 'temporada', 'both']),
    check('category', 'Categoria é obrigatória').isIn(['apartment', 'house', 'chacara', 'terrain', 'salon', 'sobrado']),
    check('photos', 'Pelo menos uma foto é obrigatória').isArray({ min: 1 }),
    check('bedrooms', 'Número de dormitórios é obrigatório').isNumeric(),
    check('bathrooms', 'Número de banheiros é obrigatório').isNumeric(),
    check('livingRooms', 'Número de salas é obrigatório').isNumeric(),
    check('totalArea', 'Área total é obrigatória').isNumeric(),
    check('usefulArea', 'Área útil é obrigatória').isNumeric(),
    check('price', 'Preço é obrigatório').isNumeric(),
    check('address.cep', 'CEP é obrigatório').notEmpty(),
    check('address.street', 'Rua é obrigatória').notEmpty(),
    check('address.number', 'Número é obrigatório').notEmpty(),
    check('address.neighborhood', 'Bairro é obrigatório').notEmpty(),
    check('address.city', 'Cidade é obrigatória').notEmpty(),
    check('address.state', 'Estado é obrigatório').notEmpty()
  ],
  validate,
  createProperty
);

// @route   PUT /api/properties/:id
// @desc    Atualizar uma propriedade
// @access  Private/Corretoria/Admin
router.put(
  '/:id',
  protect,
  authorize('admin', 'corretoria'),
  updateProperty
);

// @route   DELETE /api/properties/:id
// @desc    Deletar uma propriedade
// @access  Private/Corretoria/Admin
router.delete(
  '/:id',
  protect,
  authorize('admin', 'corretoria'),
  deleteProperty
);

// @route   PUT /api/properties/:id/feature
// @desc    Marcar/desmarcar propriedade como destaque
// @access  Private/Admin
router.put(
  '/:id/feature',
  protect,
  authorize('admin'),
  toggleFeatured
);

// @route   PUT /api/properties/:id/toggle-active
// @desc    Ativar/desativar propriedade
// @access  Private/Corretoria/Admin
router.put(
  '/:id/toggle-active',
  protect,
  authorize('admin', 'corretoria'),
  toggleActive
);

// @route   POST /api/properties/sync-count
// @desc    Sincronizar contador de propriedades do usuário
// @access  Private/Corretoria
router.post(
  '/sync-count',
  protect,
  authorize('admin', 'corretoria'),
  syncPropertyCount
);

module.exports = router;