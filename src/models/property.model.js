const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Título é obrigatório'],
    trim: true,
    index: true // Índice para busca por título
  },
  description: {
    type: String,
    required: [true, 'Descrição é obrigatória']
  },
  availability: {
    type: String,
    required: [true, 'Disponibilidade é obrigatória'],
    enum: ['sale', 'rent', 'temporada', 'both'],
    index: true // Índice para filtro por disponibilidade
  },
  category: {
    type: String,
    required: [true, 'Categoria é obrigatória'],
    enum: ['apartment', 'house', 'chacara', 'terrain', 'salon', 'sobrado'],
    index: true // Índice para filtro por categoria
  },
  photos: {
    type: [String],
    required: [true, 'Pelo menos uma foto é obrigatória'],
    validate: {
      validator: function(v) {
        return v.length > 0;
      },
      message: 'Pelo menos uma foto é obrigatória'
    }
  },
  videoLink: {
    type: String,
  },
  bedrooms: {
    type: Number,
    required: [true, 'Número de dormitórios é obrigatório'],
    index: true // Índice para filtro por número de dormitórios
  },
  bathrooms: {
    type: Number,
    required: [true, 'Número de banheiros é obrigatório']
  },
  livingRooms: {
    type: Number,
    required: [true, 'Número de salas é obrigatório']
  },
  solarPosition: {
    type: String,
    enum: ['morning', 'afternoon', 'both']
  },
  totalArea: {
    type: Number,
    required: [true, 'Área total é obrigatória']
  },
  usefulArea: {
    type: Number,
    required: [true, 'Área útil é obrigatória']
  },
  price: {
    type: Number,
    required: [true, 'Preço é obrigatório'],
    index: true // Índice para filtro e ordenação por preço
  },
  condominiumPrice: {
    type: Number
  },
  address: {
    cep: {
      type: String,
      required: [true, 'CEP é obrigatório']
    },
    street: {
      type: String,
      required: [true, 'Rua é obrigatória']
    },
    number: {
      type: String,
      required: [true, 'Número é obrigatório']
    },
    neighborhood: {
      type: String,
      required: [true, 'Bairro é obrigatório'],
      index: true // Índice para busca por bairro
    },
    city: {
      type: String,
      required: [true, 'Cidade é obrigatória'],
      index: true // Índice para busca por cidade
    },
    state: {
      type: String,
      required: [true, 'Estado é obrigatório']
    }
  },
  addressVisibility: {
    type: String,
    enum: ['full_address', 'street_neighborhood', 'neighborhood_only', 'no_address'],
    default: 'street_neighborhood'
  },
  condominiumFeatures: {
    type: [String]
  },
  generalFeatures: {
    type: [String]
  },
  proximityFeatures: {
    type: [String]
  },
  tags: {
    type: [String],
    index: true // Índice para busca por tags
  },
  reference: {
    type: String,
    unique: true,
    index: true
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true // Índice para filtrar por propriedades ativas
  },
  isFeatured: {
    type: Boolean,
    default: false,
    index: true // Índice para filtrar por propriedades em destaque
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true // Índice para busca por proprietário
  },
  telefoneContato: {
    type: String,
    trim: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true // Índice para ordenação por data
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: { updatedAt: 'updatedAt' },
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

propertySchema.pre('save', async function() {
  if (this.reference) return;
  let ref;
  let exists;
  do {
    ref = 'CA' + Math.floor(1000 + Math.random() * 9000).toString();
    exists = await this.constructor.findOne({ reference: ref });
  } while (exists);
  this.reference = ref;
});

// Índice composto para buscas frequentes
propertySchema.index({ isFeatured: 1, isActive: 1 });
propertySchema.index({ 'address.city': 1, category: 1, price: 1 });
propertySchema.index({ availability: 1, bedrooms: 1, price: 1 });

// Otimizar para busca por texto
propertySchema.index({ 
  title: 'text',
  description: 'text', 
  'address.city': 'text', 
  'address.neighborhood': 'text'
}, { 
  weights: { 
    title: 10, 
    'address.city': 5,
    'address.neighborhood': 3, 
    description: 1
  }, 
  name: "property_text_search" 
});

const Property = mongoose.model('Property', propertySchema);

module.exports = Property;

// Adicionar índices para consultas eficientes
propertySchema.index({ isActive: 1, createdAt: -1 });
propertySchema.index({ isActive: 1, isFeatured: 1 });
propertySchema.index({ price: 1, isActive: 1 });
propertySchema.index({ category: 1, isActive: 1 });
propertySchema.index({ availability: 1, isActive: 1 });
propertySchema.index({ 'address.city': 1, 'address.neighborhood': 1 });
propertySchema.index({ 
  title: 'text', 
  description: 'text', 
  'address.city': 'text',
  'address.neighborhood': 'text'
});