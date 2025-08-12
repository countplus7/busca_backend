const express = require('express');
const { check } = require('express-validator');
const { register, login, getMe, registerProfessional, registerParticular } = require('../controllers/auth.controller');
const { protect } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validator.middleware');

const router = express.Router();

// @route   POST /api/auth/register
// @desc    Registrar novo usuário
// @access  Public
router.post(
  '/register',
  [
    check('name', 'Nome é obrigatório').notEmpty(),
    check('email', 'Por favor, inclua um email válido').isEmail(),
    check('password', 'A senha precisa ter no mínimo 6 caracteres').isLength({ min: 6 }),
    check('phone', 'Telefone é obrigatório').notEmpty(),
    check('city', 'Cidade é obrigatória').notEmpty(),
    check('userType', 'Tipo de usuário inválido').isIn(['admin', 'corretoria', 'particular'])
  ],
  validate,
  register
);

// @route   POST /api/auth/login
// @desc    Autenticar usuário e obter token
// @access  Public
router.post(
  '/login',
  [
    check('email', 'Por favor, inclua um email válido').isEmail(),
    check('password', 'Senha é obrigatória').exists()
  ],
  validate,
  login
);

// @route   GET /api/auth/me
// @desc    Obter dados do usuário logado
// @access  Private
router.get('/me', protect, getMe);

// @route   POST /api/auth/register-professional
// @desc    Submeter solicitação de registro profissional
// @access  Public
router.post(
  '/register-professional',
  [
    check('name', 'Nome é obrigatório').notEmpty(),
    check('email', 'Por favor, inclua um email válido').isEmail(),
    check('phone', 'Telefone é obrigatório').notEmpty(),
    check('city', 'Cidade é obrigatória').notEmpty(),
    check('stockSize', 'Tamanho do estoque é obrigatório').notEmpty()
  ],
  validate,
  registerProfessional
);

// @route   POST /api/auth/register-particular
// @desc    Submeter solicitação de registro particular
// @access  Public
router.post(
  '/register-particular',
  [
    check('name', 'Nome é obrigatório').notEmpty(),
    check('email', 'Por favor, inclua um email válido').isEmail(),
    check('phone', 'Telefone é obrigatório').notEmpty(),
    check('city', 'Cidade é obrigatória').notEmpty()
  ],
  validate,
  registerParticular
);

module.exports = router; 