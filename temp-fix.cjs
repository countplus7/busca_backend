// Script temporário para corrigir contadores
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/user.model');
const Property = require('./src/models/property.model');

async function fixCounts() {
  try {
    console.log('🔗 Conectando ao MongoDB...');
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/litoral-imoveis');
    console.log('✅ Conectado\!');
    
    console.log('📊 Verificando inconsistências...');
    
    const users = await User.find({ 
      userType: { \: 'admin' },
      publishedProperties: { \: 0 }
    });
    
    console.log(\);
    
    let fixed = 0;
    
    for (const user of users) {
      const realCount = await Property.countDocuments({
        ownerId: user._id,
        isActive: true
      });
      
      console.log(\);
      console.log(\);
      console.log(\);
      console.log(\);
      
      if (user.publishedProperties \!== realCount) {
        console.log(\);
        user.publishedProperties = realCount;
        await user.save();
        console.log(\);
        fixed++;
      } else {
        console.log(\);
      }
      console.log('');
    }
    
    console.log(\);
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Erro:', error);
    process.exit(1);
  }
}

fixCounts();
