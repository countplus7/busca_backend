const News = require('../models/news.model');

// @desc    Obter todas as notícias
// @route   GET /api/news
// @access  Public
exports.getNews = async (req, res) => {
  try {
    const { limit = 5, page = 1 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    // Para admins, mostrar todas as notícias (ativas e inativas)
    const filters = {};
    
    // Se não for admin ou não tiver usuário autenticado, filtrar apenas ativas
    if (!req.user || req.user.userType !== 'admin') {
      filters.isActive = true;
    }

    const news = await News.find(filters)
      .limit(Number(limit))
      .skip(skip)
      .sort({ publishedAt: -1 });

    const totalNews = await News.countDocuments(filters);

    res.json({
      news,
      page: Number(page),
      pages: Math.ceil(totalNews / Number(limit)),
      total: totalNews
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao obter notícias' });
  }
};

// @desc    Obter uma notícia pelo ID
// @route   GET /api/news/:id
// @access  Public
exports.getNewsById = async (req, res) => {
  try {
    const news = await News.findById(req.params.id);
    
    if (!news) {
      return res.status(404).json({ error: 'Notícia não encontrada' });
    }
    
    res.json(news);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao obter notícia' });
  }
};

// @desc    Criar uma notícia
// @route   POST /api/news
// @access  Private/Admin
exports.createNews = async (req, res) => {
  try {
    const news = new News({
      ...req.body,
      authorId: req.user._id
    });
    
    const createdNews = await news.save();
    res.status(201).json(createdNews);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao criar notícia' });
  }
};

// @desc    Atualizar uma notícia
// @route   PUT /api/news/:id
// @access  Private/Admin
exports.updateNews = async (req, res) => {
  try {
    const news = await News.findById(req.params.id);
    
    if (!news) {
      return res.status(404).json({ error: 'Notícia não encontrada' });
    }
    
    Object.keys(req.body).forEach(key => {
      news[key] = req.body[key];
    });
    
    const updatedNews = await news.save();
    res.json(updatedNews);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao atualizar notícia' });
  }
};

// @desc    Deletar uma notícia
// @route   DELETE /api/news/:id
// @access  Private/Admin
exports.deleteNews = async (req, res) => {
  try {
    const news = await News.findById(req.params.id);
    
    if (!news) {
      return res.status(404).json({ error: 'Notícia não encontrada' });
    }
    
    await news.deleteOne();
    res.json({ message: 'Notícia removida' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao deletar notícia' });
  }
};