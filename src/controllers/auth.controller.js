const User = require('../models/user.model');
const RegistrationRequest = require('../models/registrationRequest.model');
const generateToken = require('../utils/generateToken');

// @desc    Registrar novo usuário
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { name, email, password, phone, city, userType } = req.body;

    // Verificar se o email já existe
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ error: 'Email já está em uso' });
    }

    // Criar usuário
    const user = await User.create({
      name,
      email,
      password,
      phone,
      city,
      userType,
      // Apenas admin é aprovado por padrão
      isApproved: userType === 'admin'
    });

    if (user) {
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        userType: user.userType,
        isApproved: user.isApproved,
        token: generateToken(user._id)
      });
    } else {
      res.status(400).json({ error: 'Dados inválidos' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao registrar usuário' });
  }
};

// @desc    Autenticar usuário
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).populate('activePlan');

    if (!user) {
      return res.status(401).json({ error: 'Email ou senha inválidos' });
    }

    // Verificar senha
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return res.status(401).json({ error: 'Email ou senha inválidos' });
    }

    if (!user.isApproved) {
      return res.status(401).json({ error: 'Seu cadastro ainda não foi aprovado' });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      userType: user.userType,
      isApproved: user.isApproved,
      profilePhoto: user.profilePhoto,
      activePlan: user.activePlan,
      planStartDate: user.planStartDate,
      planEndDate: user.planEndDate,
      publishedProperties: user.publishedProperties,
      creci: user.creci,
      token: generateToken(user._id)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao autenticar usuário' });
  }
};

// @desc    Obter dados do usuário logado
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('activePlan');
    
    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }
    
    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao obter dados do usuário' });
  }
};

// @desc    Submeter solicitação de registro profissional
// @route   POST /api/auth/register-professional
// @access  Public
exports.registerProfessional = async (req, res) => {
  try {
    const { name, email, phone, city, creci, stockSize } = req.body;

    const registrationRequest = await RegistrationRequest.create({
      name,
      email,
      phone,
      city,
      creci,
      userType: 'corretoria',
      stockSize
    });

    res.status(201).json({
      message: 'Cadastro realizado! Nossa equipe entrará em contato para dar continuidade na publicação do seu anúncio.',
      requestId: registrationRequest._id
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao processar solicitação de cadastro profissional' });
  }
};

// @desc    Submeter solicitação de registro particular
// @route   POST /api/auth/register-particular
// @access  Public
exports.registerParticular = async (req, res) => {
  try {
    const { name, email, phone, city } = req.body;

    const registrationRequest = await RegistrationRequest.create({
      name,
      email,
      phone,
      city,
      userType: 'particular'
    });

    res.status(201).json({
      message: 'Cadastro realizado! Nossa equipe entrará em contato para dar continuidade na publicação do seu anúncio.',
      requestId: registrationRequest._id
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao processar solicitação de cadastro particular' });
  }
};