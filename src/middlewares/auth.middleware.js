const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

exports.protect = async (req, res, next) => {
  let token;

  // Verificar se o token está nos headers
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // Verificar se o token existe
  if (!token) {
    return res.status(401).json({ error: 'Não autorizado, token não fornecido' });
  }

  // Validar se o token não está vazio ou undefined
  if (token === 'undefined' || token === 'null' || !token.trim()) {
    console.error('Token inválido recebido:', token);
    return res.status(401).json({ error: 'Token inválido' });
  }

  try {
    // Verificar o token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Obter o usuário do token
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({ error: 'Usuário não encontrado' });
    }

    if (!user.isApproved) {
      return res.status(401).json({ error: 'Seu cadastro ainda não foi aprovado' });
    }

    // Adicionar o usuário ao objeto de requisição
    req.user = user;
    next();
  } catch (error) {
    console.error(error);
    return res.status(401).json({ error: 'Token inválido ou expirado' });
  }
};

// Middleware para autorização por tipo de usuário
exports.authorize = (...userTypes) => {
  return (req, res, next) => {
    // Verificar se o usuário existe na requisição
    if (!req.user) {
      return res.status(401).json({ error: 'Usuário não autenticado' });
    }
    
    if (!userTypes.includes(req.user.userType)) {
      return res.status(403).json({ error: 'Você não tem permissão para acessar este recurso' });
    }
    next();
  };
};

// Middleware específico para administradores
exports.admin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Usuário não autenticado' });
  }
  
  if (req.user.userType !== 'admin') {
    return res.status(403).json({ error: 'Acesso negado. Apenas administradores podem acessar este recurso.' });
  }
  
  next();
};