const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
const cluster = require('cluster');
const os = require('os');
const path = require('path');
const fs = require('fs');
const { connectDB, disconnectDB } = require('./config/database');
const seedDatabase = require('./utils/seedDatabase');
const cacheService = require('./services/cacheService');
const distributedRateLimit = require('./middleware/distributedRateLimit');
const smartCache = require('./middleware/smartCache');
require('dotenv').config();

// Importação das rotas
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const propertyRoutes = require('./routes/property.routes');
const newsRoutes = require('./routes/news.routes');
const propertyRequestRoutes = require('./routes/propertyRequest.routes');
const uploadRoutes = require('./routes/upload.routes');
const planRoutes = require('./routes/plan.routes');
const adminRoutes = require('./routes/admin.routes');
const debugRoutes = require('./routes/debug.routes');
const settingsRoutes = require('./routes/settings.routes');

// Configuração de clustering para escalabilidade horizontal
const numCPUs = process.env.CLUSTER_WORKERS || os.cpus().length;
const isProduction = process.env.NODE_ENV === 'production';
const enableClustering = process.env.ENABLE_CLUSTERING !== 'false' && isProduction;

if (enableClustering && cluster.isMaster) {
  console.log(`🚀 Master process ${process.pid} iniciando`);
  console.log(`📊 Criando ${numCPUs} workers...`);

  // Fork workers
  for (let i = 0; i < numCPUs; i++) {
    const worker = cluster.fork({ CLUSTER_WORKER_ID: i + 1 });
    console.log(`👷 Worker ${worker.process.pid} criado`);
  }

  // Restart workers que morreram
  cluster.on('exit', (worker, code, signal) => {
    console.log(`💀 Worker ${worker.process.pid} morreu (${signal || code})`);
    console.log('🔄 Iniciando novo worker...');
    const newWorker = cluster.fork();
    console.log(`👷 Novo worker ${newWorker.process.pid} criado`);
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    console.log('📴 Master recebeu SIGTERM, encerrando workers...');
    for (const id in cluster.workers) {
      cluster.workers[id].kill();
    }
  });

} else {
  // Worker process ou modo single
  const workerId = process.env.CLUSTER_WORKER_ID || 'single';
  console.log(`🔧 Worker ${workerId} (PID: ${process.pid}) iniciando...`);

  startServer();
}

async function startServer() {
  try {
    // Conectar ao banco de dados
    await connectDB();
    console.log('✅ Banco de dados conectado');

    // Popular banco apenas no primeiro worker ou modo single
    const shouldSeed = process.env.CLUSTER_WORKER_ID === '1' || !process.env.CLUSTER_WORKER_ID;
    if (shouldSeed) {
      console.log('🌱 Iniciando seed do banco de dados...');
      await seedDatabase();
    }

    // Aguardar inicialização do cache
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    initializeApp();
    
  } catch (err) {
    console.error('❌ Erro ao inicializar servidor:', err);
    process.exit(1);
  }
}

function initializeApp() {

const app = express();

// Configuração detalhada do CORS para debug
const corsOptions = {
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:5176', 'http://localhost:5177', 'http://localhost:5178'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
};

// Middleware para compressão - reduz o tamanho das respostas
app.use(compression());

// Middleware para desabilitar cache completamente
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Criar diretório de uploads se não existir
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Rate limiting distribuído com Redis
const apiLimiter = distributedRateLimit.createMiddleware('api');
const loginLimiter = distributedRateLimit.createMiddleware('login');
const registerLimiter = distributedRateLimit.createMiddleware('register');
const uploadLimiter = distributedRateLimit.createMiddleware('upload');
const searchLimiter = distributedRateLimit.createMiddleware('search');
const createPropertyLimiter = distributedRateLimit.createMiddleware('create_property');

// Middlewares
app.use(cors(corsOptions));
app.use('/api/', apiLimiter); // Rate limiting geral para API
app.use(express.json({ limit: '10mb' })); // Limitar tamanho das requisições JSON
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cache inteligente para rotas GET
app.use('/api/properties', smartCache.cacheGet({ prefix: 'properties', strategy: { ttl: 600, invalidateOn: ['POST', 'PUT', 'DELETE'] } }));
app.use('/api/news', smartCache.cacheGet({ prefix: 'news', strategy: { ttl: 3600, invalidateOn: ['POST', 'PUT', 'DELETE'] } }));
app.use('/api/users', smartCache.cacheGet({ prefix: 'users', strategy: { ttl: 1800, invalidateOn: ['PUT', 'DELETE'] } }));

// Servir arquivos estáticos (uploads)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Logging condicional
if (process.env.NODE_ENV === 'production') {
  app.use(morgan('combined', {
    skip: (req, res) => res.statusCode < 400 // Logar apenas erros em produção
  }));
} else {
  app.use(morgan('dev'));
}

// Rotas com rate limiting específico
app.use('/api/auth/login', loginLimiter);
app.use('/api/auth/register', registerLimiter);
app.use('/api/auth', authRoutes);

app.use('/api/users', userRoutes);

// Rate limiting específico para criação de propriedades
app.use('/api/properties', (req, res, next) => {
  if (req.method === 'POST') {
    return createPropertyLimiter(req, res, next);
  }
  if (req.path.includes('/search')) {
    return searchLimiter(req, res, next);
  }
  next();
});
app.use('/api/properties', propertyRoutes);

app.use('/api/news', newsRoutes);
app.use('/api/property-requests', propertyRequestRoutes);
app.use('/api/upload', uploadLimiter, uploadRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/debug', debugRoutes);
app.use('/api/settings', settingsRoutes);

// Rate limiting para uploads
app.use('/uploads', uploadLimiter);

// Rota de teste e healthcheck
app.get('/', (req, res) => {
  res.send('API para sistema imobiliário Litoral funcionando!');
});

app.get('/health', async (req, res) => {
  try {
    const cacheStats = await cacheService.getStats();
    const workerId = process.env.CLUSTER_WORKER_ID || 'single';
    
    res.status(200).json({ 
      status: 'UP', 
      timestamp: new Date(),
      worker: workerId,
      pid: process.pid,
      cache: cacheStats.connected ? 'connected' : 'disconnected',
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024)
      },
      uptime: Math.round(process.uptime())
    });
  } catch (error) {
    res.status(503).json({ 
      status: 'ERROR', 
      timestamp: new Date(),
      error: error.message 
    });
  }
});

