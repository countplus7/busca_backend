const express = require('express');
const {
  createPropertyRequest,
  getPropertyRequests,
  approvePropertyRequest,
  rejectPropertyRequest
} = require('../controllers/propertyRequest.controller');
const { protect, admin } = require('../middlewares/auth.middleware');

const router = express.Router();

// @route   POST /api/property-requests
// @desc    Create a new property request
// @access  Public
router.post('/', createPropertyRequest);

// @route   GET /api/property-requests
// @desc    Get all property requests
// @access  Private/Admin
router.get('/', protect, admin, getPropertyRequests);

// @route   PUT /api/property-requests/:id/approve
// @desc    Approve a property request
// @access  Private/Admin
router.put('/:id/approve', protect, admin, approvePropertyRequest);

// @route   PUT /api/property-requests/:id/reject
// @desc    Reject a property request
// @access  Private/Admin
router.put('/:id/reject', protect, admin, rejectPropertyRequest);

module.exports = router;