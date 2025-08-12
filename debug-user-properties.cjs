require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/user.model');
const Property = require('./src/models/property.model');

async function debugUserProperties() {
  try {
    console.log('🔗 Conectando ao MongoDB...');
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/litoral-imoveis');
    console.log('✅ Conectado!');
    
    console.log('🔍 Analisando usuários e propriedades...\n');
    
    // Buscar todos os usuários não-admin
    const users = await User.find({ 
      userType: { $ne: 'admin' } 
    }).populate('activePlan');
    
    console.log(`📊 Encontrados ${users.length} usuários para analisar:\n`);
    
    for (const user of users) {
      console.log(`👤 USUÁRIO: ${user.name} (${user.email})`);
      console.log(`   ID: ${user._id}`);
      console.log(`   Tipo: ${user.userType}`);
      console.log(`   Plano: ${user.activePlan?.name || 'Sem plano'}`);
      console.log(`   Contador armazenado: ${user.publishedProperties}`);
      
      // Contar propriedades do usuário
      const totalProperties = await Property.countDocuments({
        ownerId: user._id
      });
      
      const activeProperties = await Property.countDocuments({
        ownerId: user._id,
        isActive: true
      });
      
      const inactiveProperties = await Property.countDocuments({
        ownerId: user._id,
        isActive: false
      });
      
      console.log(`   📍 Total de propriedades: ${totalProperties}`);
      console.log(`   ✅ Propriedades ativas: ${activeProperties}`);
      console.log(`   ❌ Propriedades inativas: ${inactiveProperties}`);
      
      // Listar algumas propriedades para verificar
      const userProperties = await Property.find({
        ownerId: user._id
      }).limit(5).select('title isActive createdAt');
      
      console.log(`   📋 Amostra de propriedades:`);
      userProperties.forEach(prop => {
        console.log(`      - "${prop.title}" (${prop.isActive ? 'Ativa' : 'Inativa'}) - ${new Date(prop.createdAt).toLocaleDateString()}`);
      });
      
      if (user.publishedProperties !== activeProperties) {
        console.log(`   ⚠️  INCONSISTÊNCIA DETECTADA!`);
        console.log(`      Contador: ${user.publishedProperties} vs Real: ${activeProperties}`);
      } else {
        console.log(`   ✅ Contador consistente`);
      }
      
      console.log('');
    }
    
    // Estatísticas gerais
    const totalPropertiesAll = await Property.countDocuments();
    const totalActivePropertiesAll = await Property.countDocuments({ isActive: true });
    
    console.log('📈 ESTATÍSTICAS GERAIS:');
    console.log(`   Total de propriedades no sistema: ${totalPropertiesAll}`);
    console.log(`   Propriedades ativas no sistema: ${totalActivePropertiesAll}`);
    console.log(`   Propriedades inativas no sistema: ${totalPropertiesAll - totalActivePropertiesAll}`);
    
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Erro:', error);
    process.exit(1);
  }
}

debugUserProperties();