// Rota de métricas (apenas para administradores)
app.get('/metrics', async (req, res) => {
  try {
    const cacheStats = await smartCache.getStats();
    const memUsage = process.memoryUsage();
    
    res.json({
      timestamp: new Date(),
      worker: process.env.CLUSTER_WORKER_ID || 'single',
      pid: process.pid,
      uptime: process.uptime(),
      memory: {
        rss: Math.round(memUsage.rss / 1024 / 1024),
        heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
        heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
        external: Math.round(memUsage.external / 1024 / 1024)
      },
      cache: cacheStats,
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Rota para limpar cache (apenas para desenvolvimento)
if (process.env.NODE_ENV !== 'production') {
  app.post('/dev/clear-cache', async (req, res) => {
    try {
      await cacheService.flush();
      res.json({ message: 'Cache limpo com sucesso' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Rota para resetar rate limiting
  app.post('/dev/reset-rate-limit', async (req, res) => {
    try {
      // Resetar todos os rate limiters em memória
      distributedRateLimit.fallbackLimiters.clear();
      distributedRateLimit.setupFallbackLimiters();
      res.json({ message: 'Rate limiting resetado com sucesso' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
}

// Middleware para rotas não encontradas
app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// Tratamento de erros
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Erro interno do servidor!' });
});

// Inicialização do servidor
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  console.log(`CORS habilitado para: ${corsOptions.origin.join(', ')}`);
});

// Aumentar o timeout e limites de conexões
server.timeout = 120000; // 2 minutos
server.keepAliveTimeout = 65000; // Maior que o ALB idle timeout (60s)
server.headersTimeout = 66000; // Ligeiramente maior que keepAliveTimeout

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  console.log(`📴 Recebido sinal ${signal}, iniciando shutdown graceful...`);
  
  try {
    // Parar de aceitar novas conexões
    server.close(async () => {
      console.log('🔌 Servidor HTTP fechado');
      
      try {
        // Fechar conexões de cache e rate limiting
        await cacheService.disconnect();
        await distributedRateLimit.disconnect();
        console.log('💾 Cache e rate limiter desconectados');
        
        // Fechar conexão do banco
        await disconnectDB();
        console.log('🗄️ Banco de dados desconectado');
        
        console.log('✅ Shutdown graceful concluído');
        process.exit(0);
      } catch (error) {
        console.error('❌ Erro durante shutdown:', error);
        process.exit(1);
      }
    });
    
    // Timeout para forçar encerramento
    setTimeout(() => {
      console.error('⏰ Timeout de shutdown, forçando encerramento');
      process.exit(1);
    }, 30000); // 30 segundos
    
  } catch (error) {
    console.error('❌ Erro durante shutdown graceful:', error);
    process.exit(1);
  }
};

// Handlers para sinais de encerramento
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Handler para erros não capturados
process.on('uncaughtException', (error) => {
  console.error('💥 Exceção não capturada:', error);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('🚫 Promise rejeitada não tratada:', reason);
  console.error('Promise:', promise);
  gracefulShutdown('unhandledRejection');
});

} // Fim da função initializeApp