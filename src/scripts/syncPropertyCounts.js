const mongoose = require('mongoose');
const User = require('../models/user.model');
const Property = require('../models/property.model');
const propertyLimitService = require('../services/propertyLimitService');

/**
 * Script para sincronizar contagens de propriedades
 * Corrige inconsistências entre o campo publishedProperties e a contagem real
 */

async function connectDatabase() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/litoral-imoveis';
  
  try {
    await mongoose.connect(mongoUri);
    console.log('✅ Conectado ao MongoDB');
  } catch (error) {
    console.error('❌ Erro ao conectar ao MongoDB:', error);
    process.exit(1);
  }
}

async function syncAllUserCounts() {
  console.log('\n🔄 Iniciando sincronização de contagens...\n');
  
  try {
    const result = await propertyLimitService.recalculateAllUserCounters();
    
    if (result.success) {
      console.log(`✅ Sincronização concluída com sucesso!`);
      console.log(`📊 Usuários processados: ${result.processed}`);
      
      if (result.errors && result.errors.length > 0) {
        console.log(`⚠️  Erros encontrados: ${result.errors.length}`);
        result.errors.forEach(error => {
          console.log(`   - Usuário ${error.userName} (${error.userId}): ${error.error}`);
        });
      }
    } else {
      console.error('❌ Falha na sincronização:', result.error);
    }
    
    return result;
    
  } catch (error) {
    console.error('❌ Erro durante sincronização:', error);
    return { success: false, error: error.message };
  }
}

async function generateDetailedReport() {
  console.log('\n📋 Gerando relatório detalhado...\n');
  
  try {
    // Buscar todos os usuários não-admin
    const users = await User.find({ 
      userType: { $ne: 'admin' } 
    }).populate('activePlan');
    
    let totalUsers = 0;
    let usersWithPlans = 0;
    let inconsistencies = 0;
    let totalProperties = 0;
    
    const reportLines = [];
    reportLines.push('RELATÓRIO DETALHADO DE PROPRIEDADES POR USUÁRIO');
    reportLines.push('='.repeat(60));
    reportLines.push('');
    
    for (const user of users) {
      totalUsers++;
      
      // Contar propriedades ativas
      const activeCount = await Property.countDocuments({
        ownerId: user._id,
        isActive: true
      });
      
      // Contar todas as propriedades
      const allCount = await Property.countDocuments({
        ownerId: user._id
      });
      
      totalProperties += allCount;
      
      const hasInconsistency = user.publishedProperties !== activeCount;
      if (hasInconsistency) inconsistencies++;
      
      if (user.activePlan) usersWithPlans++;
      
      // Informações do plano
      const planInfo = user.activePlan ? 
        `${user.activePlan.name} (max: ${user.activePlan.maxProperties})` :
        'Sem plano';
      
      const planStatus = user.activePlan && user.isPlanActive() ? 
        '✅ Ativo' : 
        user.activePlan ? '❌ Expirado' : '⚪ Sem plano';
      
      // Status de limite
      let limitStatus = '';
      if (user.activePlan && user.isPlanActive()) {
        const usage = (activeCount / user.activePlan.maxProperties) * 100;
        if (activeCount >= user.activePlan.maxProperties) {
          limitStatus = '🔴 Limite atingido';
        } else if (usage >= 80) {
          limitStatus = '🟡 Próximo ao limite';
        } else {
          limitStatus = '🟢 Dentro do limite';
        }
      }
      
      reportLines.push(`Usuário: ${user.name} (${user.email})`);
      reportLines.push(`  ID: ${user._id}`);
      reportLines.push(`  Tipo: ${user.userType}`);
      reportLines.push(`  Plano: ${planInfo} - ${planStatus}`);
      reportLines.push(`  Propriedades ativas: ${activeCount}`);
      reportLines.push(`  Total de propriedades: ${allCount}`);
      reportLines.push(`  Contador do usuário: ${user.publishedProperties} ${hasInconsistency ? '⚠️ INCONSISTENTE' : '✅'}`);
      if (limitStatus) {
        reportLines.push(`  Status do limite: ${limitStatus}`);
      }
      reportLines.push('');
    }
    
    // Resumo
    reportLines.push('RESUMO GERAL');
    reportLines.push('='.repeat(30));
    reportLines.push(`Total de usuários: ${totalUsers}`);
    reportLines.push(`Usuários com planos: ${usersWithPlans}`);
    reportLines.push(`Usuários sem planos: ${totalUsers - usersWithPlans}`);
    reportLines.push(`Total de propriedades: ${totalProperties}`);
    reportLines.push(`Inconsistências encontradas: ${inconsistencies}`);
    reportLines.push('');
    
    // Estatísticas por plano
    const planStats = await User.aggregate([
      { $match: { userType: { $ne: 'admin' }, activePlan: { $exists: true, $ne: null } } },
      { $lookup: { from: 'plans', localField: 'activePlan', foreignField: '_id', as: 'plan' } },
      { $unwind: '$plan' },
      { $group: { _id: '$plan.name', count: { $sum: 1 }, maxProperties: { $first: '$plan.maxProperties' } } },
      { $sort: { maxProperties: 1 } }
    ]);
    
    if (planStats.length > 0) {
      reportLines.push('DISTRIBUIÇÃO POR PLANO');
      reportLines.push('='.repeat(30));
      planStats.forEach(stat => {
        reportLines.push(`${stat._id}: ${stat.count} usuários (limite: ${stat.maxProperties})`);
      });
      reportLines.push('');
    }
    
    const report = reportLines.join('\n');
    console.log(report);
    
    return {
      totalUsers,
      usersWithPlans,
      inconsistencies,
      totalProperties,
      planStats,
      report
    };
    
  } catch (error) {
    console.error('❌ Erro ao gerar relatório:', error);
    return { error: error.message };
  }
}

async function main() {
  console.log('🚀 Script de Sincronização de Contagens de Propriedades');
  console.log('=====================================================\n');
  
  await connectDatabase();
  
  const args = process.argv.slice(2);
  const command = args[0] || 'sync';
  
  try {
    switch (command) {
      case 'sync':
        await syncAllUserCounts();
        break;
        
      case 'report':
        await generateDetailedReport();
        break;
        
      case 'full':
        await generateDetailedReport();
        console.log('\n' + '='.repeat(60) + '\n');
        await syncAllUserCounts();
        break;
        
      default:
        console.log('❌ Comando não reconhecido. Use:');
        console.log('  node syncPropertyCounts.js sync   - Sincronizar contagens');
        console.log('  node syncPropertyCounts.js report - Gerar relatório detalhado');
        console.log('  node syncPropertyCounts.js full   - Relatório + sincronização');
        process.exit(1);
    }
    
  } catch (error) {
    console.error('❌ Erro durante execução:', error);
    process.exit(1);
  }
  
  console.log('\n✅ Script concluído com sucesso!');
  process.exit(0);
}

// Executar apenas se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = {
  syncAllUserCounts,
  generateDetailedReport,
  connectDatabase
};