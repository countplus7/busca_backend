const mongoose = require('mongoose');

const registrationRequestSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    required: true
  },
  city: {
    type: String,
    required: true
  },
  creci: {
    type: String
  },
  userType: {
    type: String,
    enum: ['corretoria', 'particular'],
    default: 'particular'
  },
  stockSize: {
    type: String
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  processedAt: {
    type: Date
  }
});

const RegistrationRequest = mongoose.model('RegistrationRequest', registrationRequestSchema);

module.exports = RegistrationRequest;