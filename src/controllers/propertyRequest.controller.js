const PropertyRequest = require('../models/propertyRequest.model');

// @desc    Create a new property request
// @route   POST /api/property-requests
// @access  Public
exports.createPropertyRequest = async (req, res) => {
  try {
    const { name, email, phone, city, propertyType } = req.body;

    // Check if all required fields are provided
    if (!name || !email || !phone || !city || !propertyType) {
      return res.status(400).json({ message: 'Todos os campos são obrigatórios' });
    }

    // Create property request
    const propertyRequest = await PropertyRequest.create({
      name,
      email,
      phone,
      city,
      propertyType,
      requestType: 'particular'
    });

    res.status(201).json({
      message: 'Solicitação de imóvel criada com sucesso',
      requestId: propertyRequest._id
    });
  } catch (error) {
    console.error('Error creating property request:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

// @desc    Get all property requests
// @route   GET /api/property-requests
// @access  Private/Admin
exports.getPropertyRequests = async (req, res) => {
  try {
    const requests = await PropertyRequest.find({})
      .populate('processedBy', 'name email')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    console.error('Error fetching property requests:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

// @desc    Approve a property request
// @route   PUT /api/property-requests/approve/:id
// @access  Private/Admin
exports.approvePropertyRequest = async (req, res) => {
  try {
    const request = await PropertyRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Solicitação não encontrada' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Esta solicitação já foi processada' });
    }

    // Update request status
    request.status = 'approved';
    request.processedBy = req.user._id;
    request.processedAt = Date.now();
    await request.save();

    res.json({ message: 'Solicitação de imóvel aprovada com sucesso' });
  } catch (error) {
    console.error('Error approving property request:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

// @desc    Reject a property request
// @route   PUT /api/property-requests/reject/:id
// @access  Private/Admin
exports.rejectPropertyRequest = async (req, res) => {
  try {
    const request = await PropertyRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Solicitação não encontrada' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Esta solicitação já foi processada' });
    }

    // Update request status
    request.status = 'rejected';
    request.processedBy = req.user._id;
    request.processedAt = Date.now();
    await request.save();

    res.json({ message: 'Solicitação de imóvel rejeitada' });
  } catch (error) {
    console.error('Error rejecting property request:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};