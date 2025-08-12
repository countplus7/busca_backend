const { RateLimiterRedis, RateLimiterMemory } = require('rate-limiter-flexible');
const Redis = require('ioredis');

class DistributedRateLimit {
  constructor() {
    this.redis = null;
    this.rateLimiters = new Map();
    this.fallbackLimiters = new Map();
    this.init();
  }

  async init() {
    // Se Redis estiver desabilitado, usar apenas memória
    if (process.env.DISABLE_REDIS === 'true') {
      console.log('⚠️ Redis desabilitado para rate limiting, usando memória');
      this.setupFallbackLimiters();
      return;
    }

    try {
      // Configurar Redis para rate limiting
      const redisConfig = {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
        db: process.env.REDIS_DB || 1, // DB diferente do cache
        retryDelayOnFailover: 100,
        maxRetriesPerRequest: 3,
        lazyConnect: true,
        enableOfflineQueue: false,
      };

      if (process.env.REDIS_URL) {
        this.redis = new Redis(process.env.REDIS_URL, redisConfig);
      } else {
        this.redis = new Redis(redisConfig);
      }

      // Conectar com timeout
      const connectPromise = this.redis.connect();
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Timeout de conexão Redis')), 5000);
      });
      
      await Promise.race([connectPromise, timeoutPromise]);
      console.log('✅ Redis Rate Limiter conectado');
      
