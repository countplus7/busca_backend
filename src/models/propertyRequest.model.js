const mongoose = require('mongoose');

const propertyRequestSchema = new mongoose.Schema({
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
  propertyType: {
    type: String,
    enum: ['casa', 'apartamento', 'terreno', 'comercial', 'rural'],
    required: true
  },
  requestType: {
    type: String,
    enum: ['particular'],
    default: 'particular'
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

const PropertyRequest = mongoose.model('PropertyRequest', propertyRequestSchema);

module.exports = PropertyRequest;