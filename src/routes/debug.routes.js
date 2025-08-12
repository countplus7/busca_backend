const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const Property = require('../models/property.model');
const User = require('../models/user.model');

const router = express.Router();

// @desc    Debug - Listar todas as propriedades do usuário
// @route   GET /api/debug/my-properties-detailed
// @access  Private
router.get('/my-properties-detailed', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);
    
    console.log(`[DEBUG_DETAILED] === ANÁLISE DETALHADA DO USUÁRIO ===`);
    console.log(`Usuário: ${user.name} (${user.email})`);
    console.log(`ID: ${userId}`);
    console.log(`Tipo: ${user.userType}`);
    
    // Buscar TODAS as propriedades do usuário (ativas e inativas)
    const allProperties = await Property.find({ ownerId: userId })
      .select('title isActive createdAt reference')
      .sort({ createdAt: -1 });
    
    const activeProperties = allProperties.filter(p => p.isActive);
    const inactiveProperties = allProperties.filter(p => !p.isActive);
    
    console.log(`\n[DEBUG_DETAILED] === RESUMO ===`);
    console.log(`Total de propriedades: ${allProperties.length}`);
    console.log(`Propriedades ativas: ${activeProperties.length}`);
    console.log(`Propriedades inativas: ${inactiveProperties.length}`);
    
    console.log(`\n[DEBUG_DETAILED] === TODAS AS PROPRIEDADES ===`);
    allProperties.forEach((prop, index) => {
      console.log(`${index + 1}. "${prop.title}"`);
      console.log(`   ID: ${prop._id}`);
      console.log(`   Referência: ${prop.reference}`);
      console.log(`   Status: ${prop.isActive ? 'ATIVA' : 'INATIVA'}`);
      console.log(`   Criada em: ${prop.createdAt.toLocaleDateString('pt-BR')}`);
      console.log('');
    });
    
    // Verificar se há duplicatas por título
    const titleCounts = {};
    allProperties.forEach(prop => {
      const title = prop.title.trim().toLowerCase();
      titleCounts[title] = (titleCounts[title] || 0) + 1;
    });
    
    const duplicates = Object.entries(titleCounts)
      .filter(([title, count]) => count > 1)
      .map(([title, count]) => ({ title, count }));
    
    if (duplicates.length > 0) {
      console.log(`\n[DEBUG_DETAILED] === POSSÍVEIS DUPLICATAS ===`);
      duplicates.forEach(dup => {
        console.log(`"${dup.title}": ${dup.count} propriedades`);
      });
    }
    
    // Resposta para o frontend
    res.json({
      user: {
        name: user.name,
        email: user.email,
        id: userId,
        type: user.userType
      },
      summary: {
        total: allProperties.length,
        active: activeProperties.length,
        inactive: inactiveProperties.length
      },
      properties: allProperties.map(prop => ({
        id: prop._id,
        title: prop.title,
        reference: prop.reference,
        isActive: prop.isActive,
        createdAt: prop.createdAt
      })),
      possibleDuplicates: duplicates
    });
    
  } catch (error) {
    console.error('[DEBUG_DETAILED] Erro:', error);
    res.status(500).json({ error: error.message });
  }
});

// @desc    Debug - Limpar propriedades duplicadas
// @route   DELETE /api/debug/clean-duplicates
// @access  Private
router.delete('/clean-duplicates', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);
    
    if (user.userType !== 'admin' && user.email !== 'corretor@litoral.com') {
      return res.status(403).json({ error: 'Operação permitida apenas para o corretor de teste ou admin' });
    }
    
    console.log(`[DEBUG_CLEAN] Iniciando limpeza de duplicatas para ${user.name}`);
    
    const allProperties = await Property.find({ ownerId: userId })
      .sort({ createdAt: 1 }); // Mais antigas primeiro
    
    const seen = new Set();
    const toDelete = [];
    
    allProperties.forEach(prop => {
      const key = prop.title.trim().toLowerCase();
      if (seen.has(key)) {
        toDelete.push(prop);
        console.log(`[DEBUG_CLEAN] Marcado para remoção: "${prop.title}" (${prop._id})`);
      } else {
        seen.add(key);
      }
    });
    
    if (toDelete.length > 0) {
      const deleteResult = await Property.deleteMany({
        _id: { $in: toDelete.map(p => p._id) }
      });
      
      console.log(`[DEBUG_CLEAN] Removidas ${deleteResult.deletedCount} propriedades duplicadas`);
      
      // Atualizar contador do usuário
      const remainingActive = await Property.countDocuments({
        ownerId: userId,
        isActive: true
      });
      
      user.publishedProperties = remainingActive;
      await user.save();
      
      console.log(`[DEBUG_CLEAN] Contador atualizado para ${remainingActive}`);
    }
    
    res.json({
      message: `Limpeza concluída. ${toDelete.length} duplicatas removidas.`,
      removed: toDelete.length,
      remaining: allProperties.length - toDelete.length
    });
    
  } catch (error) {
    console.error('[DEBUG_CLEAN] Erro:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;