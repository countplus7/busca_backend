const express = require('express');
const {
  getPlans,
  getAllPlans,
  getPlanById,
  createPlan,
  updatePlan,
  deletePlan,
  assignPlanToUser,
  removePlanFromUser,
  addAdditionalPlans,
  selectPlan
} = require('../controllers/plan.controller');
const { protect, admin } = require('../middlewares/auth.middleware');

const router = express.Router();

// Rotas públicas
router.get('/', getPlans);
router.get('/:id', getPlanById);

// Rotas administrativas
router.get('/admin/all', protect, admin, getAllPlans);
router.post('/', protect, admin, createPlan);
router.put('/:id', protect, admin, updatePlan);
router.delete('/:id', protect, admin, deletePlan);

// Rota para corretor selecionar seu próprio plano
router.post('/select/:planId', protect, selectPlan);

// Rotas para atribuir/remover planos de usuários (admin)
router.put('/assign/:userId', protect, admin, assignPlanToUser);
router.delete('/remove/:userId', protect, admin, removePlanFromUser);

// Rota para adicionar planos Bronze, Silver e Gold
router.post('/admin/add-additional', protect, admin, addAdditionalPlans);

module.exports = router;