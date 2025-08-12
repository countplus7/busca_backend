const express = require('express');
const { check } = require('express-validator');
const { 
  getUsers, 
  getUserById, 
  updateUser, 
  deleteUser, 
  getRegistrationRequests, 
  approveRegistrationRequest, 
  rejectRegistrationRequest,
  getUserPlanStatus
} = require('../controllers/user.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validator.middleware');

const router = express.Router();

// Rota para obter status do plano do usuário logado
// @route   GET /api/users/plan-status
// @desc    Obter status do plano do usuário logado
// @access  Private
router.get('/plan-status', protect, getUserPlanStatus);

// Proteger as demais rotas e restringir a admin
router.use(protect, authorize('admin'));

// @route   GET /api/users
// @desc    Obter todos os usuários
// @access  Private/Admin
router.get('/', getUsers);

// @route   GET /api/users/registration-requests
// @desc    Obter todas as solicitações de cadastro
// @access  Private/Admin
router.get('/registration-requests', getRegistrationRequests);

// @route   PUT /api/users/approve-request/:id
// @desc    Aprovar uma solicitação de cadastro
// @access  Private/Admin
router.put('/approve-request/:id', approveRegistrationRequest);

// @route   PUT /api/users/reject-request/:id
// @desc    Rejeitar uma solicitação de cadastro
// @access  Private/Admin
router.put('/reject-request/:id', rejectRegistrationRequest);

// @route   GET /api/users/:id
// @desc    Obter um usuário pelo ID
// @access  Private/Admin
router.get('/:id', getUserById);

// @route   PUT /api/users/:id
// @desc    Atualizar um usuário
// @access  Private/Admin
router.put(
  '/:id',
  [
    check('email', 'Por favor, inclua um email válido').optional().isEmail(),
    check('password', 'A senha precisa ter no mínimo 6 caracteres').optional().isLength({ min: 6 }),
    check('userType', 'Tipo de usuário inválido').optional().isIn(['admin', 'corretoria', 'particular'])
  ],
  validate,
  updateUser
);

// @route   DELETE /api/users/:id
// @desc    Deletar um usuário
// @access  Private/Admin
router.delete('/:id', deleteUser);

module.exports = router;