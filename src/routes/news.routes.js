const express = require('express');
const { check } = require('express-validator');
const {
  getNews,
  getNewsById,
  createNews,
  updateNews,
  deleteNews
} = require('../controllers/news.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validator.middleware');

const router = express.Router();

// Rotas públicas
// @route   GET /api/news
// @desc    Obter todas as notícias
// @access  Public
router.get('/', getNews);

// @route   GET /api/news/:id
// @desc    Obter uma notícia pelo ID
// @access  Public
router.get('/:id', getNewsById);

// Rotas protegidas
// @route   POST /api/news
// @desc    Criar uma notícia
// @access  Private/Admin
router.post(
  '/',
  protect,
  authorize('admin'),
  [
    check('title', 'Título é obrigatório').notEmpty(),
    check('content', 'Conteúdo é obrigatório').notEmpty()
  ],
  validate,
  createNews
);

// @route   PUT /api/news/:id
// @desc    Atualizar uma notícia
// @access  Private/Admin
router.put(
  '/:id',
  protect,
  authorize('admin'),
  updateNews
);

// @route   DELETE /api/news/:id
// @desc    Deletar uma notícia
// @access  Private/Admin
router.delete(
  '/:id',
  protect,
  authorize('admin'),
  deleteNews
);

module.exports = router; 