      this.setupRateLimiters();
      
    } catch (error) {
      console.warn('⚠️ Redis não disponível para rate limiting, usando memória:', error.message);
      if (this.redis) {
        this.redis.disconnect();
        this.redis = null;
      }
      this.setupFallbackLimiters();
    }
  }

  setupRateLimiters() {
    // Rate limiter geral para API
    this.rateLimiters.set('api', new RateLimiterRedis({
      storeClient: this.redis,
      keyPrefix: 'rl_api',
      points: 1000, // Número de requisições
      duration: 900, // Por 15 minutos (900 segundos)
      blockDuration: 900, // Bloquear por 15 minutos
      execEvenly: true, // Distribuir requisições uniformemente
    }));

    // Rate limiter para login (mais restritivo)
    this.rateLimiters.set('login', new RateLimiterRedis({
      storeClient: this.redis,
      keyPrefix: 'rl_login',
      points: 50, // 50 tentativas (aumentado para desenvolvimento)
      duration: 900, // Por 15 minutos
      blockDuration: 300, // Bloquear por 5 minutos (reduzido)
    }));

    // Rate limiter para registro
    this.rateLimiters.set('register', new RateLimiterRedis({
      storeClient: this.redis,
      keyPrefix: 'rl_register',
      points: 3, // 3 registros
      duration: 3600, // Por 1 hora
      blockDuration: 3600, // Bloquear por 1 hora
    }));

    // Rate limiter para upload de arquivos
    this.rateLimiters.set('upload', new RateLimiterRedis({
      storeClient: this.redis,
      keyPrefix: 'rl_upload',
      points: 10, // 10 uploads
      duration: 3600, // Por 1 hora
      blockDuration: 1800, // Bloquear por 30 minutos
    }));

    // Rate limiter para busca (mais permissivo)
    this.rateLimiters.set('search', new RateLimiterRedis({
      storeClient: this.redis,
      keyPrefix: 'rl_search',
      points: 100, // 100 buscas
      duration: 300, // Por 5 minutos
      blockDuration: 300, // Bloquear por 5 minutos
      execEvenly: true,
    }));

    // Rate limiter para criação de propriedades
    this.rateLimiters.set('create_property', new RateLimiterRedis({
      storeClient: this.redis,
      keyPrefix: 'rl_create_prop',
      points: 20, // 20 criações
      duration: 3600, // Por 1 hora
      blockDuration: 1800, // Bloquear por 30 minutos
    }));
  }

  setupFallbackLimiters() {
    // Fallback para quando Redis não está disponível
    this.fallbackLimiters.set('api', new RateLimiterMemory({
      keyPrefix: 'rl_api_mem',
      points: 500, // Mais restritivo em memória
      duration: 900,
      blockDuration: 900,
    }));

    this.fallbackLimiters.set('login', new RateLimiterMemory({
      keyPrefix: 'rl_login_mem',
      points: 30, // Aumentado para desenvolvimento
      duration: 900,
      blockDuration: 300, // Reduzido para desenvolvimento
    }));

    this.fallbackLimiters.set('register', new RateLimiterMemory({
      keyPrefix: 'rl_register_mem',
      points: 2,
      duration: 3600,
      blockDuration: 3600,
    }));

    this.fallbackLimiters.set('upload', new RateLimiterMemory({
      keyPrefix: 'rl_upload_mem',
      points: 5,
      duration: 3600,
      blockDuration: 1800,
    }));

    this.fallbackLimiters.set('search', new RateLimiterMemory({
      keyPrefix: 'rl_search_mem',
      points: 50,
      duration: 300,
      blockDuration: 300,
    }));

    this.fallbackLimiters.set('create_property', new RateLimiterMemory({
      keyPrefix: 'rl_create_prop_mem',
      points: 10,
      duration: 3600,
      blockDuration: 1800,
    }));
  }

  // Middleware factory
  createMiddleware(limiterType = 'api') {
    return async (req, res, next) => {
      try {
        const limiter = this.rateLimiters.get(limiterType) || this.fallbackLimiters.get(limiterType);
        
        if (!limiter) {
          console.warn(`⚠️ Rate limiter '${limiterType}' não encontrado`);
          return next();
        }

        // Usar IP + User-Agent para identificação mais precisa
        const key = this.getClientKey(req, limiterType);
        
        const result = await limiter.consume(key);
        
        // Adicionar headers informativos
        res.set({
          'X-RateLimit-Limit': limiter.points,
          'X-RateLimit-Remaining': result.remainingPoints,
          'X-RateLimit-Reset': new Date(Date.now() + result.msBeforeNext).toISOString(),
        });

        next();
        
      } catch (rejRes) {
        // Rate limit excedido
        const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
        
        res.set({
          'X-RateLimit-Limit': rejRes.totalHits,
          'X-RateLimit-Remaining': 0,
          'X-RateLimit-Reset': new Date(Date.now() + rejRes.msBeforeNext).toISOString(),
          'Retry-After': secs,
        });

        const message = this.getRateLimitMessage(limiterType, secs);
        
        res.status(429).json({
          error: message,
          retryAfter: secs,
          type: 'RATE_LIMIT_EXCEEDED'
        });
      }
    };
  }

  // Gerar chave única para o cliente
  getClientKey(req, limiterType) {
    const ip = req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
    const userAgent = req.get('User-Agent') || 'unknown';
    const userId = req.user?.id || 'anonymous';
    
    // Para alguns tipos, usar apenas IP
    if (['api', 'search'].includes(limiterType)) {
      return ip;
    }
    
    // Para outros, usar combinação mais específica
    return `${ip}:${userId}:${Buffer.from(userAgent).toString('base64').slice(0, 10)}`;
  }

  // Mensagens personalizadas por tipo
  getRateLimitMessage(limiterType, seconds) {
    const messages = {
      api: `Muitas requisições. Tente novamente em ${seconds} segundos.`,
      login: `Muitas tentativas de login. Tente novamente em ${Math.ceil(seconds / 60)} minutos.`,
      register: `Limite de registros excedido. Tente novamente em ${Math.ceil(seconds / 60)} minutos.`,
      upload: `Muitos uploads. Tente novamente em ${Math.ceil(seconds / 60)} minutos.`,
      search: `Muitas buscas. Tente novamente em ${seconds} segundos.`,
      create_property: `Limite de criação de propriedades excedido. Tente novamente em ${Math.ceil(seconds / 60)} minutos.`,
    };
    
    return messages[limiterType] || `Rate limit excedido. Tente novamente em ${seconds} segundos.`;
  }

  // Resetar rate limit para um cliente específico
  async resetLimit(limiterType, clientKey) {
    try {
      const limiter = this.rateLimiters.get(limiterType) || this.fallbackLimiters.get(limiterType);
      if (limiter && limiter.delete) {
        await limiter.delete(clientKey);
        return true;
      }
    } catch (error) {
      console.error('❌ Erro ao resetar rate limit:', error.message);
    }
    return false;
  }

  // Obter estatísticas de rate limiting
  async getStats(limiterType, clientKey) {
    try {
      const limiter = this.rateLimiters.get(limiterType) || this.fallbackLimiters.get(limiterType);
      if (limiter && limiter.get) {
        return await limiter.get(clientKey);
      }
    } catch (error) {
      console.error('❌ Erro ao obter stats de rate limit:', error.message);
    }
    return null;
  }

  // Método para obter estatísticas dos rate limiters
  async getOverallStats() {
    const stats = {};
    
    const limiters = this.redis ? this.rateLimiters : this.fallbackLimiters;
    
    for (const [name, limiter] of limiters.entries()) {
      try {
        stats[name] = {
          points: limiter.points,
          duration: limiter.duration,
          blockDuration: limiter.blockDuration,
          execEvenly: limiter.execEvenly
        };
      } catch (error) {
        stats[name] = { error: error.message };
      }
    }
    
    return {
      redis: this.redis ? 'connected' : 'disconnected',
      fallback: !this.redis ? 'memory' : 'redis',
      limiters: stats
    };
  }

  // Fechar conexões
  async disconnect() {
    if (this.redis && this.redis.status === 'ready') {
      try {
        await this.redis.quit();
        console.log('👋 Redis Rate Limiter desconectado');
      } catch (error) {
        console.warn('⚠️ Erro ao desconectar Redis Rate Limiter:', error.message);
      }
    }
  }
}

// Singleton instance
const distributedRateLimit = new DistributedRateLimit();

module.exports = distributedRateLimit;